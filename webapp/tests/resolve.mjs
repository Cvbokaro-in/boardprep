import { existsSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

const SRC = new URL("../src/", import.meta.url);

export async function resolve(specifier, context, next) {
  const base = specifier.startsWith("@/")
    ? new URL(specifier.slice(2), SRC)
    : specifier.startsWith(".") && context.parentURL
    ? new URL(specifier, context.parentURL)
    : null;
  if (base && !/\.(?:[cm]?[jt]sx?|json)$/.test(base.pathname)) {
    for (const ext of [".ts", ".tsx", ".mts", "/index.ts"]) {
      const file = fileURLToPath(base) + ext;
      if (existsSync(file)) return next(pathToFileURL(file).href, context);
    }
  }
  return next(specifier, context);
}
