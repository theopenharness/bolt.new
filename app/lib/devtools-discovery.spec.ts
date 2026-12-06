import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { CHROME_DEVTOOLS_DISCOVERY_PATH, isChromeDevToolsDiscoveryRequest } from './devtools-discovery';

describe('Chrome DevTools discovery probe', () => {
  it('recognizes the optional probe with any query string', () => {
    fc.assert(
      fc.property(fc.string(), (query) => {
        expect(isChromeDevToolsDiscoveryRequest(`${CHROME_DEVTOOLS_DISCOVERY_PATH}?${query}`)).toBe(true);
      }),
    );
  });

  it('does not intercept unrelated requests', () => {
    fc.assert(
      fc.property(
        fc.string().filter((url) => !isChromeDevToolsDiscoveryRequest(url)),
        (url) => {
          expect(isChromeDevToolsDiscoveryRequest(url)).toBe(false);
        },
      ),
    );
    expect(isChromeDevToolsDiscoveryRequest(undefined)).toBe(false);
  });
});
