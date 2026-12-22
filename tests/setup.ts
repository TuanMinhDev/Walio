import { execFileSync } from "node:child_process";
import "./env";

export default function setup() {
  const run = (...args: string[]) => execFileSync("npx", args, { stdio: "pipe", env: process.env });
  run("tsx", "scripts/create-db.ts");
  run("prisma", "migrate", "deploy");
}
