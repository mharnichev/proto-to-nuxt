import path from "node:path";

import { runCommand, resolveBinaryPath } from "../utils/exec.js";
import { toPosixPath } from "../utils/paths.js";

export interface RunBufGenerateOptions {
  protoRoot: string;
  absoluteFilePaths: string[];
  bufGenConfigPath: string;
  dryRun: boolean;
}

export async function runBufGenerate(options: RunBufGenerateOptions): Promise<void> {
  const relativePaths = options.absoluteFilePaths.map((filePath) =>
    toPosixPath(path.relative(options.protoRoot, filePath)),
  );
  const cwd = path.dirname(options.bufGenConfigPath);
  const args = [
    "generate",
    options.protoRoot,
    "--template",
    path.basename(options.bufGenConfigPath),
    ...relativePaths.flatMap((relativePath) => ["--path", relativePath]),
  ];

  if (options.dryRun) {
    console.log(`[dry-run] buf ${args.join(" ")}`);
    return;
  }

  const bufBinary = await resolveBinaryPath("buf");
  await runCommand(bufBinary, args, cwd);
}
