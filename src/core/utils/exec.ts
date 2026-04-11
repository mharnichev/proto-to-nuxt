import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { ProtoToNuxtError } from "./errors.js";
import { exists } from "./fs.js";

const currentFile = fileURLToPath(import.meta.url);
const packageRoot = path.resolve(path.dirname(currentFile), "../../..");

export async function resolveBinaryPath(binaryName: string): Promise<string> {
  const binaryFileName =
    process.platform === "win32" ? `${binaryName}.cmd` : binaryName;
  const candidateRoots = [
    packageRoot,
    path.resolve(packageRoot, ".."),
    process.cwd(),
  ];

  for (const root of candidateRoots) {
    const candidate = path.join(root, "node_modules", ".bin", binaryFileName);
    if (await exists(candidate)) {
      return candidate;
    }
  }

  throw new ProtoToNuxtError(
    `Unable to find the "${binaryName}" binary. Run "pnpm install" before generating clients.`,
  );
}

export async function runCommand(
  command: string,
  args: string[],
  cwd: string,
  env?: NodeJS.ProcessEnv,
): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const child = spawn(command, args, {
      cwd,
      env: {
        ...process.env,
        ...env,
      },
      stdio: "inherit",
    });

    child.on("error", (error) => {
      reject(error);
    });

    child.on("close", (code) => {
      if (code === 0) {
        resolve();
        return;
      }

      reject(
        new ProtoToNuxtError(
          `Command failed with exit code ${code}: ${command} ${args.join(" ")}`,
        ),
      );
    });
  });
}
