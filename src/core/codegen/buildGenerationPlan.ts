import path from "node:path";

import type { FilePlan, NormalizedGenerateOptions, ProtoService } from "../../types/index.js";
import { renderBufGenTemplate } from "../templates/bufGenTemplate.js";
import { renderCreateClientTemplate } from "../templates/createClientTemplate.js";
import { renderIndexTemplate } from "../templates/indexTemplate.js";
import { renderOutputReadmeTemplate } from "../templates/outputReadmeTemplate.js";
import { renderPluginTemplate } from "../templates/pluginTemplate.js";
import { renderUseServiceTemplate } from "../templates/useServiceTemplate.js";
import { replaceProtoExtension } from "../utils/paths.js";

export interface GenerationPlan {
  filePlans: FilePlan[];
  expectedProtoArtifactPaths: string[];
  protoOutDir: string;
  nuxtOutDir: string;
  bufGenConfigPath: string;
}

export function buildGenerationPlan(
  services: ProtoService[],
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
        path: path.join(nuxtOutDir, `create${service.name}Client.ts`),
        contents: renderCreateClientTemplate(service, nuxtOutDir, protoOutDir),
      },
      {
        path: path.join(nuxtOutDir, `use${service.name}.ts`),
        contents: renderUseServiceTemplate(service),
      },
    ]),
    {
      path: path.join(nuxtOutDir, "plugin.ts"),
      contents: renderPluginTemplate(services),
    },
    {
      path: path.join(nuxtOutDir, "index.ts"),
      contents: renderIndexTemplate(services),
    },
    {
      path: path.join(options.outDir, "README.md"),
      contents: renderOutputReadmeTemplate(services, options.baseUrl),
    },
  ];

  const expectedProtoArtifactPaths = Array.from(
    new Set(
      services.map((service) =>
        path.join(protoOutDir, replaceProtoExtension(service.relativeProtoPath)),
      ),
    ),
  );

  return {
    filePlans,
    expectedProtoArtifactPaths,
    protoOutDir,
    nuxtOutDir,
    bufGenConfigPath,
  };
}
