# BiliNoteX

**把视频变成结构化笔记的本地工作台。**

粘贴一个视频链接（或上传本地视频），自动完成下载、音频转写、大模型总结，生成带截图、时间戳与原片跳转的 Markdown 笔记，并支持基于笔记内容的 AI 问答。

[![License](https://img.shields.io/badge/license-MIT-0A6FB5.svg)](LICENSE)
[![Python](https://img.shields.io/badge/Python-3.12+-0A6FB5.svg)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/backend-FastAPI-009688.svg)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/frontend-React%2019-0A6FB5.svg)](https://react.dev/)
[![No Docker](https://img.shields.io/badge/Docker-不需要-F9C80D.svg)](#快速开始)

支持平台：哔哩哔哩 · YouTube · 抖音 · 快手 · 本地视频

---

## 关于 BiliNoteX

> **BiliNoteX 是对 BiliNote 的彻底重构与现代化版本。** 前后端重新分层、配置与运行数据集中管理、原生 Windows 一键启动、全新界面设计；**不需要 Docker，不需要拉取镜像**，装好依赖后双击即可运行。

相比原版 BiliNote：

| | BiliNoteX | 原版 BiliNote |
|---|---|---|
| 部署方式 | 原生 Python + Node.js，一键启动脚本 | 主要依赖 Docker 镜像 / compose |
| 磁盘与运行开销 | 只安装依赖，不产生镜像与容器 | 需要拉取镜像并常驻容器 |
| 配置管理 | 统一在 `config/`，密钥与运行数据隔离 | `.env` 与数据散落在后端目录 |
| 数据管理 | 统一在 `runtime/`：`data` 需备份、`cache` 可重建、`logs` 可清理 | `backend/` 目录混放 |
| 启动体验 | 双击 `scripts/start.bat`，自动清理端口、健康检查、打开浏览器 | 手动分别启动前后端或编排容器 |
| 后端结构 | 领域分层（api / core / domain / schemas / services / infrastructure） | 单体式目录 |
| 前端 | React 19 + 工业包装设计，设置页集中管理 | 旧版界面 |

---

## 功能特性

- **多平台支持**：哔哩哔哩、YouTube、抖音、快手、本地视频文件
- **三种转写引擎**：必剪 `bcut`（在线，默认，免配置）、`fast-whisper`（本地，离线可用）、Groq（在线）
- **任意大模型**：OpenAI 兼容协议，支持 OpenAI、DeepSeek、通义千问等供应商，界面录入 API Key
- **结构化笔记**：可选笔记风格、输出格式、多模态视频理解（抽帧拼图）、自动截图、原片时间戳跳转
- **AI 问答**：基于笔记内容的 RAG 向量检索问答
- **历史与预览**：生成历史、Markdown 预览、思维导图
- **设置中心**：模型供应商、音频转写、下载配置（Cookie）、部署监控、存储统计与清理
- **全局代理**：自动读取系统代理与环境变量，下载与大模型请求均可走代理

---

## 快速开始

### 你需要准备什么

| 项目 | 是否必需 | 说明 |
|---|---|---|
| [Git](https://git-scm.com/download/win) | 必需 | 用于克隆仓库 |
| [Python 3.12](https://www.python.org/downloads/) | 必需 | 安装时勾选 **Add python.exe to PATH** |
| [Node.js](https://nodejs.org/)（20 及以上） | 必需 | 前端开发服务器与构建 |
| [pnpm](https://pnpm.io/) | 必需 | 安装 Node.js 后执行 `npm install -g pnpm`，或 `corepack enable` |
| [FFmpeg](https://ffmpeg.org/download.html) | 必需 | 音频提取、转码与截图；安装方式见下文 |
| 大模型 API Key | 必需 | 任意 OpenAI 兼容供应商，在界面「模型供应商」填写 |
| 本地 Whisper 模型（约 1.6 GB） | 可选 | 仅使用 `fast-whisper` 引擎时需要；默认在线引擎 `bcut` 不需要 |
| NVIDIA 显卡 + CUDA | 可选 | 仅用于本地 Whisper 的 GPU 加速；不装也能用（CPU 或在线引擎） |

### 第一步：获取代码并安装依赖

```bat
git clone <仓库地址> BiliNoteX
cd BiliNoteX
```

创建本地配置（`.env` 不入 Git）：

```bat
mkdir config
copy .env.example config\.env
```

安装后端依赖（虚拟环境固定放在 `apps\api\.venv`，启动器按此路径查找）：

```bat
cd apps\api
py -3.12 -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
cd ..\..
```

安装前端依赖：

```bat
cd apps\web
pnpm install
cd ..\..
```

安装 FFmpeg（必需）。Windows 推荐下载 [gyan.dev](https://www.gyan.dev/ffmpeg/builds/) 或 [ffmpeg.org](https://ffmpeg.org/download.html) 的构建包，解压后把 `bin` 目录的绝对路径写入 `config/.env`：

```ini
FFMPEG_BIN_PATH=D:\ffmpeg\bin
```

也可以把该 `bin` 目录加入系统 `PATH`，此时 `FFMPEG_BIN_PATH` 留空即可。命令行执行 `ffmpeg -version` 有输出即安装成功。

### 第二步：启动

双击 `scripts\start.bat`。启动器会：

1. 从 `config/.env` 读取端口（缺省后端 `8483`、前端 `3015`）
2. 清理占用端口的旧进程
3. 启动后端 `bilinotex.main` 与前端 `pnpm dev`
4. 等待健康检查通过后，用系统默认浏览器打开 `http://localhost:3015/`

关闭启动器窗口或按 `Ctrl+C` 会同时停止前后端。启动日志在 `runtime/logs/start_backend.log` 与 `runtime/logs/start_frontend.log`。

### 第三步：首次配置

1. 打开「设置 → 模型供应商」，添加供应商、模型与 API Key（Key 保存在 `config/secrets/`，不会进入 Git，界面不回显明文）
2. 打开「设置 → 音频转写配置」：
   - 默认引擎 `bcut` 为在线服务，无需任何配置，可直接开始生成笔记
   - 想离线转写，选择 `fast-whisper` 并按下文准备本地模型
   - 想用 Groq，填写 API Key 并保存后即可选择
3. 需要登录态才能下载的视频（如部分 B 站内容），可在「设置 → 下载配置」填写 Cookie
4. 回到首页，粘贴视频链接，开始生成笔记

---

## 让 AI Agent 帮你部署

如果你不想自己敲命令，可以用 AI 编程 Agent 在这台 Windows 电脑上完成部署。以下工具都可以（选一个已安装的即可）：

- [Codex](https://openai.com/codex/)（CLI / 桌面端 / IDE 插件）
- [Google Antigravity](https://antigravity.google/)（CLI 命令 `agy` / IDE / 桌面端）
- DeepSeek Harness（DeepSeek 推出的编程 Agent，可搭配 DeepSeek 等模型）
- Claude Code、OpenCode 等其它具备终端与文件读写能力的 Agent

把下面这段提示词发给 Agent（把 `<仓库地址>` 换成你实际使用的 Git 地址），它会在当前目录克隆仓库、阅读文档，然后检查你的电脑并引导你完成部署：

```text
请帮我在当前 Windows 电脑上部署 BiliNoteX，仓库地址是 <仓库地址>，目标是启动后能在浏览器里正常使用。

先把仓库克隆到本地（如果当前目录已经是仓库则跳过），完整阅读仓库里的 README.md 和 docs/operations.md，再检查我的电脑：Python、Node.js、pnpm、FFmpeg 是否已安装，显卡和 CUDA 是否可用，磁盘空间是否足够。然后逐项告诉我缺什么、哪些必需、哪些可选（比如 CUDA 和本地 Whisper 模型），每一步动手前先征求我的同意；需要我提供大模型 API Key 时也先问我。

确认后请按仓库文档完成依赖安装、配置和启动，并实际打开页面验证可以正常访问。遇到问题先查仓库文档和日志，解决不了就停下来问我。
```

Agent 会自己阅读仓库、检查你的电脑，并在安装软件、修改配置或使用密钥前与你确认。提示词不包含任何固定脚本，具体步骤以仓库文档和你的电脑实际情况为准。

---

## FFmpeg、模型与 GPU 配置

### FFmpeg

必装。两种配置方式任选其一：

- **写入配置**：在 `config/.env` 设置 `FFMPEG_BIN_PATH=<ffmpeg 的 bin 目录绝对路径>`（后端启动时会将其加入 PATH）
- **系统 PATH**：把 FFmpeg 的 `bin` 目录加入系统环境变量 `PATH`，`FFMPEG_BIN_PATH` 留空

未检测到 FFmpeg 时，生成任务会给出明确提示。

### 本地 Whisper 模型

仅在使用 `fast-whisper` 引擎时需要；默认的在线引擎 `bcut` 不需要下载模型。本地模型**不会自动联网下载**，需要手动准备（约 1.6 GB，对应 `deepdml/faster-whisper-large-v3-turbo-ct2`）。设置页固定使用模型名 `local-turbo`，因此需要先在 `config/whisper_models.json` 中登记它的位置（该文件在 `config/` 下，不进 Git，首次需自行创建）。

**方式 A：下载到默认模型目录（推荐）**

在仓库根目录创建 `config/whisper_models.json`：

```json
{
  "local-turbo": "deepdml/faster-whisper-large-v3-turbo-ct2"
}
```

然后利用已安装的 `huggingface_hub`，按缓存结构下载到 `runtime/cache/models/`：

```bat
apps\api\.venv\Scripts\python.exe -c "from huggingface_hub import snapshot_download; snapshot_download('deepdml/faster-whisper-large-v3-turbo-ct2', cache_dir='runtime/cache/models')"
```

下载完成后，「设置 → 音频转写配置」会显示「模型已就绪」。若 HuggingFace 访问不畅，可在命令前设置镜像环境变量 `HF_ENDPOINT=https://hf-mirror.com`。

**方式 B：使用任意本地目录**

把模型文件（目录内需包含 `model.bin`、`config.json`、`tokenizer.json` 等）下载到任意目录，例如 `D:\models\faster-whisper-large-v3-turbo`，然后在 `config/whisper_models.json` 中把 `local-turbo` 指向该目录：

```json
{
  "local-turbo": "D:/models/faster-whisper-large-v3-turbo"
}
```

模型未就绪时，选择 `fast-whisper` 生成任务会在创建前被拦截并提示，不会静默卡住。

### CUDA / GPU 加速（可选）

- 默认无需安装 CUDA 或 PyTorch：`fast-whisper` 在 CPU 上以 int8 运行，在线引擎（`bcut`、`groq`）与 GPU 无关
- 如需 NVIDIA GPU 加速：准备 NVIDIA 显卡与较新驱动，并为 CTranslate2 安装 CUDA 12 运行库（cuBLAS、cuDNN）；参考 [faster-whisper 依赖说明](https://github.com/SYSTRAN/faster-whisper#requirements)
- 后端启动转写时会自动检测可用 GPU，检测不到会自动回退 CPU，不影响使用

### Groq 在线转写（可选）

在「设置 → 音频转写配置」填写 Groq API Key 并保存后，下拉框才会解锁 Groq 选项；Key 只回传是否已配置的布尔值，不回显明文，留空保存表示保持原值。

---

## 配置与数据

### 配置（`config/`，不进 Git）

| 路径 | 用途 |
|---|---|
| `config/.env` | 端口、FFmpeg 路径、转写器默认值等；模板见 `.env.example` |
| `config/secrets/model_providers.json` | 大模型供应商与 API Key |
| `config/secrets/transcriber.json` | 当前转写引擎与 Groq 配置（设置页写入） |
| `config/secrets/downloader.json` | 下载器 Cookie |
| `config/whisper_models.json` | 本地 Whisper 模型名称 → HF repo 或本地路径映射 |

常用环境变量（完整列表见 [docs/operations.md](docs/operations.md)）：

| 变量 | 缺省 | 说明 |
|---|---|---|
| `BACKEND_PORT` | `8483` | 后端端口 |
| `VITE_FRONTEND_PORT` | `3015` | 前端端口（构建时变量，改后需重启前端） |
| `VITE_API_BASE_URL` | `http://127.0.0.1:8483` | 前端请求的后端地址（构建时变量） |
| `FFMPEG_BIN_PATH` | 空 | FFmpeg 的 `bin` 目录绝对路径；留空使用系统 PATH |
| `TRANSCRIBER_TYPE` | `bcut` | 默认转写引擎：`bcut` / `fast-whisper` / `groq` |
| `WHISPER_MODEL_SIZE` | `local-turbo` | 本地 Whisper 模型名 |
| `TASK_MAX_WORKERS` | `3` | 任务并发数 |

> LLM API Key 不要写入 `.env`，请在前端「模型供应商」页面录入。

### 运行数据（`runtime/`，不进 Git）

| 路径 | 说明 | 是否可删 |
|---|---|---|
| `runtime/data/` | 数据库、笔记结果、截图、上传文件、RAG 索引 | 历史需要则不要删 |
| `runtime/cache/` | 下载缓存、抽帧、拼图、本地模型 | 缓存可清理；`cache/models/` 不要删 |
| `runtime/logs/` | 前后端运行日志 | 停服务后可清理 |

---

## 文档导航

| 文档 | 内容 |
|---|---|
| [docs/architecture.md](docs/architecture.md) | 系统架构、后端分层、前端结构与数据流 |
| [docs/api.md](docs/api.md) | 后端 API 端点参考 |
| [docs/design.md](docs/design.md) | 前端视觉设计系统与界面约定 |
| [docs/operations.md](docs/operations.md) | 完整环境变量、配置与数据目录、业务约定、开发流程 |

---

## 目录结构

```text
BiliNoteX/
├── apps/
│   ├── api/                  # FastAPI 后端（Python src layout）
│   │   ├── src/bilinotex/
│   │   ├── tests/
│   │   ├── requirements.txt
│   │   └── pyproject.toml
│   └── web/                  # React + Vite 前端
│       ├── public/
│       └── src/
├── config/                   # 本地配置（不进 Git）
│   ├── .env
│   ├── whisper_models.json
│   └── secrets/              # API Key / Cookie
├── runtime/                  # 运行时数据（不进 Git）
│   ├── data/                 # 需备份
│   ├── cache/                # 可重建
│   └── logs/                 # 可清理
├── docs/
├── scripts/
│   ├── start.py              # 启动器
│   └── start.bat             # Windows 一键启动入口
├── .env.example
├── LICENSE
├── NOTICE
└── README.md
```

---

## 开发与检查

```bash
# 前端
cd apps/web
pnpm typecheck
pnpm build

# 后端
cd apps/api
.venv/Scripts/python.exe -m compileall -q src/bilinotex tests
.venv/Scripts/python.exe -m pytest tests -q
```

---

## 许可证与归属

- 本项目以 **MIT License** 发布，详见 [LICENSE](LICENSE)。
- BiliNoteX 基于 [BiliNote](https://github.com/JefferyHcool/BiliNote)（作者 Jeffery Huang，MIT License）重构与现代化而来，原项目版权声明已保留在 [LICENSE](LICENSE) 中。
- 项目包含的第三方组件及其许可证归属见 [NOTICE](NOTICE)。
