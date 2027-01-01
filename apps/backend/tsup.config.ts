import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts"],
  outDir: "dist",
  format: ["esm"],
  target: "node24",
  platform: "node",
  clean: true,
  sourcemap: true,
  // Com emitDecoratorMetadata ligado no tsconfig, o tsup usa o SWC
  // para gerar os metadados que o tsyringe precisa.
});
