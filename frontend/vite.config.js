import { fileURLToPath } from "node:url";
export default {
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  server: { proxy: { "/api": "http://127.0.0.1:8787" } },
  build: { outDir: "../backend/cmd/server/web", emptyOutDir: true },
};
