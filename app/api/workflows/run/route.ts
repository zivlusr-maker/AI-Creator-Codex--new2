import { NextResponse } from "next/server";
import { z } from "zod";
import { ensureSaveDirectory, saveBase64Asset, saveTextAsset } from "@/lib/storage";
import { generateImage, generateText } from "@/lib/gemini";

const schema = z.object({
  workflowId: z.string(),
  model: z.string(),
  prompt: z.string().min(1),
  negativePrompt: z.string().optional().default(""),
  aspectRatio: z.string().optional().default("9:16"),
  count: z.number().min(1).max(4).default(1),
  saveDirectory: z.string().optional(),
  assets: z
    .array(
      z.object({
        name: z.string(),
        mimeType: z.string(),
        dataUrl: z.string()
      })
    )
    .default([])
});

function timestampPrefix() {
  return new Date().toISOString().replace(/[:.]/g, "-");
}

export async function POST(request: Request) {
  try {
    const body = schema.parse(await request.json());
    const saveDir = await ensureSaveDirectory(body.saveDirectory);
    const mergedPrompt = [
      `Workflow: ${body.workflowId}`,
      `Aspect ratio: ${body.aspectRatio}`,
      body.prompt.trim(),
      body.negativePrompt.trim() ? `Negative prompt: ${body.negativePrompt.trim()}` : ""
    ]
      .filter(Boolean)
      .join("\n\n");

    if (body.workflowId === "image-generation" || body.workflowId === "image-watermark-removal") {
      const result = await generateImage({
        model: body.model,
        prompt: mergedPrompt,
        assets: body.assets,
        count: body.count
      });

      const saved = await Promise.all(
        result.images.map(async (image, index) => {
          const extension = image.mimeType.includes("jpeg") ? "jpg" : "png";
          const filename = `${timestampPrefix()}-${body.workflowId}-${index + 1}.${extension}`;
          const filePath = await saveBase64Asset(saveDir, filename, image.data);
          return {
            type: "image",
            mimeType: image.mimeType,
            dataUrl: `data:${image.mimeType};base64,${image.data}`,
            filePath
          };
        })
      );

      return NextResponse.json({
        ok: true,
        outputType: "image",
        assets: saved,
        message: result.text || "Image generation completed."
      });
    }

    const promptForText = `${mergedPrompt}

Return practical output for a fashion apparel workflow tool. When appropriate, use sections:
1. Goal
2. Prompt
3. Negative Prompt
4. Camera / Scene / Lighting
5. Batch Suggestions
6. Save Notes`;

    const text = await generateText({
      model: body.model,
      prompt: promptForText,
      assets: body.assets
    });

    const filename = `${timestampPrefix()}-${body.workflowId}.md`;
    const filePath = await saveTextAsset(saveDir, filename, text);

    return NextResponse.json({
      ok: true,
      outputType: body.workflowId === "video-generation" ? "video" : "text",
      assets: [],
      text,
      filePath,
      message:
        body.workflowId === "video-generation"
          ? "Video workflow draft generated. Connect Veo endpoint next for direct render."
          : "Workflow completed."
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}
