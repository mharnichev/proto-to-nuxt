import path from "node:path";

import { describe, expect, it } from "vitest";

import { normalizeGenerateOptions } from "../src/core/config/loadConfig.js";

describe("normalizeGenerateOptions", () => {
  it("normalizes CLI flags into resolved generator options", async () => {
    const options = await normalizeGenerateOptions(
      {
        proto: "./fixtures/greeter.proto",
        out: "./output",
        baseUrl: "http://localhost:3000",
        include: "**/*.proto",
        services: "GreeterService,OtherService",
        force: true,
        dryRun: true,
      },
      process.cwd(),
    );

    expect(options).toEqual({
      protoPath: path.resolve("fixtures/greeter.proto"),
      outDir: path.resolve("output"),
      baseUrl: "http://localhost:3000",
      include: "**/*.proto",
      services: ["GreeterService", "OtherService"],
      force: true,
      dryRun: true,
    });
  });
});

