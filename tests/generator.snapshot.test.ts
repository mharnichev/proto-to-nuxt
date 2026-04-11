import path from "node:path";

import { describe, expect, it } from "vitest";

import { buildGenerationPlan } from "../src/core/codegen/buildGenerationPlan.js";
import { buildServiceModels } from "../src/core/codegen/buildServiceModels.js";
import { parseProtoFile } from "../src/core/parser/protoParser.js";
import { formatFilePlans } from "../src/core/utils/formatting.js";

describe("buildGenerationPlan", () => {
  it("creates deterministic Nuxt wrapper output", async () => {
    const protoFile = path.resolve("fixtures/greeter.proto");
    const services = await parseProtoFile(protoFile, path.dirname(protoFile));
    const plan = buildGenerationPlan(buildServiceModels(services), {
      cwd: process.cwd(),
      protoPath: protoFile,
      outDir: path.resolve(".tmp/output"),
      baseUrl: "http://localhost:8080",
      include: "**/*.proto",
      services: [],
      force: false,
      dryRun: true,
    });

    const formattedPlans = await formatFilePlans(plan.filePlans);
    const snapshotPayload = formattedPlans
      .map((filePlan) => ({
        path: path.relative(path.resolve(".tmp/output"), filePlan.path),
        contents: filePlan.contents,
      }))
      .sort((left, right) => left.path.localeCompare(right.path));

    expect(snapshotPayload).toMatchSnapshot();
  });
});
