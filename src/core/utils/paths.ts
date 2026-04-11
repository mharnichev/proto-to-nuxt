import path from "node:path";

export function toPosixPath(value: string): string {
  return value.split(path.sep).join(path.posix.sep);
}

export function replaceProtoExtension(relativeProtoPath: string): string {
  return relativeProtoPath.replace(/\.proto$/u, "_pb.ts");
}

export function toImportPath(fromFile: string, toFile: string): string {
  const relativePath = path.relative(path.dirname(fromFile), toFile);
  const posixRelativePath = toPosixPath(relativePath);
  const withPrefix = posixRelativePath.startsWith(".")
    ? posixRelativePath
    : `./${posixRelativePath}`;
  return withPrefix.replace(/\.ts$/u, ".js");
}
