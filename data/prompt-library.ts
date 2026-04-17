import rawLibrary from "./prompt-library.generated.json";

export type PromptTemplate = {
  id: string;
  label: string;
  gender: "female" | "male" | "unisex";
  workflowIds: string[];
  prompt: string;
  negativePrompt: string;
  notes: string;
  source: string;
  tags: string[];
};

export const promptLibrary = rawLibrary as PromptTemplate[];
