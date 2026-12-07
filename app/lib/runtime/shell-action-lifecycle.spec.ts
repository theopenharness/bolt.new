import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  appendServerOutput,
  isServerReadyOutput,
  isServerStartupCommand,
  SERVER_STARTUP_GRACE_PERIOD,
  shouldFinishServerStartup,
} from './shell-action-lifecycle';

describe('server shell action lifecycle', () => {
  it('recognizes server startup commands across package managers and dev scripts', () => {
    fc.assert(
      fc.property(
        fc.constantFrom('npm', 'pnpm', 'yarn', 'bun'),
        fc.constantFrom('dev', 'start', 'serve', 'watch'),
        fc.boolean(),
        (packageManager, script, includeRun) => {
          const command = `${packageManager} ${includeRun ? 'run ' : ''}${script}`;

          expect(isServerStartupCommand(command)).toBe(true);
        },
      ),
    );
  });

  it('finishes a still-running server action after the startup grace period', () => {
    fc.assert(
      fc.property(
        fc.constantFrom('npm run dev', 'pnpm start', 'yarn serve', 'bun run watch'),
        fc.integer({ min: SERVER_STARTUP_GRACE_PERIOD, max: 10_000_000 }),
        (command, elapsedMs) => {
          expect(shouldFinishServerStartup(command, elapsedMs)).toBe(true);
        },
      ),
    );

    fc.assert(
      fc.property(fc.integer({ min: 0, max: SERVER_STARTUP_GRACE_PERIOD - 1 }), (elapsedMs) => {
        expect(shouldFinishServerStartup('npm run dev', elapsedMs)).toBe(false);
      }),
    );
  });

  it('does not apply the long-running fallback to ordinary commands', () => {
    fc.assert(
      fc.property(
        fc.string().filter((command) => !isServerStartupCommand(command)),
        (command) => {
          expect(shouldFinishServerStartup(command, Number.MAX_SAFE_INTEGER)).toBe(false);
        },
      ),
    );
  });

  it('detects ready output even when a readiness marker is split across chunks', () => {
    const marker = fc.constantFrom('ready', 'listening', 'Local: http://localhost:5173');

    fc.assert(
      fc.property(fc.string({ maxLength: 500 }), marker, fc.nat(), (prefix, readyMarker, splitSeed) => {
        const splitAt = splitSeed % (readyMarker.length + 1);
        const firstChunk = `${prefix}\n${readyMarker.slice(0, splitAt)}`;
        const secondChunk = readyMarker.slice(splitAt);
        const output = appendServerOutput(appendServerOutput('', firstChunk), secondChunk);

        expect(isServerReadyOutput(output)).toBe(true);
      }),
    );
  });
});
