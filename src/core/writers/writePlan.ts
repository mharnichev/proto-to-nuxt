import { readFile } from "node:fs/promises";

import type {
  FilePlan,
  PlannedWriteStatus,
  WriteManifestEntry,
  WriteResult,
  WriteResultSummary,
} from "../../types/index.js";
import { ProtoToNuxtError } from "../utils/errors.js";
import { ensureParentDirectory, exists, writeTextFile } from "../utils/fs.js";

function summarize(results: WriteResult[]): WriteResultSummary {
  return results.reduce<WriteResultSummary>(
    (summary, result) => {
      summary[result.status] += 1;
      return summary;
    },
    {
      created: 0,
      overwritten: 0,
      unchanged: 0,
      skipped: 0,
    },
  );
}

async function resolvePlannedWriteStatus(
  filePlan: FilePlan,
): Promise<PlannedWriteStatus> {
  if (!(await exists(filePlan.path))) {
    return "created";
  }

  const currentContents = await readFile(filePlan.path, "utf8");
  if (currentContents === filePlan.contents) {
    return "unchanged";
  }

  return "overwritten";
}

function toDryRunMessage(
  filePlan: FilePlan,
  plannedStatus: PlannedWriteStatus,
): string {
  switch (plannedStatus) {
    case "created":
      return `[dry-run] would create ${filePlan.path}`;
    case "overwritten":
      return `[dry-run] would overwrite ${filePlan.path}`;
    case "unchanged":
      return `[dry-run] unchanged ${filePlan.path}`;
  }
}

export async function createWriteManifest(
  filePlans: FilePlan[],
): Promise<WriteManifestEntry[]> {
  return Promise.all(
    filePlans.map(async (filePlan) => ({
      path: filePlan.path,
      plannedStatus: await resolvePlannedWriteStatus(filePlan),
    })),
  );
}

export function assertWriteManifest(
  manifest: WriteManifestEntry[],
  force: boolean,
): void {
  const overwrittenEntries = manifest.filter(
    (entry) => entry.plannedStatus === "overwritten",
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
): Promise<WriteResultSummary> {
  const manifestByPath = new Map(
    manifest.map((entry) => [entry.path, entry.plannedStatus]),
  );
  const results: WriteResult[] = [];

  for (const filePlan of filePlans) {
    const plannedStatus = manifestByPath.get(filePlan.path);
    if (!plannedStatus) {
      continue;
    }

    if (dryRun) {
      console.log(toDryRunMessage(filePlan, plannedStatus));
      results.push({
        path: filePlan.path,
        plannedStatus,
        status: plannedStatus === "unchanged" ? "unchanged" : "skipped",
      });
      continue;
    }

    if (plannedStatus === "unchanged") {
      results.push({
        path: filePlan.path,
        plannedStatus,
        status: "unchanged",
      });
      continue;
    }

    await ensureParentDirectory(filePlan.path);
    await writeTextFile(filePlan.path, filePlan.contents);
    results.push({
      path: filePlan.path,
      plannedStatus,
      status: plannedStatus,
    });
  }

  return summarize(results);
}
