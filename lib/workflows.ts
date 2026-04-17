export type WorkflowKind =
  | "image-generation"
  | "video-generation"
  | "reverse-prompt"
  | "video-upscale"
  | "video-template-replace"
  | "digital-human"
  | "chat"
  | "image-watermark-removal"
  | "video-watermark-removal"
  | "batch-generation"
  | "infinite-canvas"
  | "detail-page";

export type WorkflowDefinition = {
  id: WorkflowKind;
  title: string;
  summary: string;
  defaultModel: string;
  recommendedModels: string[];
  status: "ready" | "beta";
  outputType: "image" | "video" | "text" | "mixed";
  icon: string;
  group: "功能列表" | "扩展功能" | "工作流应用";
};

export const workflowDefinitions: WorkflowDefinition[] = [
  {
    id: "image-generation",
    title: "图片生成",
    summary: "参考服装图 + 模板提示词 + 比例/次数，生成模特图、电商图、带货图。",
    defaultModel: "models/gemini-2.5-flash-image",
    recommendedModels: ["models/gemini-2.5-flash-image", "models/gemini-3.1-flash-image-preview", "models/imagen-4.0-fast-generate-001"],
    status: "ready",
    outputType: "image",
    icon: "🖼",
    group: "功能列表"
  },
  {
    id: "video-generation",
    title: "视频生成",
    summary: "服装图或图生视频工作流，适合短视频试衣、走秀、橱窗带货。",
    defaultModel: "models/veo-3.0-fast-generate-001",
    recommendedModels: ["models/veo-3.0-fast-generate-001", "models/veo-3.1-fast-generate-preview", "models/veo-3.1-generate-preview"],
    status: "beta",
    outputType: "video",
    icon: "🎬",
    group: "功能列表"
  },
  {
    id: "reverse-prompt",
    title: "反推提示词",
    summary: "上传参考图，拆出场景、构图、镜头、灯光、服装约束、负面词。",
    defaultModel: "models/gemini-2.5-pro",
    recommendedModels: ["models/gemini-2.5-pro", "models/gemini-3.1-pro-preview"],
    status: "ready",
    outputType: "text",
    icon: "🔍",
    group: "扩展功能"
  },
  {
    id: "video-upscale",
    title: "视频高清放大",
    summary: "统一收口到视频增强任务接口，后续可替换为独立超分服务。",
    defaultModel: "models/gemini-2.5-flash",
    recommendedModels: ["models/gemini-2.5-flash", "models/gemini-2.5-pro"],
    status: "beta",
    outputType: "mixed",
    icon: "📼",
    group: "扩展功能"
  },
  {
    id: "video-template-replace",
    title: "人物动作模板 / 人物替换",
    summary: "先选动作模板，再替换人物、服装或局部镜头脚本。",
    defaultModel: "models/veo-3.0-generate-001",
    recommendedModels: ["models/veo-3.0-generate-001", "models/veo-3.1-generate-preview"],
    status: "beta",
    outputType: "video",
    icon: "✨",
    group: "工作流应用"
  },
  {
    id: "digital-human",
    title: "数字人",
    summary: "虚拟主播、带货讲解、口播脚本、人物设定和镜头提示一体化。",
    defaultModel: "models/gemini-2.5-pro",
    recommendedModels: ["models/gemini-2.5-pro", "models/gemini-3.1-pro-preview", "models/gemini-3.1-flash-tts-preview"],
    status: "beta",
    outputType: "mixed",
    icon: "🧑",
    group: "工作流应用"
  },
  {
    id: "chat",
    title: "对话功能",
    summary: "和你的服装工作台直接对话，产出 prompt、脚本、镜头方案、详情页文案。",
    defaultModel: "models/gemini-2.5-flash",
    recommendedModels: ["models/gemini-2.5-flash", "models/gemini-2.5-pro", "models/gemini-3.1-pro-preview-customtools"],
    status: "ready",
    outputType: "text",
    icon: "💬",
    group: "功能列表"
  },
  {
    id: "image-watermark-removal",
    title: "图片去水印",
    summary: "用重绘思路清理局部遮挡，适合你有版权的商品图或旧素材修复。",
    defaultModel: "models/gemini-2.5-flash-image",
    recommendedModels: ["models/gemini-2.5-flash-image", "models/gemini-3-pro-image-preview"],
    status: "beta",
    outputType: "image",
    icon: "🧽",
    group: "扩展功能"
  },
  {
    id: "video-watermark-removal",
    title: "视频去水印",
    summary: "进入统一视频修复接口，方便未来接入更强的视频补帧/修复服务。",
    defaultModel: "models/gemini-2.5-flash",
    recommendedModels: ["models/gemini-2.5-flash", "models/veo-3.1-fast-generate-preview"],
    status: "beta",
    outputType: "mixed",
    icon: "🎞",
    group: "扩展功能"
  },
  {
    id: "batch-generation",
    title: "批量生成",
    summary: "对多个提示词模板、多个比例、多个服装图做成批任务。",
    defaultModel: "models/gemini-2.5-flash-image",
    recommendedModels: ["models/gemini-2.5-flash-image", "models/gemini-2.5-flash", "models/gemini-2.5-pro"],
    status: "ready",
    outputType: "mixed",
    icon: "📦",
    group: "功能列表"
  },
  {
    id: "infinite-canvas",
    title: "无限画布（服装模特工作流）",
    summary: "把选款、场景、文案、镜头草图和输出串成画布式工作流。",
    defaultModel: "models/gemini-2.5-pro",
    recommendedModels: ["models/gemini-2.5-pro", "models/gemini-3.1-pro-preview"],
    status: "beta",
    outputType: "mixed",
    icon: "🧩",
    group: "功能列表"
  },
  {
    id: "detail-page",
    title: "电商详情页生成",
    summary: "把卖点、模特图、版型说明和模块化区块拼成详情页草稿。",
    defaultModel: "models/gemini-2.5-pro",
    recommendedModels: ["models/gemini-2.5-pro", "models/gemini-2.5-flash"],
    status: "ready",
    outputType: "mixed",
    icon: "🪄",
    group: "功能列表"
  }
];

export const aspectRatios = ["1:1", "3:4", "4:5", "9:16", "16:9"];

export const featureMap = Object.fromEntries(
  workflowDefinitions.map((item) => [item.id, item])
) as Record<WorkflowKind, WorkflowDefinition>;
