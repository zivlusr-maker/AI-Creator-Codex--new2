# Fashion AI Workbench

一个面向服装电商与模特内容生产的 Gemini 工作台。它参考了你提供的飞书方案结构，以及男女装爆款 `docx` 中的提示词风格，做成了一个可以继续扩展的本地 Web 工具。

## 当前能力

- 12 大功能统一入口
- 提示词库选择
- 上传服装图 / 参考图
- 图片生成比例
- 图片生成次数
- 图片预览
- 保存位置配置
- 对话助手
- 批量任务队列

## 12 大功能

1. 图片生成
2. 视频生成
3. 反推提示词
4. 视频高清放大
5. 视频人物动作模板 / 人物替换
6. 数字人
7. 对话功能
8. 图片去水印
9. 视频去水印
10. 批量生成
11. 无限画布（服装模特工作流）
12. 电商详情页生成

## 技术说明

- 前端：Next.js App Router
- 模型接入：`@google/genai`
- 当前已直接接通：
  - 图片生成
  - 反推提示词
  - 对话功能
  - 文本型工作流输出
- 当前保留 Beta 入口，便于继续接入：
  - Veo 视频直出
  - 视频放大 / 去水印
  - 数字人视频链路

## 环境变量

在项目根目录创建 `.env.local`：

```bash
GEMINI_API_KEY=你的Gemini_API_Key
```

注意：不要把真实 key 提交到 GitHub。

## 本地启动

```bash
npm install
npm run dev
```

默认地址：

```text
http://localhost:3000
```

## 保存目录

默认输出到：

```text
/Users/zivlu/Documents/Codex/2026-04-17-files-mentioned-by-the-user-docx/fashion-ai-workbench/public/generated
```

你也可以在界面里改成自己想要的目录。

## 下一步建议

- 先用 `models/gemini-2.5-flash-image` 跑图片生成
- 再把 Veo 的长任务轮询接上，视频就能直接出
- 如果你准备做线上版，可以补：
  - 登录系统
  - 历史任务
  - 云存储
  - prompt 收藏夹
  - 多店铺模板库
