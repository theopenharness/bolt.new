import { WebContainer } from '@webcontainer/api';
import { map, type MapStore } from 'nanostores';
import * as nodePath from 'node:path';
import type { BoltAction } from '~/types/actions';
import { createScopedLogger } from '~/utils/logger';
import { unreachable } from '~/utils/unreachable';
import type { ActionCallbackData } from './message-parser';

const logger = createScopedLogger('ActionRunner');
const SERVER_STARTUP_GRACE_PERIOD = 10_000;

export type ActionStatus = 'pending' | 'running' | 'complete' | 'aborted' | 'failed';

export type BaseActionState = BoltAction & {
  status: Exclude<ActionStatus, 'failed'>;
  abort: () => void;
  executed: boolean;
  abortSignal: AbortSignal;
};

export type FailedActionState = BoltAction &
  Omit<BaseActionState, 'status'> & {
    status: Extract<ActionStatus, 'failed'>;
    error: string;
  };

export type ActionState = BaseActionState | FailedActionState;

type BaseActionUpdate = Partial<Pick<BaseActionState, 'status' | 'abort' | 'executed'>>;

export type ActionStateUpdate =
  | BaseActionUpdate
  | (Omit<BaseActionUpdate, 'status'> & { status: 'failed'; error: string });

type ActionsMap = MapStore<Record<string, ActionState>>;

export class ActionRunner {
  #webcontainer: Promise<WebContainer>;
  #writeToBoltTerminal: (data: string) => void;
  #currentExecutionPromise: Promise<void> = Promise.resolve();

  actions: ActionsMap = map({});

  constructor(webcontainerPromise: Promise<WebContainer>, writeToBoltTerminal: (data: string) => void = () => undefined) {
    this.#webcontainer = webcontainerPromise;
    this.#writeToBoltTerminal = writeToBoltTerminal;
  }

