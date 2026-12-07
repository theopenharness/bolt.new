import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { DEFAULT_TERMINAL_HEIGHT, getTerminalOpenHeight, shouldExpandTerminal, TERMINAL_HEIGHT_EXTRA } from './layout';

describe('terminal panel sizing', () => {
  it('opens a fixed amount taller than any measured prompt height', () => {
    fc.assert(
      fc.property(fc.float({ min: Math.fround(1), max: Math.fround(5_000), noNaN: true }), (promptBoxHeight) => {
        expect(getTerminalOpenHeight(promptBoxHeight)).toBe(Math.round(promptBoxHeight) + TERMINAL_HEIGHT_EXTRA);
      }),
    );
  });

  it('uses the default prompt height when no positive finite measurement exists', () => {
    fc.assert(
      fc.property(fc.constantFrom(undefined, 0, -1, Number.NaN, Number.POSITIVE_INFINITY), (promptBoxHeight) => {
        expect(getTerminalOpenHeight(promptBoxHeight)).toBe(DEFAULT_TERMINAL_HEIGHT + TERMINAL_HEIGHT_EXTRA);
      }),
    );
  });

  it('expands collapsed or undersized panels and preserves panels already at the target height', () => {
    fc.assert(
      fc.property(
        fc.boolean(),
        fc.integer({ min: 0, max: 2_000 }),
        fc.integer({ min: 1, max: 2_000 }),
        (collapsed, currentHeight, targetHeight) => {
          expect(shouldExpandTerminal(collapsed, currentHeight, targetHeight)).toBe(
            collapsed || currentHeight < targetHeight,
          );
        },
      ),
    );
  });
});
