import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const root = process.cwd();
const sources = [
  {
    path: "/Users/zivlu/Downloads/女装-图+提示词爆款库.docx",
    gender: "female",
    source: "女装爆款库"
  },
  {
    path: "/Users/zivlu/Desktop/男装-图+提示词 爆款库.docx",
    gender: "male",
    source: "男装爆款库"
  }
];

function normalizeLine(line) {
  return line
    .replace(/\r/g, "")
    .replace(/^\s*>\s?/, "")
    .replace(/^#{1,6}\s*/, "")
    .replace(/^\*\*|\*\*$/g, "")
    .replace(/^```[a-z]*$/i, "")
    .trim();
}

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[\s/]+/g, "-")
    .replace(/[^\p{Letter}\p{Number}-]+/gu, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function inferWorkflowIds(title, prompt, negativePrompt) {
  const bag = new Set(["image-generation", "batch-generation"]);
  const content = `${title}\n${prompt}\n${negativePrompt}`;

  if (/视频|动作|运镜|镜头|clip|scene sequence/i.test(content)) {
    bag.add("video-generation");
  }
  if (/反推|analyze|拆解|composition|lighting/i.test(content)) {
    bag.add("reverse-prompt");
  }
  if (/白底|detail|详情|e-commerce|product photography/i.test(content)) {
    bag.add("detail-page");
  }
  if (/橱窗|模特|digital|口播|讲解/i.test(content)) {
    bag.add("digital-human");
  }
  if (/画布|workflow|storyboard/i.test(content)) {
    bag.add("infinite-canvas");
  }

  return Array.from(bag);
}

function inferTags(title, prompt) {
  const content = `${title}\n${prompt}`;
  const tags = [];
  const rules = [
    ["mask", /戴口罩|mask/i],
    ["face_required", /露脸|人脸|face/i],
    ["mirror", /对镜|mirror/i],
    ["street", /街|city|road|urban/i],
    ["indoor", /室内|客厅|卧室|fitting room|boutique|indoor/i],
    ["travel", /旅拍|雪山|故宫|澳门|香港|机场|西藏/i],
    ["window", /橱窗|window/i],
    ["studio", /工作室|studio/i]
  ];

  for (const [tag, pattern] of rules) {
    if (pattern.test(content)) tags.push(tag);
  }

  return tags;
}

function isLikelyHeading(line, nextLine) {
  if (!line) return false;
  if (line.length > 42) return false;
  if (/Prompt|Negative|Positive|反向描述词|负向提示词|通用负面提示词|markdown|text|Copy This/i.test(line)) {
    return false;
  }
  if (/^[📋🚫]/.test(line)) return false;
  if (/^(The |A |Generate |Professional |Subject:|Environment:|Lighting:|\(|\[)/.test(line)) {
    return false;
  }
  if (/^(【需要|【⛔|###|```|--ar|--no)/.test(line)) {
    return false;
  }
  if (!/[\u4e00-\u9fff]/.test(line)) return false;
  if (/[。？！：:]$/.test(line)) return false;
  if (/【.+】/.test(line)) return true;
  if (!nextLine || nextLine.length < 4) return false;
  return true;
}

function splitPromptAndNegative(lines) {
  let splitIndex = -1;
  for (let index = 0; index < lines.length; index += 1) {
    if (/negative prompt|负向提示词|反向描述词|通用负面提示词|negative:/i.test(lines[index])) {
      splitIndex = index;
      break;
    }
  }

  if (splitIndex === -1) {
    return {
      prompt: lines.join("\n").trim(),
      negativePrompt: ""
    };
  }

  const promptLines = lines.slice(0, splitIndex);
  const negativeLines = lines.slice(splitIndex);
  return {
    prompt: promptLines.join("\n").trim(),
    negativePrompt: negativeLines.join("\n").trim()
  };
}

function parseDocument(source) {
  const txt = execFileSync("textutil", ["-convert", "txt", "-stdout", source.path], {
    encoding: "utf8",
    maxBuffer: 1024 * 1024 * 20
  });

  const lines = txt.split("\n").map(normalizeLine);
  const entries = [];
  let current = null;

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const nextLine = lines.slice(index + 1).find(Boolean) || "";

    if (isLikelyHeading(line, nextLine)) {
      if (current?.body.length) {
        entries.push(current);
      }
      current = {
        title: line,
        body: []
      };
      continue;
    }

    if (!current) continue;
    if (!line) continue;
    current.body.push(line);
  }

  if (current?.body.length) {
    entries.push(current);
  }

  return entries
    .map((entry, index) => {
      const { prompt, negativePrompt } = splitPromptAndNegative(entry.body);
      const label = entry.title.replace(/\*+/g, "").trim();
      return {
        id: `${source.gender}-${String(index + 1).padStart(3, "0")}-${slugify(label).slice(0, 36)}`,
        label,
        gender: source.gender,
        workflowIds: inferWorkflowIds(label, prompt, negativePrompt),
        prompt,
        negativePrompt,
        notes: `${source.source} · 自动解析导入`,
        source: source.source,
        tags: inferTags(label, prompt)
      };
    })
    .filter((entry) => entry.prompt.length > 30);
}

const outputPath = join(root, "data", "prompt-library.generated.json");
mkdirSync(dirname(outputPath), { recursive: true });

const library = sources.flatMap(parseDocument);
writeFileSync(outputPath, `${JSON.stringify(library, null, 2)}\n`, "utf8");

console.log(`Generated ${library.length} prompt templates to ${outputPath}`);
