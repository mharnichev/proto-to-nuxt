import { rm } from "node:fs/promises";

import type { FilePlan } from "../../types/index.js";
import { ProtoToNuxtError } from "../utils/errors.js";
import { ensureParentDirectory, exists, writeTextFile } from "../utils/fs.js";

export async function assertWritableTargets(
  filePlans: FilePlan[],
  force: boolean,
): Promise<void> {
  const existingFiles: string[] = [];

  for (const filePlan of filePlans) {
    if (await exists(filePlan.path)) {
      existingFiles.push(filePlan.path);
    }
  }

  if (!force && existingFiles.length > 0) {
    throw new ProtoToNuxtError(
      `Refusing to overwrite existing files. Re-run with --force.\n${existingFiles.join("\n")}`,
    );
  }
}

export async function cleanTargets(filePlans: FilePlan[]): Promise<void> {
  const uniquePaths = Array.from(new Set(filePlans.map((filePlan) => filePlan.path)));
  await Promise.all(uniquePaths.map((targetPath) => rm(targetPath, { force: true })));
}

export async function writeFilePlan(filePlans: FilePlan[], dryRun: boolean): Promise<void> {
  for (const filePlan of filePlans) {
    if (dryRun) {
      console.log(`[dry-run] write ${filePlan.path}`);
      continue;
    }

    await ensureParentDirectory(filePlan.path);
    await writeTextFile(filePlan.path, filePlan.contents);
  }
}

