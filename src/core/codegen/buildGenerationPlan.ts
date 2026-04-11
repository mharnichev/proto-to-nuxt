import path from "node:path";

import type {
  FilePlan,
  NormalizedGenerateOptions,
  ServiceModel,
} from "../../types/index.js";
import { renderBufGenTemplate } from "../templates/bufGenTemplate.js";
import { generateClientFactory } from "./generators/generateClientFactory.js";
import { generateComposable } from "./generators/generateComposable.js";
import { generateHelpers } from "./generators/generateHelpers.js";
import { generateIndex } from "./generators/generateIndex.js";
import { generatePluginHelper } from "./generators/generatePluginHelper.js";
import { generateReadme } from "./generators/generateReadme.js";
import { generateTransport } from "./generators/generateTransport.js";

export interface GenerationPlan {
  filePlans: FilePlan[];
  protoOutDir: string;
  nuxtOutDir: string;
  bufGenConfigPath: string;
}

export function buildGenerationPlan(
  services: ServiceModel[],
  options: NormalizedGenerateOptions,
): GenerationPlan {
  const protoOutDir = path.join(options.outDir, "generated", "proto");
  const nuxtOutDir = path.join(options.outDir, "generated", "nuxt");
  const bufGenConfigPath = path.join(options.outDir, "buf.gen.yaml");

  const filePlans: FilePlan[] = [
    {
      path: bufGenConfigPath,
      contents: renderBufGenTemplate("generated/proto"),
    },
    ...services.flatMap((service) => [
      {
        path: path.join(nuxtOutDir, service.factoryFileName),
        contents: generateClientFactory(service, nuxtOutDir, protoOutDir),
      },
      {
        path: path.join(nuxtOutDir, service.composableFileName),
        contents: generateComposable(service),
      },
    ]),
    {
      path: path.join(nuxtOutDir, "transport.ts"),
      contents: generateTransport(),
    },
    {
      path: path.join(nuxtOutDir, "helpers.ts"),
      contents: generateHelpers(),
    },
    {
      path: path.join(nuxtOutDir, "plugin.ts"),
      contents: generatePluginHelper(services),
    },
    {
      path: path.join(nuxtOutDir, "index.ts"),
      contents: generateIndex(services),
    },
    {
      path: path.join(options.outDir, "README.md"),
      contents: generateReadme(services, options.baseUrl),
    },
  ];

  return {
    filePlans,
    protoOutDir,
    nuxtOutDir,
    bufGenConfigPath,
  };
}
