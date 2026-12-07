export default class SwitchableStream extends TransformStream {
  private _controller: TransformStreamDefaultController | null = null;
  private _currentReader: ReadableStreamDefaultReader | null = null;
  private _switches = 0;

  constructor() {
    let controllerRef: TransformStreamDefaultController | undefined;

    super({
      start(controller) {
        controllerRef = controller;
      },
    });

    if (controllerRef === undefined) {
      throw new Error('Controller not properly initialized');
    }

    this._controller = controllerRef;
  }

  async switchSource(newStream: ReadableStream) {
    const previousReader = this._currentReader;
    const nextReader = newStream.getReader();

    this._currentReader = nextReader;
    this._switches++;

    // A stream's completion callback can be waiting on switchSource itself.
    // Never await cancellation here or the response can deadlock at a segment boundary.
    if (previousReader) {
      void previousReader.cancel().catch(() => undefined);
    }

    void this._pumpStream(nextReader);
  }

  private async _pumpStream(reader: ReadableStreamDefaultReader) {
    if (!this._controller) {
      throw new Error('Stream is not properly initialized');
    }

    try {
      while (true) {
        const { done, value } = await reader.read();

        // A source may finish after a newer source has already taken over.
        if (reader !== this._currentReader) {
          break;
        }

        if (done) {
          this._currentReader = null;
          this._controller.terminate();

          break;
        }

        this._controller.enqueue(value);
      }
    } catch (error) {
      if (reader === this._currentReader) {
        this._currentReader = null;
        this._controller.error(error);
      }
    }
  }

  close() {
    const reader = this._currentReader;

    this._currentReader = null;
    this._controller?.terminate();

    if (reader) {
      void reader.cancel().catch(() => undefined);
    }
  }

  get switches() {
    return this._switches;
  }
}
