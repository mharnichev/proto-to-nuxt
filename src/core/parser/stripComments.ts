export function stripProtoComments(source: string): string {
  let result = "";
  let index = 0;
  let inLineComment = false;
  let inBlockComment = false;
  let inString: '"' | "'" | null = null;

  while (index < source.length) {
    const current = source[index]!;
    const next = source[index + 1];

    if (inLineComment) {
      if (current === "\n") {
        inLineComment = false;
        result += current;
      }
      index += 1;
      continue;
    }

    if (inBlockComment) {
      if (current === "*" && next === "/") {
        inBlockComment = false;
        index += 2;
        continue;
      }

      if (current === "\n") {
        result += "\n";
      }

      index += 1;
      continue;
    }

    if (inString) {
      result += current;
      if (current === "\\" && next) {
        result += next;
        index += 2;
        continue;
      }

      if (current === inString) {
        inString = null;
      }

      index += 1;
      continue;
    }

    if (current === "/" && next === "/") {
      inLineComment = true;
      index += 2;
      continue;
    }

    if (current === "/" && next === "*") {
      inBlockComment = true;
      index += 2;
      continue;
    }

    if (current === '"' || current === "'") {
      inString = current;
      result += current;
      index += 1;
      continue;
    }

    result += current;
    index += 1;
  }

  return result;
}

