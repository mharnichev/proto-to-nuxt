import path from "node:path";
import { readFile } from "node:fs/promises";

import type { ProtoService } from "../../types/index.js";
import { replaceProtoExtension, toPosixPath } from "../utils/paths.js";
import { extractRpcMethods } from "./extractRpcMethods.js";
import {
  assertWellFormedServiceBlocks,
  extractServices,
} from "./extractServices.js";
import { stripProtoComments } from "./stripComments.js";

export async function parseProtoFile(
  absoluteFilePath: string,
  protoRoot: string,
): Promise<ProtoService[]> {
  const rawSource = await readFile(absoluteFilePath, "utf8");
  const source = stripProtoComments(rawSource);
  const packageName =
    source.match(/\bpackage\s+([A-Za-z0-9_.]+)\s*;/u)?.[1] ?? null;
  const relativeProtoPath = toPosixPath(
    path.relative(protoRoot, absoluteFilePath),
  );
  const generatedModulePath = toPosixPath(
    replaceProtoExtension(relativeProtoPath),
  );
  assertWellFormedServiceBlocks(source);
  const serviceBlocks = extractServices(source);

  return serviceBlocks.map((serviceBlock) => ({
    name: serviceBlock.name,
    packageName,
    filePath: absoluteFilePath,
    relativeProtoPath,
    generatedModulePath,
    methods: extractRpcMethods(serviceBlock.body),
  }));
}

export async function parseProtoFiles(
  absoluteFilePaths: string[],
  protoRoot: string,
): Promise<ProtoService[]> {
  const services = await Promise.all(
    absoluteFilePaths.map((filePath) => parseProtoFile(filePath, protoRoot)),
  );

  return services.flat();
}
