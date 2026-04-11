export type RpcKind = "unary" | "server_streaming" | "client_streaming" | "bidi_streaming";

export interface GenerateCommandOptions {
  proto?: string;
  out?: string;
  baseUrl?: string;
  include?: string;
  services?: string;
  force?: boolean;
  dryRun?: boolean;
}

export interface ProtoToNuxtConfigFile {
  proto?: string;
  out?: string;
  baseUrl?: string;
  include?: string;
  services?: string[];
}

export interface NormalizedGenerateOptions {
  protoPath: string;
  outDir: string;
  baseUrl: string;
  include: string;
  services: string[];
  force: boolean;
  dryRun: boolean;
}

export interface ProtoMethod {
  name: string;
  requestType: string;
  responseType: string;
  clientStreaming: boolean;
  serverStreaming: boolean;
  kind: RpcKind;
}

export interface ProtoService {
  name: string;
  packageName: string | null;
  filePath: string;
  relativeProtoPath: string;
  generatedModulePath: string;
  methods: ProtoMethod[];
}

export interface FilePlan {
  path: string;
  contents: string;
}

