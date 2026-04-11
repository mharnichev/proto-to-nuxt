import type { NormalizedGenerateOptions } from "../../types/index.js";
import { preflightGeneration } from "../pipeline/preflightGeneration.js";
import { runGeneratePipeline } from "../pipeline/runGeneratePipeline.js";
import { summarizeResults } from "../pipeline/summarizeResults.js";
import { createLogger } from "../utils/logger.js";
import { writeFilePlan } from "../writers/writePlan.js";

export async function runGenerateCommand(
  options: NormalizedGenerateOptions,
): Promise<void> {
  const logger = createLogger();

  logger.step("resolving proto");
  logger.step("parsing services");
  logger.step("generating wrappers");
  logger.info(`Building generation plan for ${options.protoPath}`);
  logger.step("generating types");
  const pipelineContext = await runGeneratePipeline(options);
  logger.info(
    `Found ${pipelineContext.serviceModels.length} service(s): ${pipelineContext.serviceModels
      .map((service) => service.name)
      .join(", ")}`,
  );

  logger.step("writing files");
  const manifest = await preflightGeneration(
    pipelineContext.filePlans,
    options.force,
  );
  const summary = await writeFilePlan(
    pipelineContext.filePlans,
    manifest,
    options.dryRun,
  );

  logger.success(summarizeResults(summary));
}
