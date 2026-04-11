import { readFile } from "node:fs/promises";

import type {
  FilePlan,
  WriteManifestEntry,
  WriteManifestSummary,
  WriteStatus,
} from "../../types/index.js";
import { ProtoToNuxtError } from "../utils/errors.js";
import { ensureParentDirectory, exists, writeTextFile } from "../utils/fs.js";

function summarize(entries: WriteManifestEntry[]): WriteManifestSummary {
  return entries.reduce<WriteManifestSummary>(
    (summary, entry) => {
      summary[entry.status] += 1;
      return summary;
    },
    {
      created: 0,
      overwritten: 0,
      unchanged: 0,
    },
  );
}

async function resolveWriteStatus(filePlan: FilePlan): Promise<WriteStatus> {
  if (!(await exists(filePlan.path))) {
    return "created";
  }

  const currentContents = await readFile(filePlan.path, "utf8");
  if (currentContents === filePlan.contents) {
    return "unchanged";
  }

  return "overwritten";
}

export async function createWriteManifest(
  filePlans: FilePlan[],
): Promise<WriteManifestEntry[]> {
  return Promise.all(
    filePlans.map(async (filePlan) => ({
      path: filePlan.path,
      status: await resolveWriteStatus(filePlan),
    })),
  );
}

export function assertWriteManifest(
  manifest: WriteManifestEntry[],
  force: boolean,
): void {
  const overwrittenEntries = manifest.filter(
    (entry) => entry.status === "overwritten",
  );
  if (!force && overwrittenEntries.length > 0) {
    throw new ProtoToNuxtError(
      `Refusing to overwrite existing files. Re-run with --force.\n${overwrittenEntries
        .map((entry) => entry.path)
        .join("\n")}`,
    );
  }
}

export async function writeFilePlan(
  filePlans: FilePlan[],
  manifest: WriteManifestEntry[],
  dryRun: boolean,
): Promise<WriteManifestSummary> {
  const manifestByPath = new Map(
    manifest.map((entry) => [entry.path, entry.status]),
  );

  for (const filePlan of filePlans) {
    const status = manifestByPath.get(filePlan.path);
    if (status === "unchanged") {
      continue;
    }

    if (dryRun) {
      console.log(`[dry-run] ${status} ${filePlan.path}`);
      continue;
    }

    await ensureParentDirectory(filePlan.path);
    await writeTextFile(filePlan.path, filePlan.contents);
  }

  return summarize(manifest);
}
