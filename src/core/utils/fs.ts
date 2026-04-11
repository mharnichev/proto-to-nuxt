import { access, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";

export async function exists(targetPath: string): Promise<boolean> {
  try {
    await access(targetPath);
    return true;
  } catch {
    return false;
  }
}

export async function readJsonFile<T>(targetPath: string): Promise<T> {
  const contents = await readFile(targetPath, "utf8");
  return JSON.parse(contents) as T;
}

export async function ensureParentDirectory(targetPath: string): Promise<void> {
  await mkdir(path.dirname(targetPath), { recursive: true });
}

export async function writeTextFile(
  targetPath: string,
  contents: string,
): Promise<void> {
  await ensureParentDirectory(targetPath);
  await writeFile(targetPath, contents, "utf8");
}

export async function listFilesRecursively(
  directoryPath: string,
): Promise<string[]> {
  const entries = await readdir(directoryPath, { withFileTypes: true });
  const nestedFiles = await Promise.all(
    entries.map(async (entry) => {
      const entryPath = path.join(directoryPath, entry.name);
      if (entry.isDirectory()) {
        return listFilesRecursively(entryPath);
      }

      return [entryPath];
    }),
  );

  return nestedFiles.flat().sort((left, right) => left.localeCompare(right));
}
