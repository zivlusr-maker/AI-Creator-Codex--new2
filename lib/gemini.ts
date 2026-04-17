import { GoogleGenAI, Modality, type Part } from "@google/genai";
import { z } from "zod";

const dataUrlSchema = z.object({
  name: z.string(),
  mimeType: z.string(),
  dataUrl: z.string()
});

export type UploadAsset = z.infer<typeof dataUrlSchema>;

export function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("Missing GEMINI_API_KEY. Put your Gemini API key in .env.local.");
  }
  return new GoogleGenAI({ apiKey });
}

export function dataUrlToPart(asset: UploadAsset): Part {
  const [, data] = asset.dataUrl.split(",");
  return {
    inlineData: {
      mimeType: asset.mimeType,
      data
    }
  };
}

export async function generateImage({
  model,
  prompt,
  assets,
  count
}: {
  model: string;
  prompt: string;
  assets: UploadAsset[];
  count: number;
}) {
  const ai = getGeminiClient();
  const contents: Part[] = [
    { text: prompt },
    ...assets.map(dataUrlToPart)
  ];

  const result = await ai.models.generateContent({
    model,
    contents,
    config: {
      responseModalities: [Modality.TEXT, Modality.IMAGE],
      candidateCount: count
    }
  });

  const imageParts =
    result.candidates?.flatMap((candidate) =>
      candidate.content?.parts?.filter((part) => part.inlineData?.data) ?? []
    ) ?? [];

  const textParts =
    result.candidates?.flatMap((candidate) =>
      candidate.content?.parts?.filter((part) => part.text) ?? []
    ) ?? [];

  return {
    images: imageParts.map((part) => ({
      mimeType: part.inlineData!.mimeType || "image/png",
      data: part.inlineData!.data!
    })),
    text: textParts.map((part) => part.text).join("\n")
  };
}

export async function generateText({
  model,
  prompt,
  assets
}: {
  model: string;
  prompt: string;
  assets: UploadAsset[];
}) {
  const ai = getGeminiClient();
  const result = await ai.models.generateContent({
    model,
    contents: [{ text: prompt }, ...assets.map(dataUrlToPart)]
  });
  return result.text ?? "";
}

export async function chatWithGemini({
  model,
  messages
}: {
  model: string;
  messages: { role: "user" | "assistant"; text: string }[];
}) {
  const ai = getGeminiClient();
  const contents = messages.map((message) => ({
    role: message.role === "assistant" ? "model" : "user",
    parts: [{ text: message.text }]
  }));

  const result = await ai.models.generateContent({
    model,
    contents
  });

  return result.text ?? "";
}
