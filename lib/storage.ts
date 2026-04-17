import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { homedir } from "node:os";

export async function ensureSaveDirectory(rawPath?: string) {
  const isVercel = Boolean(process.env.VERCEL);
  const requested = rawPath?.trim();

  // Vercel Functions run in a Linux ephemeral filesystem, so macOS absolute
  // paths like /Users/... are invalid there. Fall back to /tmp for cloud runs.
  const base = isVercel
    ? join("/tmp", "fashion-ai-workbench")
    : requested || join(process.cwd(), "public", "generated");

  const expanded = base.startsWith("~") ? base.replace("~", homedir()) : base;
  const target = resolve(expanded);
  await mkdir(target, { recursive: true });
  return target;
}

export async function saveBase64Asset(
  directory: string,
  filename: string,
  base64Data: string
) {
  const target = join(directory, filename);
  await writeFile(target, Buffer.from(base64Data, "base64"));
  return target;
}

export async function saveTextAsset(directory: string, filename: string, content: string) {
  const target = join(directory, filename);
  await writeFile(target, content, "utf8");
  return target;
}
