import type { WebContainer } from '@webcontainer/api';
import { getEncoding } from 'istextorbinary';
import { map, type MapStore } from 'nanostores';
import { Buffer } from 'node:buffer';
import * as nodePath from 'node:path';
import { bufferWatchEvents } from '~/utils/buffer';
import { computeFileModifications } from '~/utils/diff';
import { createScopedLogger } from '~/utils/logger';
import { unreachable } from '~/utils/unreachable';

const logger = createScopedLogger('FilesStore');

const utf8TextDecoder = new TextDecoder('utf8', { fatal: true });

export interface File {
  type: 'file';
  content: string;
  isBinary: boolean;
}

export interface Folder {
  type: 'folder';
}

type Dirent = File | Folder;

export type FileMap = Record<string, Dirent | undefined>;

export class FilesStore {
  #webcontainer: Promise<WebContainer>;

  /**
   * Tracks the number of files without folders.
   */
  #size = 0;

  /**
   * @note Keeps track all modified files with their original content since the last user message.
   * Needs to be reset when the user sends another message and all changes have to be submitted
   * for the model to be aware of the changes.
   */
  #modifiedFiles: Map<string, string> = import.meta.hot?.data.modifiedFiles ?? new Map();

  /**
   * Map of files that matches the state of WebContainer.
   */
  files: MapStore<FileMap> = import.meta.hot?.data.files ?? map({});

  get filesCount() {
    return this.#size;
  }

  constructor(webcontainerPromise: Promise<WebContainer>) {
    this.#webcontainer = webcontainerPromise;

    if (import.meta.hot) {
      import.meta.hot.data.files = this.files;
      import.meta.hot.data.modifiedFiles = this.#modifiedFiles;
    }

    this.#init();
  }

  getFile(filePath: string) {
    const dirent = this.files.get()[filePath];

    if (dirent?.type !== 'file') {
      return undefined;
    }

    return dirent;
  }

  getFileModifications() {
    return computeFileModifications(this.files.get(), this.#modifiedFiles);
  }

  resetFileModifications() {
    this.#modifiedFiles.clear();
  }

  async saveFile(filePath: string, content: string) {
    const webcontainer = await this.#webcontainer;

    try {
      const relativePath = nodePath.relative(webcontainer.workdir, filePath);

      if (!relativePath) {
        throw new Error(`EINVAL: invalid file path, write '${relativePath}'`);
      }

      const oldContent = this.getFile(filePath)?.content;

      if (!oldContent) {
        unreachable('Expected content to be defined');
      }

      await webcontainer.fs.writeFile(relativePath, content);

      if (!this.#modifiedFiles.has(filePath)) {
        this.#modifiedFiles.set(filePath, oldContent);
      }

      // we immediately update the file and don't rely on the `change` event coming from the watcher
      this.files.setKey(filePath, { type: 'file', content, isBinary: false });

      logger.info('File updated');
    } catch (error) {
      logger.error('Failed to update file content\n\n', error);

      throw error;
    }
  }

  async #init() {
    const webcontainer = await this.#webcontainer;

    const processEvents = bufferWatchEvents<[string]>(100, async (events) => {
      const paths = new Set(events.map(([path]) => path));

      for (const path of paths) {
        await this.#processPathChange(webcontainer, path);
      }
    });

    webcontainer.fs.watch('.', { recursive: true }, (_event, filename) => {
      const path = typeof filename === 'string' ? filename : new TextDecoder().decode(filename);
      const normalizedPath = path.replaceAll('\\', '/').replace(/^\.\//, '');

      if (!normalizedPath || this.#shouldIgnorePath(normalizedPath)) {
        return;
      }

      processEvents(normalizedPath);
    });

    await this.#loadDirectory(webcontainer, '.');
  }

  async #loadDirectory(webcontainer: WebContainer, relativePath: string) {
    let entries;

    try {
      entries = await webcontainer.fs.readdir(relativePath, { withFileTypes: true });
    } catch {
      return;
    }

    for (const entry of entries) {
      const childPath = relativePath === '.' ? entry.name : nodePath.posix.join(relativePath, entry.name);

      if (this.#shouldIgnorePath(childPath)) {
        continue;
      }

      const absolutePath = nodePath.posix.join(webcontainer.workdir, childPath);

      if (entry.isDirectory()) {
        this.#setFolder(absolutePath);
        await this.#loadDirectory(webcontainer, childPath);
      } else if (entry.isFile()) {
        try {
          this.#setFile(absolutePath, await webcontainer.fs.readFile(childPath));
        } catch (error) {
          logger.error(`Failed to read file '${childPath}'`, error);
        }
      }
    }
  }

  async #processPathChange(webcontainer: WebContainer, relativePath: string) {
    if (this.#shouldIgnorePath(relativePath)) {
      return;
    }

    const absolutePath = nodePath.posix.join(webcontainer.workdir, relativePath);

    try {
      this.#setFile(absolutePath, await webcontainer.fs.readFile(relativePath));
      return;
    } catch {
      // Directories and removed files cannot be read as files.
    }

    try {
      await webcontainer.fs.readdir(relativePath, { withFileTypes: true });
      this.#setFolder(absolutePath);
      await this.#loadDirectory(webcontainer, relativePath);
    } catch {
      this.#removePath(absolutePath);
    }
  }

  #setFolder(path: string) {
    if (this.files.get()[path]?.type === 'file') {
      this.#size--;
    }

    this.files.setKey(path, { type: 'folder' });
  }

  #setFile(path: string, buffer: Uint8Array) {
    if (this.files.get()[path]?.type !== 'file') {
      this.#size++;
    }

    const isBinary = isBinaryFile(buffer);
    const content = isBinary ? '' : this.#decodeFileContent(buffer);
    this.files.setKey(path, { type: 'file', content, isBinary });
  }

  #removePath(path: string) {
    const descendantsPrefix = `${path}/`;

    for (const [entryPath, entry] of Object.entries(this.files.get())) {
      if (entryPath === path || entryPath.startsWith(descendantsPrefix)) {
        if (entry?.type === 'file') {
          this.#size--;
        }

        this.files.setKey(entryPath, undefined);
      }
    }
  }

  #shouldIgnorePath(path: string) {
    return path.split('/').some((segment) => segment === 'node_modules' || segment === '.git');
  }

  #decodeFileContent(buffer?: Uint8Array) {
    if (!buffer || buffer.byteLength === 0) {
      return '';
    }

    try {
      return utf8TextDecoder.decode(buffer);
    } catch (error) {
      console.log(error);
      return '';
    }
  }
}

function isBinaryFile(buffer: Uint8Array | undefined) {
  if (buffer === undefined) {
    return false;
  }

  return getEncoding(convertToBuffer(buffer), { chunkLength: 100 }) === 'binary';
}

/**
 * Converts a `Uint8Array` into a Node.js `Buffer` by copying the prototype.
 * The goal is to  avoid expensive copies. It does create a new typed array
 * but that's generally cheap as long as it uses the same underlying
 * array buffer.
 */
function convertToBuffer(view: Uint8Array): Buffer {
  const buffer = new Uint8Array(view.buffer, view.byteOffset, view.byteLength);

  Object.setPrototypeOf(buffer, Buffer.prototype);

  return buffer as Buffer;
}
