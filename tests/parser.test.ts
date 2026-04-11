import path from "node:path";

import { describe, expect, it } from "vitest";

import { parseProtoFile } from "../src/core/parser/protoParser.js";

describe("parseProtoFile", () => {
  it("extracts services and RPC metadata from a proto file", async () => {
    const absolutePath = path.resolve("fixtures/greeter.proto");
    const services = await parseProtoFile(absolutePath, path.dirname(absolutePath));

    expect(services).toEqual([
      {
        name: "GreeterService",
        packageName: "demo.greeter.v1",
        filePath: absolutePath,
        relativeProtoPath: "greeter.proto",
        generatedModulePath: "greeter_pb.ts",
        methods: [
          {
            name: "SayHello",
            requestType: "SayHelloRequest",
            responseType: "SayHelloResponse",
            clientStreaming: false,
            serverStreaming: false,
            kind: "unary",
          },
        ],
      },
    ]);
  });
});

