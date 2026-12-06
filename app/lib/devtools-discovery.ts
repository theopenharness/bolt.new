export const CHROME_DEVTOOLS_DISCOVERY_PATH = '/.well-known/appspecific/com.chrome.devtools.json';

export function isChromeDevToolsDiscoveryRequest(url: string | undefined): boolean {
  return url?.split('?')[0] === CHROME_DEVTOOLS_DISCOVERY_PATH;
}
