#!/usr/bin/env node
import { createProgram } from "./createProgram.js";

createProgram()
  .parseAsync(process.argv)
  .catch((error: unknown) => {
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
