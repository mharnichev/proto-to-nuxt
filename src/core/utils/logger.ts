export interface Logger {
  step(message: string): void;
  info(message: string): void;
  warn(message: string): void;
  success(message: string): void;
}

export function createLogger(): Logger {
  return {
    step(message) {
      console.log(`✔ ${message}`);
    },
    info(message) {
      console.log(`  ${message}`);
    },
    warn(message) {
      console.warn(`  Warning: ${message}`);
    },
    success(message) {
      console.log(`✔ ${message}`);
    },
  };
}
