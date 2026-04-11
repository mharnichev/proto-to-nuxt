import { stat } from "node:fs/promises";
import path from "node:path";

import fg from "fast-glob";

import { ProtoToNuxtError } from "../utils/errors.js";
import { toPosixPath } from "../utils/paths.js";

export interface ProtoFileDiscoveryResult {
  protoRoot: string;
  absoluteFilePaths: string[];
}

export async function discoverProtoFiles(
  protoPath: string,
  includePattern: string,
): Promise<ProtoFileDiscoveryResult> {
  const protoStats = await stat(protoPath).catch(() => null);
  if (!protoStats) {
    throw new ProtoToNuxtError(`Proto path does not exist: ${protoPath}`);
  }

  if (protoStats.isFile()) {
    if (!protoPath.endsWith(".proto")) {
      throw new ProtoToNuxtError(`Expected a .proto file: ${protoPath}`);
    }

    return {
      protoRoot: path.dirname(protoPath),
      absoluteFilePaths: [path.resolve(protoPath)],
    };
  }

  const matches = await fg(includePattern, {
    cwd: protoPath,
    onlyFiles: true,
    absolute: true,
    unique: true,
  });

  const protoFiles = matches
    .filter((filePath) => filePath.endsWith(".proto"))
    .sort((left, right) => toPosixPath(left).localeCompare(toPosixPath(right)));

  if (protoFiles.length === 0) {
    throw new ProtoToNuxtError(
      `No .proto files matched "${includePattern}" inside ${protoPath}`,
    );
  }

  return {
    protoRoot: protoPath,
    absoluteFilePaths: protoFiles,
  };
}

