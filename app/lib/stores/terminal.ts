import type { WebContainer, WebContainerProcess } from '@webcontainer/api';
import { atom, type WritableAtom } from 'nanostores';
import type { ITerminal } from '~/types/terminal';
import { newShellProcess } from '~/utils/shell';
import { coloredText } from '~/utils/terminal';

export class TerminalStore {
  #webcontainer: Promise<WebContainer>;
  #terminals: Array<{ terminal: ITerminal; process: WebContainerProcess; name: string }> = [];
  #boltTerminal: ITerminal | undefined;
  #pendingBoltOutput = '';

  showTerminal: WritableAtom<boolean> = import.meta.hot?.data.showTerminal ?? atom(false);

  constructor(webcontainerPromise: Promise<WebContainer>) {
    this.#webcontainer = webcontainerPromise;

    if (import.meta.hot) {
      import.meta.hot.data.showTerminal = this.showTerminal;
    }
  }

  toggleTerminal(value?: boolean) {
    this.showTerminal.set(value !== undefined ? value : !this.showTerminal.get());
  }

  attachBoltTerminal(terminal: ITerminal) {
    this.#boltTerminal = terminal;

    if (this.#pendingBoltOutput) {
      terminal.write(this.#pendingBoltOutput);
      this.#pendingBoltOutput = '';
    }
  }

  writeToBoltTerminal(data: string) {
    if (this.#boltTerminal) {
      this.#boltTerminal.write(data);
    } else {
      this.#pendingBoltOutput = (this.#pendingBoltOutput + data).slice(-64_000);
    }
  }

  async attachTerminal(terminal: ITerminal, name = 'Terminal') {
    try {
      const shellProcess = await newShellProcess(await this.#webcontainer, terminal, name);
      this.#terminals.push({ terminal, process: shellProcess, name });
    } catch (error: any) {
      terminal.write(coloredText.red('Failed to spawn shell\n\n') + error.message);
      return;
    }
  }

  detachTerminal(terminal: ITerminal) {
    const terminalIndex = this.#terminals.findIndex((entry) => entry.terminal === terminal);

    if (terminalIndex === -1) {
      return;
    }

    const [{ process }] = this.#terminals.splice(terminalIndex, 1);
    void process.kill();
  }

  onTerminalResize(terminal: ITerminal, cols: number, rows: number) {
    this.#terminals.find((entry) => entry.terminal === terminal)?.process.resize({ cols, rows });
  }
}
