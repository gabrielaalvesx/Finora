import { copyFileSync, mkdirSync } from "node:fs";
mkdirSync("public/api-docs", { recursive: true });
for (const name of [
  "swagger-ui.css",
  "swagger-ui-bundle.js",
  "LICENSE",
  "NOTICE",
])
  copyFileSync(
    "node_modules/swagger-ui-dist/" + name,
    "public/api-docs/" + name,
  );
copyFileSync("../docs/openapi.json", "public/api-docs/openapi.json");
