import { cpSync, existsSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { resolve, dirname } from "node:path";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const source = resolve(root, "out");
if (!existsSync(resolve(source, "index.html"))) throw new Error("A exportação estática não foi gerada.");
rmSync(resolve(root, "site"), { recursive: true, force: true });
cpSync(source, resolve(root, "site"), { recursive: true });
console.log("Site pronto em site/");
