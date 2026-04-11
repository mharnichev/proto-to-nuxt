import path from "node:path";
import { readFile } from "node:fs/promises";

import type { ProtoMethod, ProtoService, RpcKind } from "../../types/index.js";
import { replaceProtoExtension, toPosixPath } from "../utils/paths.js";
import { stripProtoComments } from "./stripComments.js";

function inferRpcKind(clientStreaming: boolean, serverStreaming: boolean): RpcKind {
  if (clientStreaming && serverStreaming) {
    return "bidi_streaming";
  }

  if (clientStreaming) {
    return "client_streaming";
  }

  if (serverStreaming) {
    return "server_streaming";
  }

  return "unary";
}

function extractServiceBlock(source: string, startIndex: number): { body: string; endIndex: number } {
  const openBraceIndex = source.indexOf("{", startIndex);
  let depth = 0;

  for (let index = openBraceIndex; index < source.length; index += 1) {
    const current = source[index]!;
    if (current === "{") {
      depth += 1;
    }

    if (current === "}") {
      depth -= 1;
      if (depth === 0) {
        return {
          body: source.slice(openBraceIndex + 1, index),
          endIndex: index,
        };
      }
    }
  }

  return {
    body: "",
    endIndex: source.length,
  };
}

function parseMethods(serviceBody: string): ProtoMethod[] {
  const methodRegex =
    /rpc\s+([A-Za-z0-9_]+)\s*\(\s*(stream\s+)?([.\w]+)\s*\)\s+returns\s*\(\s*(stream\s+)?([.\w]+)\s*\)\s*(?:;|\{)/gmu;

  const methods: ProtoMethod[] = [];

  for (const match of serviceBody.matchAll(methodRegex)) {
    const clientStreaming = Boolean(match[2]);
    const serverStreaming = Boolean(match[4]);
    methods.push({
      name: match[1]!,
      requestType: match[3]!,
      responseType: match[5]!,
      clientStreaming,
      serverStreaming,
      kind: inferRpcKind(clientStreaming, serverStreaming),
    });
  }

  return methods;
}

export async function parseProtoFile(
  absoluteFilePath: string,
  protoRoot: string,
): Promise<ProtoService[]> {
  const rawSource = await readFile(absoluteFilePath, "utf8");
  const source = stripProtoComments(rawSource);
  const packageName = source.match(/\bpackage\s+([A-Za-z0-9_.]+)\s*;/u)?.[1] ?? null;
  const serviceRegex = /\bservice\s+([A-Za-z0-9_]+)\s*\{/gmu;
  const relativeProtoPath = toPosixPath(path.relative(protoRoot, absoluteFilePath));
  const generatedModulePath = toPosixPath(replaceProtoExtension(relativeProtoPath));

  const services: ProtoService[] = [];

  for (const match of source.matchAll(serviceRegex)) {
    const serviceName = match[1]!;
    const serviceBlock = extractServiceBlock(source, match.index ?? 0);
    services.push({
      name: serviceName,
      packageName,
      filePath: absoluteFilePath,
      relativeProtoPath,
      generatedModulePath,
      methods: parseMethods(serviceBlock.body),
    });
  }

  return services;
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

