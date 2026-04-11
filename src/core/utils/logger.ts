export interface Logger {
  step(message: string): void;
  info(message: string): void;
  warn(message: string): void;
}

export function createLogger(): Logger {
  return {
    step(message) {
      console.log(`[proto-to-nuxt] ${message}`);
    },
    info(message) {
      console.log(`[proto-to-nuxt] ${message}`);
    },
    warn(message) {
      console.warn(`[proto-to-nuxt] ${message}`);
    },
  };
}

