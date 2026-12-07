import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import SwitchableStream from './switchable-stream';

describe('SwitchableStream', () => {
  it('switches sources without waiting for a previous source to finish cancelling', async () => {
    await fc.assert(
      fc.asyncProperty(fc.array(fc.string(), { maxLength: 10 }), async (chunks) => {
        let finishCancellation: (() => void) | undefined;
        const previousSource = new ReadableStream<string>({
          cancel() {
            return new Promise<void>((resolve) => {
              finishCancellation = resolve;
            });
          },
        });
        const nextSource = new ReadableStream<string>({
          start(controller) {
            for (const chunk of chunks) {
              controller.enqueue(chunk);
            }

            controller.close();
          },
        });
        const stream = new SwitchableStream();
        const outputReader = stream.readable.getReader();

        await stream.switchSource(previousSource);
        await stream.switchSource(nextSource);

        const output: string[] = [];

        while (true) {
          const { done, value } = await outputReader.read();

          if (done) {
            break;
          }

          output.push(value);
        }

        finishCancellation?.();
        expect(output).toEqual(chunks);
      }),
    );
  });
});
