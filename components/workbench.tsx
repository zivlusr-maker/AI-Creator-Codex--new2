"use client";

import { useEffect, useMemo, useState } from "react";
import { promptLibrary } from "@/data/prompt-library";
import { workflowDefinitions, type WorkflowKind } from "@/lib/workflows";

type UploadAsset = {
  name: string;
  mimeType: string;
  dataUrl: string;
};

type GeneratedAsset = {
  type: "image" | "video";
  mimeType: string;
  dataUrl: string;
  filePath: string;
};

type ChatMessage = {
  role: "user" | "assistant";
  text: string;
};

type Job = {
  id: string;
  title: string;
  status: "pending" | "done" | "error";
  message: string;
};

const defaultSaveDirectory =
  "/Users/zivlu/Documents/Codex/2026-04-17-files-mentioned-by-the-user-docx/fashion-ai-workbench/public/generated";

const featureIcons: Record<WorkflowKind, string> = {
  "image-generation": "图",
  "video-generation": "视",
  "reverse-prompt": "反",
  "video-upscale": "清",
  "video-template-replace": "换",
  "digital-human": "人",
  chat: "聊",
  "image-watermark-removal": "净",
  "video-watermark-removal": "修",
  "batch-generation": "批",
  "infinite-canvas": "布",
  "detail-page": "页"
};

const primaryFeatureIds: WorkflowKind[] = [
  "image-generation",
  "video-generation",
  "reverse-prompt",
  "digital-human",
  "infinite-canvas",
  "detail-page"
];

function isImageAsset(mimeType: string) {
  return mimeType.startsWith("image/");
}

function isVideoAsset(mimeType: string) {
  return mimeType.startsWith("video/");
}

async function fileToDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error(`Failed to read ${file.name}`));
    reader.readAsDataURL(file);
  });
}

