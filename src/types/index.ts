export type RpcKind =
  | "unary"
  | "server_streaming"
  | "client_streaming"
  | "bidi_streaming";
export type PlannedWriteStatus = "created" | "overwritten" | "unchanged";
export type WriteStatus = PlannedWriteStatus | "skipped";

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
  cwd: string;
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

export interface RpcMethodModel {
  name: string;
  methodKind: RpcKind;
  requestType: string;
  responseType: string;
  clientPropertyName: string;
  asyncDataHelperName: string;
  typePrefix: string;
}

export interface ServiceModel {
  name: string;
  packageName: string | null;
  filePath: string;
  relativeProtoPath: string;
  generatedModulePath: string;
  factoryName: string;
  factoryFileName: string;
  composableName: string;
  composableFileName: string;
  clientTypeName: string;
  methods: RpcMethodModel[];
}

export interface WriteManifestEntry {
  path: string;
  plannedStatus: PlannedWriteStatus;
}

export interface WriteResult {
  path: string;
  status: WriteStatus;
  plannedStatus: PlannedWriteStatus;
}

export interface WriteResultSummary {
  created: number;
  overwritten: number;
  unchanged: number;
  skipped: number;
}

export interface GeneratePipelineContext {
  options: NormalizedGenerateOptions;
  protoRoot: string;
  absoluteFilePaths: string[];
  services: ProtoService[];
  serviceModels: ServiceModel[];
  filePlans: FilePlan[];
}
