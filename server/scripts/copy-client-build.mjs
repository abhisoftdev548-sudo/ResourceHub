import { cp, mkdir, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(scriptDir, "../..");
const clientBuild = path.join(projectRoot, "client", "dist");
const serverPublic = path.join(projectRoot, "server", "public");

await rm(serverPublic, { recursive: true, force: true });
await mkdir(serverPublic, { recursive: true });
await cp(clientBuild, serverPublic, { recursive: true });
