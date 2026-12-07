export const SERVER_STARTUP_GRACE_PERIOD = 10_000;

const SERVER_READY_OUTPUT =
  /(?<![a-z])ready\b|(?<![a-z])listening\b|\bserver (?:is )?running\b|\blocal:\s*https?:\/\/|compiled successfully|watching for file changes/i;

export function appendServerOutput(previous: string, chunk: string): string {
  return (previous + chunk).slice(-4_000);
}

export function isServerReadyOutput(output: string): boolean {
  return SERVER_READY_OUTPUT.test(output);
}

export function isServerStartupCommand(command: string): boolean {
  return /\b(?:npm|pnpm|yarn|bun)\s+(?:run\s+)?(?:dev|start|serve|watch)\b|\b(?:vite|next|astro|webpack)\s+(?:dev|start|serve)\b/i.test(
    command,
  );
}

export function shouldFinishServerStartup(command: string, elapsedMs: number): boolean {
  return isServerStartupCommand(command) && elapsedMs >= SERVER_STARTUP_GRACE_PERIOD;
}
