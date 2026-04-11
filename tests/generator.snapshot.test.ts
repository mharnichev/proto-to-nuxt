import path from "node:path";

import { describe, expect, it } from "vitest";

import { buildGenerationPlan } from "../src/core/codegen/buildGenerationPlan.js";
import { parseProtoFile } from "../src/core/parser/protoParser.js";

describe("buildGenerationPlan", () => {
  it("creates deterministic Nuxt wrapper output", async () => {
    const protoFile = path.resolve("fixtures/greeter.proto");
    const services = await parseProtoFile(protoFile, path.dirname(protoFile));
    const plan = buildGenerationPlan(services, {
      protoPath: protoFile,
      outDir: path.resolve(".tmp/output"),
      baseUrl: "http://localhost:8080",
      include: "**/*.proto",
      services: [],
      force: false,
      dryRun: true,
    });

    const snapshotPayload = plan.filePlans
      .map((filePlan) => ({
        path: path.relative(path.resolve(".tmp/output"), filePlan.path),
        contents: filePlan.contents,
      }))
      .sort((left, right) => left.path.localeCompare(right.path));

    expect(snapshotPayload).toMatchSnapshot();
  });
});
