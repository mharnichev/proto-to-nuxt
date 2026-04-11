import path from "node:path";

import { describe, expect, it } from "vitest";

import { discoverProtoFiles } from "../src/core/codegen/discoverProtoFiles.js";
import { ProtoParserError } from "../src/core/parser/errors.js";
import { extractRpcMethods } from "../src/core/parser/extractRpcMethods.js";
import { extractServices } from "../src/core/parser/extractServices.js";
import {
  parseProtoFile,
  parseProtoFiles,
} from "../src/core/parser/protoParser.js";
import { stripProtoComments } from "../src/core/parser/stripComments.js";

describe("proto parser", () => {
  it("extracts multiple services from a single proto file", async () => {
    const protoFile = path.resolve("fixtures/multi-service.proto");
    const services = await parseProtoFile(protoFile, path.dirname(protoFile));

    expect(services.map((service) => service.name)).toEqual([
      "UserService",
      "TeamService",
    ]);
    expect(services[0]?.methods.map((method) => method.name)).toEqual([
      "GetUser",
    ]);
    expect(services[1]?.methods.map((method) => method.name)).toEqual([
      "GetTeam",
    ]);
  });

  it("supports comments and edge formatting between RPC methods", async () => {
    const protoFile = path.resolve("fixtures/edge-format.proto");
    const services = await parseProtoFile(protoFile, path.dirname(protoFile));

    expect(services).toHaveLength(1);
    expect(services[0]?.packageName).toBe("demo.edge.v1");
    expect(
      services[0]?.methods.map((method) => ({
        name: method.name,
        kind: method.kind,
      })),
    ).toEqual([
      {
        name: "First",
        kind: "unary",
      },
      {
        name: "StreamSecond",
        kind: "bidi_streaming",
      },
    ]);
  });

  it("supports unary and streaming RPC methods deterministically", async () => {
    const protoFile = path.resolve("fixtures/streaming.proto");
    const services = await parseProtoFile(protoFile, path.dirname(protoFile));

    expect(services[0]?.methods.map((method) => method.kind)).toEqual([
      "server_streaming",
      "client_streaming",
      "bidi_streaming",
    ]);
  });

  it("exposes low-level extraction helpers for service and rpc parsing", () => {
    const source = stripProtoComments(`
      package demo.example.v1;

      service ExampleService {
        rpc Ping(PingRequest) returns (PingResponse);
      }
    `);

    const services = extractServices(source);
    const methods = extractRpcMethods(services[0]!.body);

    expect(services.map((service) => service.name)).toEqual(["ExampleService"]);
    expect(methods.map((method) => method.name)).toEqual(["Ping"]);
  });

  it("returns an empty list for proto files with no services", async () => {
    const protoFile = path.resolve("fixtures/no-services.proto");
    const services = await parseProtoFile(protoFile, path.dirname(protoFile));

    expect(services).toEqual([]);
  });

  it("parses multiple proto files under one proto root deterministically", async () => {
    const discovery = await discoverProtoFiles(
      path.resolve("fixtures/proto-root"),
      "**/*.proto",
    );

    const services = await parseProtoFiles(
      discovery.absoluteFilePaths,
      discovery.protoRoot,
    );

    expect(services.map((service) => service.relativeProtoPath)).toEqual([
      "team.proto",
      "user.proto",
    ]);
    expect(services.map((service) => service.name)).toEqual([
      "TeamService",
      "UserService",
    ]);
  });

  it("throws a parser error for malformed service blocks", async () => {
    const protoFile = path.resolve("fixtures/malformed-service.proto");

    await expect(
      parseProtoFile(protoFile, path.dirname(protoFile)),
    ).rejects.toBeInstanceOf(ProtoParserError);
  });
});
