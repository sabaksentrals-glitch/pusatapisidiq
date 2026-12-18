import { existsSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../src");

function withExt(file) {
  if (existsSync(file) && statSync(file).isFile()) return file;
  for (const ext of [".ts", ".tsx", ".mjs", ".js"]) {
    if (existsSync(file + ext)) return file + ext;
  }
  return null;
}

function needsExt(specifier) {
  return !/\.(ts|tsx|mts|js|mjs|cjs|json|node)$/.test(specifier);
}

export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith("@/")) {
    const file = withExt(path.join(root, specifier.slice(2)));
    if (file) return nextResolve(pathToFileURL(file).href, context);
  }
  if ((specifier.startsWith("./") || specifier.startsWith("../")) && needsExt(specifier) && context.parentURL?.startsWith("file:")) {
    const base = path.resolve(path.dirname(fileURLToPath(context.parentURL)), specifier);
    const file = withExt(base);
    if (file) return nextResolve(pathToFileURL(file).href, context);
  }
  return nextResolve(specifier, context);
}
