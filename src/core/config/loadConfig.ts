import path from "node:path";

import type {
  GenerateCommandOptions,
  NormalizedGenerateOptions,
  ProtoToNuxtConfigFile,
} from "../../types/index.js";
import { ProtoToNuxtError } from "../utils/errors.js";
import { exists, readJsonFile } from "../utils/fs.js";

export const DEFAULT_OUT_DIR = "proto-to-nuxt-output";
export const DEFAULT_BASE_URL = "http://localhost:8080";
export const DEFAULT_INCLUDE = "**/*.proto";
export const DEFAULT_CONFIG_FILE = "proto-to-nuxt.config.json";

function assertOptionalString(
  value: unknown,
  key: keyof ProtoToNuxtConfigFile,
): asserts value is string | undefined {
  if (value !== undefined && typeof value !== "string") {
    throw new ProtoToNuxtError(
      `Expected "${key}" in ${DEFAULT_CONFIG_FILE} to be a string.`,
    );
  }
}

function assertOptionalStringArray(
  value: unknown,
  key: keyof ProtoToNuxtConfigFile,
): asserts value is string[] | undefined {
  if (
    value !== undefined &&
    (!Array.isArray(value) || value.some((entry) => typeof entry !== "string"))
  ) {
    throw new ProtoToNuxtError(
      `Expected "${key}" in ${DEFAULT_CONFIG_FILE} to be an array of strings.`,
    );
  }
}

export function validateConfigFile(
  config: ProtoToNuxtConfigFile,
): ProtoToNuxtConfigFile {
  assertOptionalString(config.proto, "proto");
  assertOptionalString(config.out, "out");
  assertOptionalString(config.baseUrl, "baseUrl");
  assertOptionalString(config.include, "include");
  assertOptionalStringArray(config.services, "services");

  return config;
}

export async function loadConfigFile(
  cwd: string,
): Promise<ProtoToNuxtConfigFile> {
  const configPath = path.resolve(cwd, DEFAULT_CONFIG_FILE);
  if (!(await exists(configPath))) {
    return {};
  }

  return validateConfigFile(
    await readJsonFile<ProtoToNuxtConfigFile>(configPath),
  );
}

function normalizeServicesValue(rawServices?: string | string[]): string[] {
  const values = Array.isArray(rawServices)
    ? rawServices
    : rawServices?.split(",");

  return (values ?? []).map((entry) => entry.trim()).filter(Boolean);
}

export function validateGenerateOptions(
  options: NormalizedGenerateOptions,
): NormalizedGenerateOptions {
  if (!options.protoPath) {
    throw new ProtoToNuxtError(
      `Missing --proto <path>. You can also define "proto" in ${DEFAULT_CONFIG_FILE}.`,
    );
  }

  if (!options.baseUrl.trim()) {
    throw new ProtoToNuxtError("Expected --baseUrl to be a non-empty string.");
  }

  if (!options.include.trim()) {
    throw new ProtoToNuxtError("Expected --include to be a non-empty glob.");
  }

  return options;
}

export async function normalizeGenerateOptions(
  rawOptions: GenerateCommandOptions,
  cwd: string,
): Promise<NormalizedGenerateOptions> {
  const config = await loadConfigFile(cwd);
  const protoValue = rawOptions.proto ?? config.proto;
  if (!protoValue) {
    throw new ProtoToNuxtError(
      `Missing --proto <path>. You can also define "proto" in ${DEFAULT_CONFIG_FILE}.`,
    );
  }

  const normalizedOptions: NormalizedGenerateOptions = {
    cwd,
    protoPath: path.resolve(cwd, protoValue),
    outDir: path.resolve(cwd, rawOptions.out ?? config.out ?? DEFAULT_OUT_DIR),
    baseUrl: rawOptions.baseUrl ?? config.baseUrl ?? DEFAULT_BASE_URL,
    include: rawOptions.include ?? config.include ?? DEFAULT_INCLUDE,
    services: normalizeServicesValue(rawOptions.services ?? config.services),
    force: rawOptions.force ?? false,
    dryRun: rawOptions.dryRun ?? false,
  };

  return validateGenerateOptions(normalizedOptions);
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
