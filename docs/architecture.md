# 系统架构

## 整体结构

BiliNoteX 是前后端分离的全栈应用：

- **后端**（`apps/api`）：FastAPI 服务，负责视频下载、音频转写、LLM 调用、笔记生成与存储
- **前端**（`apps/web`）：React SPA，提供笔记工作台和设置界面，通过 HTTP API 与后端通信

```
浏览器 ──HTTP──▶ FastAPI (apps/api)
                    ├── 下载器（bilibili / youtube / douyin / kuaishou / local）
                    ├── 转写引擎（bcut / fast-whisper / groq）
                    ├── LLM 客户端（OpenAI 兼容协议）
                    ├── 笔记流水线（orchestrator）
                    └── 存储（SQLite / 文件系统 / 向量库）
```

## 后端模块结构

采用领域分层架构，模块位于 `apps/api/src/bilinotex/`：

| 模块 | 职责 |
|---|---|
| `api/` | FastAPI 路由层：请求校验、响应封装、端点定义 |
| `core/` | 基础设施：路径管理（`paths.py`）、配置加载、日志、FFmpeg 探测、响应封装 |
| `domain/` | 领域模型：音频、LLM 的纯数据结构 |
| `schemas/` | Pydantic 请求/响应模型 |
| `services/` | 业务编排：笔记流水线（`note_pipeline/orchestrator.py`）、任务执行器（`task_executor.py`）、聊天服务 |
| `infrastructure/` | 技术实现：下载器、转写引擎、LLM 客户端、存储（DB/向量库/Cookie）、代理检测、联网校对 |
| `shared/` | 跨模块共享：枚举、工具函数（URL 规范化、视频 ID 提取、时间计时） |
| `exceptions/` | 统一异常与错误码 |

### 关键子系统

**下载器**（`infrastructure/downloaders/`）

- 按平台注册（`registry.py`），每个任务按需实例化
- B 站走 yt-dlp + wbi 签名补丁（`dm_patch.py` 注入 dm_img 参数绕过 412）
- 抖音/快手走原生 HTTP 请求 + 签名算法（abogus）

**转写引擎**（`infrastructure/transcription/`）

- 三种引擎统一 `Transcriber` 接口，通过 `registry.py` 按配置实例化
- bcut：必剪在线接口，无需本地模型
- fast-whisper：本地 faster-whisper，模型由用户自行下载，映射注册在 `whisper/registry.py`
- groq：Groq 在线 API

**LLM 客户端**（`infrastructure/llm/`）

- `universal.py`：OpenAI 兼容协议适配，支持多模态 content 形态切换
- `factory.py`：按供应商配置创建客户端
- `prompts/`：提示词模板与分块策略

**笔记流水线**（`services/note_pipeline/orchestrator.py`）

主流程：下载音频 → 转写 → （可选）联网校对 → LLM 分块总结 → 合并 → 截图/原片跳转标记 → 写结果文件 → 建向量索引

**任务执行**（`services/task_executor.py`）

线程池并发执行笔记任务，任务状态通过 `{task_id}.status.json` 文件持久化。

## 前端结构

`apps/web/src/` 分层：

| 目录 | 职责 |
|---|---|
| `routes/` | 页面路由（home / settings / not-found） |
| `features/` | 功能模块（notes 笔记工作台、model-provider 模型供应商管理） |
| `components/ui/` | 基础 UI 组件（Radix UI 封装） |
| `hooks/` | 自定义 React hooks（后端就绪检测、任务轮询） |
| `stores/` | 状态管理（chat / task / systemHealth） |
| `lib/` | 工具库（HTTP 客户端、API 封装、markdown 渲染） |
| `styles/` | 全局样式与设计令牌 |

## 数据流

### 笔记生成

```
1. 前端 POST /generate_note（video_url, platform, model, format...）
2. 后端校验：URL 规范化 → 平台支持 → 模型视觉能力 → ffmpeg 就绪 → 转写引擎就绪
3. 任务入队（PENDING），后台线程池执行：
   a. 下载音频（下载器按平台实例化）
   b. 转写（Transcriber.transcript）
   c. 联网校对（可选，WebSearch + LLM 修正转写文本）
   d. LLM 分块总结（chunker 按请求大小分块，逐块生成 partial）
   e. 合并 partial 为最终 markdown
   f. 截图/原片跳转标记注入（screenshot_marker）
   g. 写 {task_id}.json + 更新 {task_id}.status.json
   h. 向量索引（VectorStoreManager，失败不影响笔记）
4. 前端轮询 GET /task_status/{task_id} 获取进度与结果
```

### AI 问答

```
1. 前端 POST /chat/index 触发向量索引（后台执行）
2. 前端 POST /chat/ask（question, history, task_id, model...）
3. chat_service 从向量库检索相关片段 → 拼入 prompt → LLM 生成回答
```

## 路径管理

所有运行时路径统一由 `core/paths.py` 管理，可用环境变量覆盖：

| 变量 | 默认 | 说明 |
|---|---|---|
| `BILINOTEX_RUNTIME_DIR` | `runtime/` | 运行时数据根（data/cache/logs） |
| `BILINOTEX_CONFIG_DIR` | `config/` | 配置根（.env/secrets/whisper_models.json） |

详细目录说明见 [operations.md](operations.md)。
