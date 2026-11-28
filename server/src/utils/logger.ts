import { isProd } from "../config/env.js";

const PREFIX = "›";

export const logger = {
  info(message: string, ...args: unknown[]) {
    console.log(`${PREFIX} ${message}`, ...args);
  },
  warn(message: string, ...args: unknown[]) {
    console.warn(`⚠ ${message}`, ...args);
  },
  error(message: string, ...args: unknown[]) {
    console.error(`✖ ${message}`, ...args);
  },
  debug(message: string, ...args: unknown[]) {
    if (!isProd) console.debug(`· ${message}`, ...args);
  },
};
