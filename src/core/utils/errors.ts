export class ProtoToNuxtError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProtoToNuxtError";
  }
}

