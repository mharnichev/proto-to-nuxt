#!/usr/bin/env node
import path from "node:path";

import { Command } from "commander";

import { DEFAULT_CONFIG_FILE, createDefaultConfigContents, normalizeGenerateOptions } from "../core/config/loadConfig.js";
import { runGenerateCommand } from "../core/codegen/generateCommand.js";
import { ProtoToNuxtError } from "../core/utils/errors.js";
import { exists, writeTextFile } from "../core/utils/fs.js";

const program = new Command();

program
  .name("proto-to-nuxt")
  .description("Generate Nuxt 3 friendly wrappers for local .proto files.")
  .version("0.1.0");

program
  .command("generate")
  .description("Generate Protobuf-ES artifacts and Nuxt wrappers.")
  .option("--proto <path>", "Path to a .proto file or directory of .proto files")
  .option("--out <path>", "Output directory")
  .option("--baseUrl <url>", "Base URL used by generated transport factories")
  .option("--include <glob>", "Glob used when --proto points at a directory")
  .option("--services <comma-separated>", "Restrict generation to specific services")
  .option("--force", "Overwrite existing generated files")
  .option("--dry-run", "Print planned writes without creating files")
  .action(async (options) => {
    try {
      const normalizedOptions = await normalizeGenerateOptions(options, process.cwd());
      await runGenerateCommand(normalizedOptions);
    } catch (error) {
      handleCliError(error);
    }
  });

program
  .command("init")
  .description("Scaffold a default proto-to-nuxt config file.")
  .action(async () => {
    try {
      const targetPath = path.resolve(process.cwd(), DEFAULT_CONFIG_FILE);
      if (await exists(targetPath)) {
        throw new ProtoToNuxtError(`Config already exists: ${targetPath}`);
      }

      await writeTextFile(targetPath, createDefaultConfigContents());
      console.log(`[proto-to-nuxt] wrote ${targetPath}`);
    } catch (error) {
      handleCliError(error);
    }
  });

program.parseAsync(process.argv).catch((error: unknown) => {
  handleCliError(error);
});

function handleCliError(error: unknown): never {
  if (error instanceof Error) {
    console.error(`[proto-to-nuxt] ${error.message}`);
  } else {
    console.error("[proto-to-nuxt] Unknown error");
  }

  process.exit(1);
}

