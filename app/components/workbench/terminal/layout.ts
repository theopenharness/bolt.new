export const DEFAULT_TERMINAL_HEIGHT = 140;
export const TERMINAL_HEIGHT_EXTRA = 35;

export function getTerminalOpenHeight(promptBoxHeight?: number): number {
  const baseHeight =
    Number.isFinite(promptBoxHeight) && promptBoxHeight! > 0 ? promptBoxHeight! : DEFAULT_TERMINAL_HEIGHT;

  return Math.round(baseHeight) + TERMINAL_HEIGHT_EXTRA;
}

export function shouldExpandTerminal(isCollapsed: boolean, currentHeight: number, targetHeight: number): boolean {
  return isCollapsed || currentHeight < targetHeight;
}
