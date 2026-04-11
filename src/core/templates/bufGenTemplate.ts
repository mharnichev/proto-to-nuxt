import path from "node:path";

export function renderBufGenTemplate(protoOutDir: string): string {
  return `version: v2
plugins:
  - local: protoc-gen-es
    out: ${path.posix.normalize(protoOutDir)}
    opt:
      - target=ts
      - import_extension=.js
`;
}
