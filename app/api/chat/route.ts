import { NextResponse } from "next/server";
import { z } from "zod";
import { chatWithGemini } from "@/lib/gemini";

const schema = z.object({
  model: z.string(),
  messages: z.array(
    z.object({
      role: z.enum(["user", "assistant"]),
      text: z.string()
    })
  )
});

export async function POST(request: Request) {
  try {
    const body = schema.parse(await request.json());
    const reply = await chatWithGemini(body);
    return NextResponse.json({ ok: true, reply });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}
