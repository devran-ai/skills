import { readFileSync } from "node:fs";

// The tax rate comes from .env.test, which is gitignored and listed in .worktreeinclude.
export function taxRate(root = process.cwd()) {
  const text = readFileSync(`${root}/.env.test`, "utf8");
  const match = text.match(/^TAX_RATE=([0-9.]+)$/m);
  if (!match) throw new Error("TAX_RATE missing from .env.test");
  return Number(match[1]);
}
