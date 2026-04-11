export function lowerFirst(value: string): string {
  if (value.length === 0) {
    return value;
  }

  return `${value[0]!.toLowerCase()}${value.slice(1)}`;
}

export function toPascalCase(value: string): string {
  return value
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((segment) => `${segment[0]!.toUpperCase()}${segment.slice(1)}`)
    .join("");
}

export function toCamelCase(value: string): string {
  return lowerFirst(toPascalCase(value));
}

export function indent(value: string, spaces: number): string {
  const prefix = " ".repeat(spaces);
  return value
    .split("\n")
    .map((line) => (line.length > 0 ? `${prefix}${line}` : line))
    .join("\n");
}

