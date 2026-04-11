import type {
  FilePlan,
  NormalizedGenerateOptions,
  ProtoService,
  ServiceModel,
} from "../../types/index.js";
import { buildGenerationPlan } from "./buildGenerationPlan.js";
import { buildServiceModels } from "./buildServiceModels.js";
import { discoverProtoFiles } from "./discoverProtoFiles.js";
import { runBufGenerate } from "./runBufGenerate.js";
import { parseProtoFiles } from "../parser/protoParser.js";
import { formatFilePlans } from "../utils/formatting.js";
import { createLogger } from "../utils/logger.js";
import { ProtoToNuxtError } from "../utils/errors.js";
import {
  assertWriteManifest,
  createWriteManifest,
  writeFilePlan,
} from "../writers/writePlan.js";

function filterServices(
  services: ProtoService[],
  requestedServices: string[],
): ProtoService[] {
  if (requestedServices.length === 0) {
    return services;
  }

  const requestedSet = new Set(requestedServices);
  const filteredServices = services.filter((service) =>
    requestedSet.has(service.name),
  );

  if (filteredServices.length === 0) {
    throw new ProtoToNuxtError(
      `No services matched the --services filter: ${requestedServices.join(", ")}`,
    );
  }

  return filteredServices;
}

function assertUniqueServiceNames(services: ServiceModel[]): void {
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

function mergeFilePlans(...groups: FilePlan[][]): FilePlan[] {
  return groups
    .flat()
    .sort((left, right) => left.path.localeCompare(right.path));
}

export async function runGenerateCommand(
  options: NormalizedGenerateOptions,
): Promise<void> {
  const logger = createLogger();

  logger.step("resolving proto");
  const discoveryResult = await discoverProtoFiles(
    options.protoPath,
    options.include,
  );

  logger.step("parsing services");
  const parsedServices = await parseProtoFiles(
    discoveryResult.absoluteFilePaths,
    discoveryResult.protoRoot,
  );
  const filteredServices = filterServices(parsedServices, options.services);
  const serviceModels = buildServiceModels(filteredServices);
  assertUniqueServiceNames(serviceModels);

  if (serviceModels.length === 0) {
    throw new ProtoToNuxtError(
      "No services were found in the selected .proto files.",
    );
  }

  logger.info(
    `Found ${serviceModels.length} service(s): ${serviceModels.map((service) => service.name).join(", ")}`,
  );

  logger.step("generating wrappers");
  const generationPlan = buildGenerationPlan(serviceModels, options);
  const formattedWrapperPlans = await formatFilePlans(generationPlan.filePlans);

  logger.step("generating types");
  const protoArtifactPlans = await formatFilePlans(
    await runBufGenerate({
      protoRoot: discoveryResult.protoRoot,
      absoluteFilePaths: discoveryResult.absoluteFilePaths,
      outDir: options.outDir,
    }),
  );

  logger.step("writing files");
  const allFilePlans = mergeFilePlans(
    formattedWrapperPlans,
    protoArtifactPlans,
  );
  const manifest = await createWriteManifest(allFilePlans);
  assertWriteManifest(manifest, options.force);
  const summary = await writeFilePlan(allFilePlans, manifest, options.dryRun);

  logger.success(
    `done: created ${summary.created}, updated ${summary.overwritten}, unchanged ${summary.unchanged}`,
  );
}
