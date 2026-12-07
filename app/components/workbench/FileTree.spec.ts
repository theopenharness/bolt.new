import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { FileMap } from '~/lib/stores/files';
import { buildFileList } from './FileTree';

describe('FileTree node generation', () => {
  it('emits unique React keys when path aliases normalize to the same node', () => {
    fc.assert(
      fc.property(fc.array(fc.uuid(), { minLength: 1, maxLength: 8 }), (ids) => {
        const files: FileMap = Object.fromEntries(
          ids.flatMap((id) => {
            const file = `src/${id}.tsx`;
            const entry = { type: 'file' as const, content: '', isBinary: false };

            return [
              [`/home/project/${file}`, entry],
              [`/home/project//${file}`, entry],
              [`home/project/${file}`, entry],
            ];
          }),
        );

        files['/home/project/src'] = { type: 'file', content: '', isBinary: false };
        files['/home/project/src/'] = { type: 'folder' };

        const nodes = buildFileList(files, '/home/project', true, []);
        const keys = nodes.map(({ kind, fullPath }) => `${kind}:${fullPath}`);
        const paths = nodes.map(({ fullPath }) => fullPath);

        expect(new Set(keys).size).toBe(keys.length);
        expect(new Set(paths).size).toBe(paths.length);
      }),
    );
  });
});