  addAction(data: ActionCallbackData) {
    const { actionId } = data;

    const actions = this.actions.get();
    const action = actions[actionId];

    if (action) {
      // action already added
      return;
    }

    const abortController = new AbortController();

    this.actions.setKey(actionId, {
      ...data.action,
      status: 'pending',
      executed: false,
      abort: () => {
        abortController.abort();
        this.#updateAction(actionId, { status: 'aborted' });
      },
      abortSignal: abortController.signal,
    });

    this.#currentExecutionPromise.then(() => {
      this.#updateAction(actionId, { status: 'running' });
    });
  }

  async runAction(data: ActionCallbackData) {
    const { actionId } = data;
    const action = this.actions.get()[actionId];

    if (!action) {
      unreachable(`Action ${actionId} not found`);
    }

    if (action.executed) {
      return;
    }

    this.#updateAction(actionId, { ...action, ...data.action, executed: true });

    this.#currentExecutionPromise = this.#currentExecutionPromise
      .then(() => {
        return this.#executeAction(actionId);
      })
      .catch((error) => {
        console.error('Action failed:', error);
      });
  }

  async #executeAction(actionId: string) {
    const action = this.actions.get()[actionId];

    this.#updateAction(actionId, { status: 'running' });

    try {
      switch (action.type) {
        case 'shell': {
          await this.#runShellAction(action);
          break;
        }
        case 'file': {
          await this.#runFileAction(action);
          break;
        }
      }

      this.#updateAction(actionId, { status: action.abortSignal.aborted ? 'aborted' : 'complete' });
    } catch (error) {
      this.#updateAction(actionId, { status: 'failed', error: 'Action failed' });

      // re-throw the error to be caught in the promise chain
      throw error;
    }
  }

  async #runShellAction(action: ActionState) {
    if (action.type !== 'shell') {
      unreachable('Expected shell action');
    }

    const webcontainer = await this.#webcontainer;

    const process = await webcontainer.spawn('jsh', ['-c', action.content], {
      env: { npm_config_yes: true },
    });

    action.abortSignal.addEventListener('abort', () => {
      process.kill();
    });

    this.#writeToBoltTerminal(`\r\n$ ${action.content}\r\n`);
    const writeToBoltTerminal = this.#writeToBoltTerminal;
    let readinessBuffer = '';
    let resolveServerReady: (() => void) | undefined;
    const serverReady = new Promise<void>((resolve) => {
      resolveServerReady = resolve;
    });

    const outputDone = process.output.pipeTo(
      new WritableStream({
        write(data) {
          console.log(data);
          writeToBoltTerminal(data);

          readinessBuffer = (readinessBuffer + data).slice(-4_000);

          if (
            /\bready\b|\blistening\b|\bserver (?:is )?running\b|\blocal:\s*https?:\/\/|compiled successfully|watching for file changes/i.test(
              readinessBuffer,
            )
          ) {
            resolveServerReady?.();
            resolveServerReady = undefined;
          }
        },
      }),
    );

    const processExit = process.exit.then((exitCode) => ({ type: 'exit' as const, exitCode }));
    let startupTimeout: ReturnType<typeof setTimeout> | undefined;
    const outcomes: Array<Promise<{ type: 'exit'; exitCode: number } | { type: 'ready' } | { type: 'startup-timeout' }>> = [
      processExit,
      serverReady.then(() => ({ type: 'ready' as const })),
    ];

    if (isServerStartupCommand(action.content)) {
      outcomes.push(
        new Promise((resolve) => {
          startupTimeout = setTimeout(() => resolve({ type: 'startup-timeout' }), SERVER_STARTUP_GRACE_PERIOD);
        }),
      );
    }

    const outcome = await Promise.race(outcomes);

    if (startupTimeout) {
      clearTimeout(startupTimeout);
    }

    if (outcome.type !== 'exit') {
      this.#writeToBoltTerminal(
        outcome.type === 'ready'
          ? '\r\n[Server is ready; process continues running]\r\n'
          : '\r\n[Server command is still running; process continues in Bolt Terminal]\r\n',
      );

      void processExit.then(({ exitCode }) => {
        this.#writeToBoltTerminal(`\r\n[Command exited with code ${exitCode}]\r\n`);
      });
      void outputDone.catch((error) => logger.warn('Shell output stream ended with an error', error));

      return;
    }

    await outputDone;
    this.#writeToBoltTerminal(`\r\n[Command exited with code ${outcome.exitCode}]\r\n`);

    logger.debug(`Process terminated with code ${outcome.exitCode}`);

    if (outcome.exitCode !== 0) {
      throw new Error(`Shell command exited with code ${outcome.exitCode}`);
    }
  }

  async #runFileAction(action: ActionState) {
    if (action.type !== 'file') {
      unreachable('Expected file action');
    }

    const webcontainer = await this.#webcontainer;

    let folder = nodePath.dirname(action.filePath);

    // remove trailing slashes
    folder = folder.replace(/\/+$/g, '');

    if (folder !== '.') {
      try {
        await webcontainer.fs.mkdir(folder, { recursive: true });
        logger.debug('Created folder', folder);
      } catch (error) {
        logger.error('Failed to create folder\n\n', error);
      }
    }

    try {
      await webcontainer.fs.writeFile(action.filePath, action.content);
      logger.debug(`File written ${action.filePath}`);
    } catch (error) {
      logger.error('Failed to write file\n\n', error);
    }
  }

  #updateAction(id: string, newState: ActionStateUpdate) {
    const actions = this.actions.get();

    this.actions.setKey(id, { ...actions[id], ...newState });
  }
}

function isServerStartupCommand(command: string) {
  return /\b(?:npm|pnpm|yarn|bun)\s+(?:run\s+)?(?:dev|start|serve|watch)\b|\b(?:vite|next|astro|webpack)\s+(?:dev|start|serve)\b/i.test(
    command,
  );
}
