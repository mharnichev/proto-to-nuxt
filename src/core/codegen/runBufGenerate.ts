import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import type { FilePlan } from "../../types/index.js";
import { renderBufGenTemplate } from "../templates/bufGenTemplate.js";
import { runCommand, resolveBinaryPath } from "../utils/exec.js";
import { exists, listFilesRecursively, writeTextFile } from "../utils/fs.js";
import { toPosixPath } from "../utils/paths.js";

export interface RunBufGenerateOptions {
  protoRoot: string;
  absoluteFilePaths: string[];
  outDir: string;
}

export async function runBufGenerate(
  options: RunBufGenerateOptions,
): Promise<FilePlan[]> {
  const stageDir = await mkdtemp(path.join(os.tmpdir(), "proto-to-nuxt-"));
  const stageProtoSourceDir = path.join(stageDir, "proto-source");
  const stageProtoOutDir = path.join(stageDir, "generated", "proto");
  const stageTemplatePath = path.join(stageProtoSourceDir, "buf.gen.yaml");
  const cacheDir = path.join(stageDir, ".buf-cache");
  const relativePaths = options.absoluteFilePaths.map((filePath) =>
    toPosixPath(path.relative(options.protoRoot, filePath)),
  );

  try {
    await Promise.all(
      options.absoluteFilePaths.map(async (absoluteFilePath) => {
        const relativePath = path.relative(options.protoRoot, absoluteFilePath);
        await writeTextFile(
          path.join(stageProtoSourceDir, relativePath),
          await readFile(absoluteFilePath, "utf8"),
        );
      }),
    );
    await writeTextFile(
      stageTemplatePath,
      renderBufGenTemplate(toPosixPath(stageProtoOutDir)),
    );

    const bufBinary = await resolveBinaryPath("buf");
    const nodeBinDir = path.dirname(bufBinary);
    const args = [
      "generate",
      ".",
      "--template",
      path.basename(stageTemplatePath),
      ...relativePaths.flatMap((relativePath) => ["--path", relativePath]),
    ];

    await runCommand(bufBinary, args, stageProtoSourceDir, {
      BUF_CACHE_DIR: cacheDir,
      PATH: `${nodeBinDir}${path.delimiter}${process.env.PATH ?? ""}`,
    });

    if (!(await exists(stageProtoOutDir))) {
      return [];
    }

    const artifactPaths = await listFilesRecursively(stageProtoOutDir);
    return Promise.all(
      artifactPaths.map(async (artifactPath) => ({
        path: path.join(
          options.outDir,
          "generated",
          "proto",
          path.relative(stageProtoOutDir, artifactPath),
        ),
        contents: await readFile(artifactPath, "utf8"),
      })),
    );
  } finally {
    await rm(stageDir, { recursive: true, force: true });
  }
}
