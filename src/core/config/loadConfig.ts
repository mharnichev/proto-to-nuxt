import path from "node:path";

import type { GenerateCommandOptions, NormalizedGenerateOptions, ProtoToNuxtConfigFile } from "../../types/index.js";
import { ProtoToNuxtError } from "../utils/errors.js";
import { exists, readJsonFile } from "../utils/fs.js";

export const DEFAULT_OUT_DIR = "proto-to-nuxt-output";
export const DEFAULT_BASE_URL = "http://localhost:8080";
export const DEFAULT_INCLUDE = "**/*.proto";
export const DEFAULT_CONFIG_FILE = "proto-to-nuxt.config.json";

export async function loadConfigFile(cwd: string): Promise<ProtoToNuxtConfigFile> {
  const configPath = path.resolve(cwd, DEFAULT_CONFIG_FILE);
  if (!(await exists(configPath))) {
    return {};
  }

  return readJsonFile<ProtoToNuxtConfigFile>(configPath);
}

export async function normalizeGenerateOptions(
  rawOptions: GenerateCommandOptions,
  cwd: string,
): Promise<NormalizedGenerateOptions> {
  const config = await loadConfigFile(cwd);
  const services = rawOptions.services
    ? rawOptions.services.split(",").map((entry) => entry.trim()).filter(Boolean)
    : (config.services ?? []);

  const protoValue = rawOptions.proto ?? config.proto;
  if (!protoValue) {
    throw new ProtoToNuxtError(
      `Missing --proto <path>. You can also define "proto" in ${DEFAULT_CONFIG_FILE}.`,
    );
  }

  return {
    protoPath: path.resolve(cwd, protoValue),
    outDir: path.resolve(cwd, rawOptions.out ?? config.out ?? DEFAULT_OUT_DIR),
    baseUrl: rawOptions.baseUrl ?? config.baseUrl ?? DEFAULT_BASE_URL,
    include: rawOptions.include ?? config.include ?? DEFAULT_INCLUDE,
    services,
    force: rawOptions.force ?? false,
    dryRun: rawOptions.dryRun ?? false,
  };
}

export function createDefaultConfigContents(): string {
  return `${JSON.stringify(
    {
      proto: "./fixtures/greeter.proto",
      out: "./proto-to-nuxt-output",
      baseUrl: "http://localhost:8080",
      include: "**/*.proto",
      services: [],
    },
    null,
    2,
  )}\n`;
}

