"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { promptLibrary } from "@/data/prompt-library";
import { aspectRatios, featureMap, type WorkflowKind } from "@/lib/workflows";

type UploadAsset = {
  name: string;
  mimeType: string;
  dataUrl: string;
};

type TaskRecord = {
  id: string;
  title: string;
  subtitle: string;
  detail: string;
  status: "完成" | "等待";
  preview?: string;
};

type GeneratedAsset = {
  type: "image" | "video";
  mimeType: string;
  dataUrl: string;
  filePath: string;
};

async function fileToDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error(`Failed to read ${file.name}`));
    reader.readAsDataURL(file);
  });
}

function uploadTypeLabel(feature: WorkflowKind) {
  switch (feature) {
    case "video-template-replace":
      return "人物图片";
    case "video-upscale":
    case "reverse-prompt":
      return "媒体文件";
    default:
      return "上传素材";
  }
}

function isImageAsset(asset: UploadAsset) {
  return asset.mimeType.startsWith("image/");
}

function isVideoAsset(asset: UploadAsset) {
  return asset.mimeType.startsWith("video/");
}

const defaultReversePrompt = `你是一名飞书图像/视频反推词分析专家。

我将上传一条视频或图片，你的任务是准确推理并还原这条素材最有可能对应的图像或视频生成提示词。

请严格遵守以下要求，不得跳过任何部分，不得自行发挥。`;

