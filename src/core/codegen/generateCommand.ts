import path from "node:path";

import type { NormalizedGenerateOptions, ProtoService } from "../../types/index.js";
import { buildGenerationPlan } from "./buildGenerationPlan.js";
import { discoverProtoFiles } from "./discoverProtoFiles.js";
import { runBufGenerate } from "./runBufGenerate.js";
import { parseProtoFiles } from "../parser/protoParser.js";
import { createLogger } from "../utils/logger.js";
import { ProtoToNuxtError } from "../utils/errors.js";
import { cleanTargets, assertWritableTargets, writeFilePlan } from "../writers/writePlan.js";

function filterServices(
  services: ProtoService[],
  requestedServices: string[],
): ProtoService[] {
  if (requestedServices.length === 0) {
    return services;
  }

  const requestedSet = new Set(requestedServices);
  const filteredServices = services.filter((service) => requestedSet.has(service.name));

  if (filteredServices.length === 0) {
    throw new ProtoToNuxtError(
      `No services matched the --services filter: ${requestedServices.join(", ")}`,
    );
  }

  return filteredServices;
}

function assertUniqueServiceNames(services: ProtoService[]): void {
  const seen = new Set<string>();
  for (const service of services) {
    if (seen.has(service.name)) {
      throw new ProtoToNuxtError(
        `Duplicate service name detected: ${service.name}. Rename the service or narrow the --services filter.`,
      );
    }

    seen.add(service.name);
  }
}

export async function runGenerateCommand(options: NormalizedGenerateOptions): Promise<void> {
  const logger = createLogger();

  logger.step("validate config");
  const discoveryResult = await discoverProtoFiles(options.protoPath, options.include);

  logger.step("generate proto artifacts");
  const parsedServices = await parseProtoFiles(discoveryResult.absoluteFilePaths, discoveryResult.protoRoot);
  const services = filterServices(parsedServices, options.services);
  assertUniqueServiceNames(services);

  if (services.length === 0) {
    throw new ProtoToNuxtError("No services were found in the selected .proto files.");
  }

  const generationPlan = buildGenerationPlan(services, options);
  const preflightFiles = [
    ...generationPlan.filePlans,
    ...generationPlan.expectedProtoArtifactPaths.map((artifactPath) => ({
      path: artifactPath,
      contents: "",
    })),
  ];

  await assertWritableTargets(preflightFiles, options.force);
  if (options.force && !options.dryRun) {
    await cleanTargets(preflightFiles);
  }

  await writeFilePlan(
    generationPlan.filePlans.filter((filePlan) => path.basename(filePlan.path) === "buf.gen.yaml"),
    options.dryRun,
  );
  await runBufGenerate({
    protoRoot: discoveryResult.protoRoot,
    absoluteFilePaths: discoveryResult.absoluteFilePaths,
    bufGenConfigPath: generationPlan.bufGenConfigPath,
    dryRun: options.dryRun,
  });

  logger.step("discover services");
  logger.info(`Found ${services.length} service(s): ${services.map((service) => service.name).join(", ")}`);

  logger.step("generate Nuxt wrappers");
  await writeFilePlan(
    generationPlan.filePlans.filter((filePlan) => path.basename(filePlan.path) !== "buf.gen.yaml"),
    options.dryRun,
  );

  logger.step("done");
}

