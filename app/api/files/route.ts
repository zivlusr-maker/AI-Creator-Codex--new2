import { NextResponse } from "next/server";
import { readdir } from "node:fs/promises";
import { ensureSaveDirectory } from "@/lib/storage";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const dir = await ensureSaveDirectory(searchParams.get("dir") ?? undefined);
  const files = await readdir(dir);
  return NextResponse.json({ ok: true, dir, files });
}
