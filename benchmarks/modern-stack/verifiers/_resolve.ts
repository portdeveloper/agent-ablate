import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";

export async function importWorktreeFile<T = Record<string, unknown>>(relPath: string): Promise<T> {
  const full = path.resolve(process.cwd(), relPath);
  return (await import(pathToFileURL(full).href)) as T;
}

export async function importWorktreePkg<T = Record<string, unknown>>(specifier: string): Promise<T> {
  const req = createRequire(path.resolve(process.cwd(), "package.json"));
  const resolved = req.resolve(specifier);
  return (await import(pathToFileURL(resolved).href)) as T;
}
