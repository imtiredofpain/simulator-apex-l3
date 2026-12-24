import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { build } from "esbuild";
import { createElement } from "react";
import { renderToString } from "react-dom/server";

const require = createRequire(import.meta.url);
const { QueryClient, QueryClientProvider } = require("@tanstack/react-query");

// Render the actual route without resolving lazy imports or contacting a server.
async function renderRoute(deadline) {
  const bundle = await build({
    stdin: {
      contents: `
        export { AppSettingsRoutes } from "./src/features/AppSettings/routes";
        export { AdminDeadline } from "./src/features/Auth/adminDeadline";
      `,
      resolveDir: process.cwd(),
    },
    tsconfig: "tsconfig.app.json",
    platform: "node",
    format: "cjs",
    external: ["react", "@tanstack/react-query"],
    bundle: true,
    write: false,
    plugins: [{
      name: "settings-test",
      setup(builder) {
        const mocks = {
          "@features/Auth/ui/AdminAccessGate": 'export const AdminAccessGate = () => "access check";',
          "@shared/api/endpoints": 'export const http = {}; export const endpoints = {appSettings:{list:{__tags:["admin-settings:list"]}}};',
          "@shared/components/SimplePage": 'export const SimplePage = ({contentComponent}) => contentComponent;',
        };
        builder.onResolve({ filter: /^@/ }, ({ path }) =>
          Object.hasOwn(mocks, path) ? { path, namespace: "mock" } : undefined);
        builder.onLoad({ filter: /.*/, namespace: "mock" }, ({ path }) => ({ contents: mocks[path] }));
      },
    }],
  });
  const mod = { exports: {} };
  new Function("module", "exports", "require", bundle.outputFiles[0].text)(mod, mod.exports, require);
  const { AppSettingsRoutes, AdminDeadline } = mod.exports;
  const client = new QueryClient();
  const html = renderToString(createElement(QueryClientProvider, { client },
    createElement(AdminDeadline.Provider, { value: deadline }, createElement(AppSettingsRoutes[0].element))));
  const query = client.getQueryState(["admin-settings:list"]);
  client.clear();
  return { html, query };
}

test("authorized route registers the settings query on the first render", async () => {
  const { html, query } = await renderRoute(Date.now() + 60000);
  assert.match(html, /Загрузка настроек/);
  assert.ok(query);
});

test("settings query is absent while waiting for access", async () => {
  const { html, query } = await renderRoute(null);
  assert.match(html, /access check/);
  assert.equal(query, undefined);
});