export function Workbench() {
  const [workflowId, setWorkflowId] = useState<WorkflowKind>("video-generation");
  const [templateId, setTemplateId] = useState<string | null>(promptLibrary[0]?.id ?? null);
  const [model, setModel] = useState("models/veo-3.0-fast-generate-001");
  const [count, setCount] = useState(1);
  const [aspectRatio, setAspectRatio] = useState("9:16");
  const [saveDirectory, setSaveDirectory] = useState(defaultSaveDirectory);
  const [prompt, setPrompt] = useState(promptLibrary[0]?.prompt ?? "");
  const [negativePrompt, setNegativePrompt] = useState(promptLibrary[0]?.negativePrompt ?? "");
  const [assets, setAssets] = useState<UploadAsset[]>([]);
  const [generatedAssets, setGeneratedAssets] = useState<GeneratedAsset[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [chat, setChat] = useState<ChatMessage[]>([
    {
      role: "assistant",
      text: "这里是服装内容工作台。你可以选模板、上传服装图、设定比例和数量，然后直接出图、拆 prompt、做详情页草稿。"
    }
  ]);
  const [chatInput, setChatInput] = useState("");
  const [resultText, setResultText] = useState("");
  const [loading, setLoading] = useState(false);
  const [genderFilter, setGenderFilter] = useState<"all" | "female" | "male">("all");
  const [searchQuery, setSearchQuery] = useState("");

  const workflow = useMemo(
    () => workflowDefinitions.find((item) => item.id === workflowId)!,
    [workflowId]
  );

  const primaryFeatures = useMemo(
    () => workflowDefinitions.filter((item) => primaryFeatureIds.includes(item.id)),
    []
  );

  const secondaryFeatures = useMemo(
    () => workflowDefinitions.filter((item) => !primaryFeatureIds.includes(item.id)),
    []
  );

  const filteredPrompts = useMemo(() => {
    return promptLibrary.filter((item) => {
      const matchesWorkflow =
        item.workflowIds.includes(workflowId) ||
        item.workflowIds.includes("image-generation") ||
        item.workflowIds.includes("batch-generation");
      const matchesGender = genderFilter === "all" || item.gender === genderFilter;
      const query = searchQuery.trim().toLowerCase();
      const haystack = `${item.label} ${item.notes} ${item.tags.join(" ")}`.toLowerCase();
      const matchesQuery = !query || haystack.includes(query);
      return matchesWorkflow && matchesGender && matchesQuery;
    });
  }, [genderFilter, searchQuery, workflowId]);

  const genderCounts = useMemo(
    () => ({
      all: promptLibrary.length,
      female: promptLibrary.filter((item) => item.gender === "female").length,
      male: promptLibrary.filter((item) => item.gender === "male").length
    }),
    []
  );

  const selectedTemplate = useMemo(
    () => filteredPrompts.find((item) => item.id === templateId) ?? filteredPrompts[0] ?? null,
    [filteredPrompts, templateId]
  );

  useEffect(() => {
    if (!selectedTemplate) return;
    if (selectedTemplate.id !== templateId) {
      setTemplateId(selectedTemplate.id);
      setPrompt(selectedTemplate.prompt);
      setNegativePrompt(selectedTemplate.negativePrompt);
    }
  }, [selectedTemplate, templateId]);

  function applyTemplate(templateIdToApply: string) {
    const template = promptLibrary.find((item) => item.id === templateIdToApply);
    if (!template) return;
    setTemplateId(template.id);
    setPrompt(template.prompt);
    setNegativePrompt(template.negativePrompt);
  }

  async function handleFiles(files: FileList | null) {
    if (!files?.length) return;
    const next = await Promise.all(
      Array.from(files).map(async (file) => ({
        name: file.name,
        mimeType: file.type || "application/octet-stream",
        dataUrl: await fileToDataUrl(file)
      }))
    );
    setAssets((current) => [...current, ...next]);
  }

  function removeUploadedAsset(indexToRemove: number) {
    setAssets((current) => current.filter((_, index) => index !== indexToRemove));
  }

  async function runWorkflow() {
    setLoading(true);
    setResultText("");
    const jobId = `job-${Date.now()}`;
    setJobs((current) => [
      {
        id: jobId,
        title: workflow.title,
        status: "pending",
        message: `正在执行 ${workflow.title}...`
      },
      ...current
    ]);

    try {
      const response = await fetch("/api/workflows/run", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          workflowId,
          model,
          prompt,
          negativePrompt,
          aspectRatio,
          count,
          saveDirectory,
          assets
        })
      });
      const payload = await response.json();
      if (!response.ok || !payload.ok) {
        throw new Error(payload.error || "Workflow failed");
      }

      if (payload.assets?.length) {
        setGeneratedAssets((current) => [...payload.assets, ...current]);
      }
      setResultText(payload.text || payload.message || "");

      setJobs((current) =>
        current.map((job) =>
          job.id === jobId ? { ...job, status: "done", message: payload.message || "已完成" } : job
        )
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      setJobs((current) =>
        current.map((job) => (job.id === jobId ? { ...job, status: "error", message } : job))
      );
      setResultText(message);
    } finally {
      setLoading(false);
    }
  }

  async function sendChat() {
    if (!chatInput.trim()) return;
    const nextMessages = [...chat, { role: "user" as const, text: chatInput.trim() }];
    setChat(nextMessages);
    setChatInput("");
    setLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: workflowId === "chat" ? model : "models/gemini-2.5-flash",
          messages: nextMessages
        })
      });
      const payload = await response.json();
      if (!response.ok || !payload.ok) {
        throw new Error(payload.error || "Chat failed");
      }
      setChat((current) => [...current, { role: "assistant", text: payload.reply }]);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      setChat((current) => [...current, { role: "assistant", text: `出错了：${message}` }]);
    } finally {
      setLoading(false);
    }
  }

  const templateToDisplay = selectedTemplate;

  return (
    <main className="app-shell">
      <aside className="left-rail panel">
        <div className="brand-lockup">
          <div className="brand-badge">M</div>
          <div>
            <strong>MoChat Fashion</strong>
            <span>服装内容中台</span>
          </div>
        </div>
        <nav className="rail-nav">
          <button className="rail-item active" type="button">
            <span>功</span>
            <small>功能</small>
          </button>
          <button className="rail-item" type="button">
            <span>模</span>
            <small>模板</small>
          </button>
          <button className="rail-item" type="button">
            <span>聊</span>
            <small>对话</small>
          </button>
          <button className="rail-item" type="button">
            <span>配</span>
            <small>配置</small>
          </button>
        </nav>
      </aside>

      <section className="workspace-panel">
        <header className="hero-banner panel">
          <div>
            <div className="eyebrow">Gemini + Prompt Library + Fashion Workflow</div>
            <h1>服装 AI 生成工作台</h1>
            <p>
              参考你给的界面风格，重构成适合同事直接使用的产品页。现在提示词库来自两份
              `docx`
              自动解析，可继续扩展到更多品牌模板。
            </p>
          </div>
          <div className="hero-stats">
            <div className="hero-stat">
              <strong>{workflowDefinitions.length}</strong>
              <span>功能模块</span>
            </div>
            <div className="hero-stat">
              <strong>{genderCounts.all}</strong>
              <span>模板总数</span>
            </div>
            <div className="hero-stat">
              <strong>{assets.length}</strong>
              <span>已上传素材</span>
            </div>
          </div>
        </header>

        <section className="section-block">
          <div className="section-heading">
            <h2>功能列表</h2>
            <span>当前选中：{workflow.title}</span>
          </div>
          <div className="feature-row">
            {primaryFeatures.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`feature-tile ${item.id === workflowId ? "active" : ""}`}
                onClick={() => {
                  setWorkflowId(item.id);
                  setModel(item.defaultModel);
                }}
              >
                <div className="feature-icon">{featureIcons[item.id]}</div>
                <strong>{item.title}</strong>
                <span>{item.summary}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="section-block">
          <div className="section-heading">
            <h2>扩展功能</h2>
            <span>后续可继续接入更强的视频和数字人链路</span>
          </div>
          <div className="extension-grid">
            {secondaryFeatures.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`extension-card ${item.id === workflowId ? "active" : ""}`}
                onClick={() => {
                  setWorkflowId(item.id);
                  setModel(item.defaultModel);
                }}
              >
                <div className="extension-icon">{featureIcons[item.id]}</div>
                <div>
                  <strong>{item.title}</strong>
                  <span>{item.summary}</span>
                </div>
              </button>
            ))}
          </div>
        </section>

        <section className="content-grid">
          <div className="content-column">
            <div className="panel content-card">
              <div className="section-heading">
                <h2>模板库</h2>
                <span>{filteredPrompts.length} 条可选</span>
              </div>

              <div className="filter-row">
                <button
                  type="button"
                  className={`filter-pill ${genderFilter === "all" ? "active" : ""}`}
                  onClick={() => setGenderFilter("all")}
                >
                  全部 {genderCounts.all}
                </button>
                <button
                  type="button"
                  className={`filter-pill ${genderFilter === "female" ? "active" : ""}`}
                  onClick={() => setGenderFilter("female")}
                >
                  女装 {genderCounts.female}
                </button>
                <button
                  type="button"
                  className={`filter-pill ${genderFilter === "male" ? "active" : ""}`}
                  onClick={() => setGenderFilter("male")}
                >
                  男装 {genderCounts.male}
                </button>
              </div>

              <div className="search-box">
                <input
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="搜索模板风格，例如：街拍、口罩、橱窗、旅拍、工作室"
                />
              </div>

              <div className="template-list">
                {filteredPrompts.slice(0, 80).map((item) => (
                  <button
                    type="button"
                    key={item.id}
                    className={`template-item ${templateToDisplay?.id === item.id ? "active" : ""}`}
                    onClick={() => applyTemplate(item.id)}
                  >
                    <div>
                      <strong>{item.label}</strong>
                      <span>
                        {item.source} · {item.notes}
                      </span>
                    </div>
                    <small>{item.gender === "female" ? "女装" : "男装"}</small>
                  </button>
                ))}
              </div>
            </div>

            <div className="panel content-card">
              <div className="section-heading">
                <h2>工作参数</h2>
                <span>{workflow.summary}</span>
              </div>

              <div className="form-grid">
                <label className="field">
                  <span>模型</span>
                  <select value={model} onChange={(event) => setModel(event.target.value)}>
                    {workflow.recommendedModels.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="field">
                  <span>比例</span>
                  <select value={aspectRatio} onChange={(event) => setAspectRatio(event.target.value)}>
                    {["1:1", "3:4", "4:5", "9:16", "16:9"].map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="field">
                  <span>生成次数</span>
                  <input
                    type="number"
                    min={1}
                    max={4}
                    value={count}
                    onChange={(event) => setCount(Number(event.target.value))}
                  />
                </label>

                <label className="field">
                  <span>保存位置</span>
                  <input
                    value={saveDirectory}
                    onChange={(event) => setSaveDirectory(event.target.value)}
                  />
                </label>

                <label className="field full">
                  <span>上传服装图 / 参考图 / 视频素材</span>
                  <input
                    type="file"
                    multiple
                    accept="image/*,video/*"
                    onChange={(event) => handleFiles(event.target.files)}
                  />
                </label>

                {assets.length ? (
                  <div className="field full">
                    <span>原图 / 原视频预览</span>
                    <div className="preview-asset-grid">
                      {assets.map((asset, index) => (
                        <div className="preview-asset-card" key={`${asset.name}-${index}`}>
                          <div className="preview-asset-head">
                            <strong>{asset.name}</strong>
                            <button
                              type="button"
                              className="tiny-button"
                              onClick={() => removeUploadedAsset(index)}
                            >
                              删除
                            </button>
                          </div>
                          <div className="preview-asset-body">
                            {isImageAsset(asset.mimeType) ? (
                              <img src={asset.dataUrl} alt={asset.name} />
                            ) : isVideoAsset(asset.mimeType) ? (
                              <video src={asset.dataUrl} controls />
                            ) : (
                              <div className="empty-state">当前素材类型暂不支持直接预览</div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}

                <label className="field full">
                  <span>正向提示词</span>
                  <textarea
                    value={prompt}
                    onChange={(event) => setPrompt(event.target.value)}
                    placeholder="选择模板后会自动带入，也可以手动补充品牌要求、镜头语言和服装约束。"
                  />
                </label>

                <label className="field full">
                  <span>负向提示词</span>
                  <textarea
                    value={negativePrompt}
                    onChange={(event) => setNegativePrompt(event.target.value)}
                    placeholder="例如：wrong clothing details, plastic skin, distorted hands, bad anatomy..."
                  />
                </label>
              </div>

              <div className="action-row">
                <button className="primary-button" type="button" onClick={runWorkflow} disabled={loading}>
                  {loading ? "执行中..." : `运行 ${workflow.title}`}
                </button>
                <button
                  className="ghost-button"
                  type="button"
                  onClick={() => {
                    setAssets([]);
                    setGeneratedAssets([]);
                    setResultText("");
                  }}
                >
                  清空结果
                </button>
              </div>
            </div>
          </div>

          <div className="content-column right">
            <div className="panel content-card">
              <div className="section-heading">
                <h2>模板详情</h2>
                <span>{templateToDisplay ? templateToDisplay.label : "未选择模板"}</span>
              </div>

              {templateToDisplay ? (
                <>
                  <div className="template-meta">
                    <span>{templateToDisplay.gender === "female" ? "女装" : "男装"}</span>
                    <span>{templateToDisplay.source}</span>
                    {templateToDisplay.tags.map((tag) => (
                      <span key={tag}>{tag}</span>
                    ))}
                  </div>
                  <div className="text-result">
                    <strong>Prompt</strong>
                    <pre>{templateToDisplay.prompt}</pre>
                  </div>
                  <div className="text-result">
                    <strong>Negative Prompt</strong>
                    <pre>{templateToDisplay.negativePrompt || "暂无单独负向提示词"}</pre>
                  </div>
                </>
              ) : (
                <div className="empty-state">先从左侧模板库里选一个风格。</div>
              )}
            </div>

            <div className="panel content-card">
              <div className="section-heading">
                <h2>结果预览</h2>
                <span>图片 / 文本 / 任务队列</span>
              </div>

              {resultText ? (
                <div className="text-result">
                  <strong>运行结果</strong>
                  <pre>{resultText}</pre>
                </div>
              ) : null}

              {generatedAssets.map((asset, index) => (
                <div key={`${asset.filePath}-${index}`} className="asset-card">
                  <div className="asset-path">{asset.filePath}</div>
                  <div className="asset-preview">
                    {asset.type === "image" ? (
                      <img src={asset.dataUrl} alt={`Generated asset ${index + 1}`} />
                    ) : (
                      <video src={asset.dataUrl} controls />
                    )}
                  </div>
                  <div className="asset-actions">
                    <a
                      className="ghost-button inline-button"
                      href={asset.dataUrl}
                      download={`fashion-ai-${index + 1}.${asset.mimeType.includes("jpeg") ? "jpg" : asset.mimeType.includes("png") ? "png" : asset.mimeType.includes("mp4") ? "mp4" : "bin"}`}
                    >
                      手动下载
                    </a>
                  </div>
                </div>
              ))}

              {jobs.length ? (
                <div className="jobs-wrap">
                  {jobs.map((job) => (
                    <div className={`job-item ${job.status}`} key={job.id}>
                      <strong>{job.title}</strong>
                      <span>{job.message}</span>
                    </div>
                  ))}
                </div>
              ) : null}

              {!generatedAssets.length && !resultText && !jobs.length ? (
                <div className="empty-state">这里会显示预览、保存路径和批量任务状态。</div>
              ) : null}
            </div>

            <div className="panel content-card">
              <div className="section-heading">
                <h2>对话助手</h2>
                <span>帮你拆 prompt、脚本、详情页结构</span>
              </div>
              <div className="chat-stream">
                {chat.map((message, index) => (
                  <div
                    key={`${message.role}-${index}`}
                    className={`chat-bubble ${message.role === "assistant" ? "assistant" : "user"}`}
                  >
                    {message.text}
                  </div>
                ))}
              </div>
              <label className="field full">
                <span>输入你的需求</span>
                <textarea
                  value={chatInput}
                  onChange={(event) => setChatInput(event.target.value)}
                  placeholder="例如：帮我把这个男装模板改成机场街拍版本，并生成 6 条可批量出图的 prompt。"
                />
              </label>
              <div className="action-row">
                <button className="ghost-button" type="button" onClick={sendChat} disabled={loading}>
                  发送对话
                </button>
              </div>
            </div>
          </div>
        </section>
      </section>
    </main>
  );
}
