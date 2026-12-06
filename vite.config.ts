import { cloudflareDevProxyVitePlugin as remixCloudflareDevProxy, vitePlugin as remixVitePlugin } from '@remix-run/dev';
import { cwd, env as processEnv } from 'node:process';
import { isChromeDevToolsDiscoveryRequest } from './app/lib/devtools-discovery';
import { applyModelEnvironment } from './app/lib/llm/environment';
import UnoCSS from 'unocss/vite';
import { defineConfig, loadEnv, type ViteDevServer } from 'vite';
import { nodePolyfills } from 'vite-plugin-node-polyfills';
import { optimizeCssModules } from 'vite-plugin-optimize-css-modules';
import tsconfigPaths from 'vite-tsconfig-paths';

export default defineConfig((config) => {
  const modelEnv = loadEnv(config.mode, cwd(), ['OLLAMA_', 'OPENROUTER_']);
  applyModelEnvironment(processEnv, modelEnv);

  return {
    css: {
      preprocessorOptions: {
        scss: {
          api: 'modern',
        },
      },
    },
    build: {
      target: 'esnext',
    },
    plugins: [
      nodePolyfills({
        include: ['path', 'buffer'],
      }),
      ignoreChromeDevToolsDiscoveryPlugin(),
      config.mode !== 'test' && remixCloudflareDevProxy(),
      remixVitePlugin({
        future: {
          v3_fetcherPersist: true,
          v3_lazyRouteDiscovery: true,
          v3_relativeSplatPath: true,
          v3_singleFetch: true,
          v3_throwAbortReason: true,
        },
      }),
      UnoCSS(),
      tsconfigPaths(),
      chrome129IssuePlugin(),
      config.mode === 'production' && optimizeCssModules({ apply: 'build' }),
    ],
  };
});

function ignoreChromeDevToolsDiscoveryPlugin() {
  return {
    name: 'ignore-chrome-devtools-discovery',
    configureServer(server: ViteDevServer) {
      server.middlewares.use((req, res, next) => {
        if (!isChromeDevToolsDiscoveryRequest(req.url)) {
          next();

          return;
        }

        /**
         * This optional probe enables automatic DevTools workspaces.
         * Return a quiet 404 without exposing a local workspace root.
         */
        res.statusCode = 404;
        res.setHeader('content-type', 'application/json; charset=utf-8');
        res.end();
      });
    },
  };
}

function chrome129IssuePlugin() {
  return {
    name: 'chrome129IssuePlugin',
    configureServer(server: ViteDevServer) {
      server.middlewares.use((req, res, next) => {
        const raw = req.headers['user-agent']?.match(/Chrom(e|ium)\/([0-9]+)\./);

        if (raw) {
          const version = parseInt(raw[2], 10);

          if (version === 129) {
            res.setHeader('content-type', 'text/html');
            res.end(
              '<body><h1>Please use Chrome Canary for testing.</h1><p>Chrome 129 has an issue with JavaScript modules & Vite local development, see <a href="https://github.com/stackblitz/bolt.new/issues/86#issuecomment-2395519258">for more information.</a></p><p><b>Note:</b> This only impacts <u>local development</u>. `pnpm run build` and `pnpm run start` will work fine in this browser.</p></body>',
            );

            return;
          }
        }

        next();
      });
    },
  };
}