export function StudioFeaturePage({ workflowId }: { workflowId: WorkflowKind }) {
  const feature = featureMap[workflowId];
  const [templateGender, setTemplateGender] = useState<"all" | "female" | "male">("all");
  const relatedPrompts = useMemo(
    () => promptLibrary.filter((item) => item.workflowIds.includes(workflowId) || (workflowId === "image-generation" && item.workflowIds.includes("batch-generation"))),
    [workflowId]
  );
  const filteredPrompts = useMemo(
    () =>
      relatedPrompts.filter((item) =>
        templateGender === "all" ? true : item.gender === templateGender
      ),
    [relatedPrompts, templateGender]
  );

  const [model, setModel] = useState(feature.defaultModel);
  const [assets, setAssets] = useState<UploadAsset[]>([]);
  const [targetVideo, setTargetVideo] = useState<UploadAsset | null>(null);
  const [prompt, setPrompt] = useState(
    workflowId === "reverse-prompt" ? defaultReversePrompt : relatedPrompts[0]?.prompt ?? ""
  );
  const [negativePrompt, setNegativePrompt] = useState(relatedPrompts[0]?.negativePrompt ?? "");
  const [ratio, setRatio] = useState("9:16");
  const [count, setCount] = useState(1);
  const [showTemplateList, setShowTemplateList] = useState(false);
  const [showOptimizeModal, setShowOptimizeModal] = useState(false);
  const [generatedAssets, setGeneratedAssets] = useState<GeneratedAsset[]>([]);
  const [resultText, setResultText] = useState("");
  const [loading, setLoading] = useState(false);
  const [tasks, setTasks] = useState<TaskRecord[]>([]);

  async function addAssets(files: FileList | null, mode: "main" | "target-video") {
    if (!files?.length) return;
    const next = await Promise.all(
      Array.from(files).map(async (file) => ({
        name: file.name,
        mimeType: file.type || "application/octet-stream",
        dataUrl: await fileToDataUrl(file)
      }))
    );

    if (mode === "target-video") {
      setTargetVideo(next[0] ?? null);
      return;
    }

    setAssets((current) => [...current, ...next]);
  }

  function applyTemplate(id: string) {
    const next = relatedPrompts.find((item) => item.id === id);
    if (!next) return;
    setPrompt(next.prompt);
    setNegativePrompt(next.negativePrompt);
    setShowTemplateList(false);
  }

  function removeAsset(index: number) {
    setAssets((current) => current.filter((_, currentIndex) => currentIndex !== index));
  }

  async function handleGenerate() {
    setLoading(true);
    setResultText("");

    const mergedAssets = targetVideo ? [...assets, targetVideo] : assets;
    const taskId = `task-${Date.now()}`;
    setTasks((current) => [
      {
        id: taskId,
        title: feature.title,
        subtitle: new Date().toLocaleString("zh-CN"),
        detail: prompt.slice(0, 90) || feature.summary,
        status: "等待",
        preview: assets[0]?.dataUrl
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
          aspectRatio: ratio,
          count,
          assets: mergedAssets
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

      setTasks((current) =>
        current.map((task) =>
          task.id === taskId ? { ...task, status: "完成", detail: payload.message || task.detail } : task
        )
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      setResultText(message);
      setTasks((current) =>
        current.map((task) => (task.id === taskId ? { ...task, status: "等待", detail: message } : task))
      );
    } finally {
      setLoading(false);
    }
  }

  const optimizeOptions = [
    "人物模特偏高挑、简洁穿搭、干净背景，适合服装主体更突出。",
    "人物更贴近日常街拍感，带轻微生活化动作和环境氛围。",
    "人物更偏电商模特表达，突出服装版型、面料和整体搭配。"
  ];

  return (
    <main className="feature-shell">
      <header className="feature-topbar">
        <div className="feature-title-row">
          <Link href="/" className="feature-back">
            ←
          </Link>
          <h1>{feature.title}</h1>
        </div>
        <div className="feature-top-actions">
          <span>□</span>
          <span>▤</span>
          <span>ⓘ</span>
        </div>
      </header>

      <section className="feature-layout">
        <div className="feature-left-panel">
          <div className="feature-card">
            {workflowId !== "video-template-replace" ? (
              <label className="feature-field">
                <span>模型</span>
                <select value={model} onChange={(event) => setModel(event.target.value)}>
                  {feature.recommendedModels.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}

            {(workflowId === "image-generation" || workflowId === "video-generation") && (
              <>
                <div className="upload-inline-row">
                  <div className="thumbnail-upload">
                    {assets[0] ? (
                      isImageAsset(assets[0]) ? (
                        <img src={assets[0].dataUrl} alt={assets[0].name} />
                      ) : (
                        <video src={assets[0].dataUrl} controls />
                      )
                    ) : (
                      <div className="thumbnail-placeholder">预览</div>
                    )}
                  </div>
                  <label className="upload-box-button">
                    <span>＋</span>
                    <small>上传</small>
                    <em>最多 1 个</em>
                    <input type="file" accept="image/*,video/*" onChange={(event) => addAssets(event.target.files, "main")} hidden />
                  </label>
                </div>

                <div className="template-row">
                  <button type="button" className="template-trigger" onClick={() => setShowTemplateList((current) => !current)}>
                    提示词模板
                  </button>
                  <button type="button" className="template-current">
                    {filteredPrompts[0]?.label ?? relatedPrompts[0]?.label ?? "无模板"}
                  </button>
                </div>

                {showTemplateList ? (
                  <div className="template-dropdown">
                    <div className="template-tabs">
                      <button
                        type="button"
                        className={templateGender === "all" ? "template-tab active" : "template-tab"}
                        onClick={() => setTemplateGender("all")}
                      >
                        全部
                      </button>
                      <button
                        type="button"
                        className={templateGender === "female" ? "template-tab active" : "template-tab"}
                        onClick={() => setTemplateGender("female")}
                      >
                        女装
                      </button>
                      <button
                        type="button"
                        className={templateGender === "male" ? "template-tab active" : "template-tab"}
                        onClick={() => setTemplateGender("male")}
                      >
                        男装
                      </button>
                    </div>
                    <button type="button" className="template-option" onClick={() => setShowTemplateList(false)}>
                      无模板
                    </button>
                    {filteredPrompts.slice(0, 80).map((item) => (
                      <button key={item.id} type="button" className="template-option" onClick={() => applyTemplate(item.id)}>
                        {item.gender === "female" ? "女装 · " : item.gender === "male" ? "男装 · " : ""}
                        {item.label}
                      </button>
                    ))}
                  </div>
                ) : null}
              </>
            )}

            {workflowId === "reverse-prompt" && (
              <>
                <label className="feature-field">
                  <span>模型</span>
                  <select value={model} onChange={(event) => setModel(event.target.value)}>
                    {feature.recommendedModels.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="reverse-prompt-box">
                  <textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} />
                  <div className="reverse-prompt-actions">
                    <button type="button" onClick={() => setPrompt(defaultReversePrompt)}>
                      ⤢
                    </button>
                    <button type="button" onClick={() => setPrompt("")}>
                      ×
                    </button>
                  </div>
                </div>

                <label className="feature-field">
                  <span>媒体文件</span>
                  <label className="file-pill">
                    <input type="file" accept="image/*,video/*" onChange={(event) => addAssets(event.target.files, "main")} hidden />
                    {assets[0] ? assets[0].name : "上传参考图或视频"}
                    {assets[0] ? <button type="button" onClick={() => setAssets([])}>×</button> : null}
                  </label>
                </label>
              </>
            )}

            {workflowId === "video-upscale" && (
              <>
                <div className="upscale-upload-card">
                  <label className="upscale-dropzone">
                    <input type="file" accept="video/*" onChange={(event) => addAssets(event.target.files, "main")} hidden />
                    {assets[0] ? (
                      <>
                        <video src={assets[0].dataUrl} controls />
                        <div className="upscale-file-meta">
                          <strong>{assets[0].name}</strong>
                          <div className="upscale-file-actions">
                            <button type="button" onClick={() => setAssets([])}>
                              删除
                            </button>
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="empty-uploader">选择视频</div>
                    )}
                  </label>
                </div>

                <div className="feature-field">
                  <span>放大参数</span>
                  <div className="segmented-row">
                    <button type="button" className={ratio === "2x" ? "segmented active" : "segmented"} onClick={() => setRatio("2x")}>
                      2x 放大
                    </button>
                    <button type="button" className={ratio === "4x" ? "segmented active" : "segmented"} onClick={() => setRatio("4x")}>
                      4x 放大
                    </button>
                  </div>
                </div>
              </>
            )}

            {workflowId === "video-template-replace" && (
              <>
                <label className="feature-field">
                  <span>人物图片</span>
                  <label className="file-status-card ok">
                    <input type="file" accept="image/*" onChange={(event) => addAssets(event.target.files, "main")} hidden />
                    <span>{assets[0]?.name ?? "上传人物图片"}</span>
                    {assets[0] ? <button type="button" onClick={() => setAssets([])}>×</button> : null}
                  </label>
                </label>

                <label className="feature-field">
                  <span>上传对标视频</span>
                  <label className="file-status-card ok">
                    <input type="file" accept="video/*" onChange={(event) => addAssets(event.target.files, "target-video")} hidden />
                    <span>{targetVideo?.name ?? "上传动作模板视频"}</span>
                    {targetVideo ? <button type="button" onClick={() => setTargetVideo(null)}>×</button> : null}
                  </label>
                </label>

                <label className="feature-field">
                  <span>正向提示词</span>
                  <textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} placeholder="请输入提示词..." />
                </label>
              </>
            )}

            {!["reverse-prompt", "video-upscale", "video-template-replace", "image-generation", "video-generation"].includes(workflowId) && (
              <>
                <label className="feature-field">
                  <span>{uploadTypeLabel(workflowId)}</span>
                  <input type="file" accept="image/*,video/*" onChange={(event) => addAssets(event.target.files, "main")} />
                </label>
                <label className="feature-field">
                  <span>正向提示词</span>
                  <textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} />
                </label>
              </>
            )}

            {(workflowId === "image-generation" || workflowId === "video-generation") && (
              <>
                <div className="feature-field">
                  <span>正向提示词</span>
                  <div className="prompt-with-actions">
                    <textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} placeholder="请输入提示词..." />
                    <div className="inline-actions">
                      <button type="button" onClick={() => setShowOptimizeModal(true)}>
                        🪄
                      </button>
                      <button type="button" onClick={() => setPrompt("")}>
                        ×
                      </button>
                    </div>
                  </div>
                </div>

                <div className="feature-field">
                  <span>比例</span>
                  <div className="ratio-grid">
                    {["auto", ...aspectRatios].map((item) => (
                      <button key={item} type="button" className={ratio === item ? "ratio-pill active" : "ratio-pill"} onClick={() => setRatio(item)}>
                        {item}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            <div className="generate-footer">
              <button type="button" className="generate-button" onClick={handleGenerate} disabled={loading}>
                {loading ? "执行中..." : "立即生成"}
              </button>

              {(workflowId === "image-generation" || workflowId === "video-generation") && (
                <select value={count} onChange={(event) => setCount(Number(event.target.value))} className="count-select">
                  {[1, 2, 3, 4].map((item) => (
                    <option key={item} value={item}>
                      {item} 次
                    </option>
                  ))}
                </select>
              )}
            </div>

            {assets.length > 0 && workflowId !== "reverse-prompt" && workflowId !== "video-upscale" && workflowId !== "video-template-replace" ? (
              <div className="mini-preview-row">
                {assets.map((asset, index) => (
                  <div key={`${asset.name}-${index}`} className="mini-preview-card">
                    {isImageAsset(asset) ? <img src={asset.dataUrl} alt={asset.name} /> : <video src={asset.dataUrl} controls />}
                    <div className="mini-preview-meta">
                      <span>{asset.name}</span>
                      <button type="button" onClick={() => removeAsset(index)}>
                        删除
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </div>

        <div className="feature-right-panel">
          <div className="task-card">
            <div className="task-card-header">
              <h2>{workflowId === "reverse-prompt" ? "分析记录" : workflowId === "video-upscale" ? "任务列表" : workflowId === "video-template-replace" ? "生成任务" : "图片生成任务"}</h2>
              <div className="task-header-actions">
                <span>管理</span>
                <span>↻</span>
                <span>⌗</span>
              </div>
            </div>

            {generatedAssets.length > 0 || resultText ? (
              <div className="result-block">
                {resultText ? (
                  <div className="task-text-output">
                    <pre>{resultText}</pre>
                  </div>
                ) : null}
                {generatedAssets.map((asset, index) => (
                  <div key={`${asset.filePath}-${index}`} className="task-preview-result">
                    {asset.type === "image" ? (
                      <img src={asset.dataUrl} alt={`result-${index + 1}`} />
                    ) : (
                      <video src={asset.dataUrl} controls />
                    )}
                    <a
                      href={asset.dataUrl}
                      download={`result-${index + 1}.${asset.mimeType.includes("png") ? "png" : asset.mimeType.includes("jpeg") ? "jpg" : "mp4"}`}
                      className="download-link"
                    >
                      下载
                    </a>
                  </div>
                ))}
              </div>
            ) : null}

            {tasks.length > 0 ? (
              <div className="task-list">
                {tasks.map((task) => (
                  <div key={task.id} className="task-item">
                    <div className="task-thumb">
                      {task.preview ? <img src={task.preview} alt={task.title} /> : <div className="task-thumb-placeholder" />}
                    </div>
                    <div className="task-copy">
                      <strong>{task.title}</strong>
                      <span>{task.subtitle}</span>
                      <p>{task.detail}</p>
                    </div>
                    <div className="task-status">{task.status}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="task-empty">{workflowId === "video-template-replace" ? "暂无生成任务" : "暂无处理记录"}</div>
            )}
          </div>
        </div>
      </section>

      {showOptimizeModal ? (
        <div className="modal-backdrop" onClick={() => setShowOptimizeModal(false)}>
          <div className="modal-card" onClick={(event) => event.stopPropagation()}>
            <div className="modal-header">
              <h3>提示词优化</h3>
              <div className="modal-actions">
                <button type="button">换一批</button>
                <button type="button" onClick={() => setShowOptimizeModal(false)}>
                  ×
                </button>
              </div>
            </div>
            <div className="modal-origin">
              <label>原始提示词：</label>
              <textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} />
            </div>
            <div className="modal-grid">
              {optimizeOptions.map((item, index) => (
                <div key={item} className="modal-option">
                  <strong>优化方案 {index + 1}</strong>
                  <p>{item}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setPrompt(`${prompt}\n\n${item}`);
                      setShowOptimizeModal(false);
                    }}
                  >
                    选择此方案
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
