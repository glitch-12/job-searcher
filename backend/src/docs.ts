import fs from "node:fs";
import path from "node:path";
import { Express } from "express";
import swaggerUi from "swagger-ui-express";
import YAML from "yaml";

export function mountDocs(app: Express): void {
  const openapiPath = path.join(__dirname, "..", "openapi.yaml");
  const document = YAML.parse(fs.readFileSync(openapiPath, "utf-8"));
  app.use("/docs", swaggerUi.serve, swaggerUi.setup(document));
}
