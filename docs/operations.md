# 运维与开发指南

## 1. 运行方式

### 一键启动

双击 `scripts/start.bat`，实际执行 `scripts/start.py`：

- 后端：在 `apps/api` 下 `PYTHONPATH=src .venv/Scripts/python.exe -m bilinotex.main`，端口取 `config/.env` 的 `BACKEND_PORT`（缺省 `8483`）
- 前端：`pnpm dev`，端口取 `config/.env` 的 `VITE_FRONTEND_PORT`（缺省 `3015`）
- 启动后用系统默认浏览器打开 `http://localhost:<前端端口>/`
- 关闭启动器窗口或按 Ctrl+C 会结束后端和前端进程
- 启动日志：`runtime/logs/start_backend.log`、`runtime/logs/start_frontend.log`

`scripts/start.py` 从 PATH 查找 pnpm，也可用环境变量 `BILINOTEX_PNPM` 指定路径。端口、健康检查和浏览器地址均由启动器从 `config/.env` 读取，无需修改 `scripts/start.py`。

### 手动启动

```bash
cd apps/api
PYTHONPATH=src .venv/Scripts/python.exe -m bilinotex.main
```

```bash
cd apps/web
pnpm dev
```

## 2. 目录与职责

| 路径 | 职责 |
|---|---|
| `apps/api/src/bilinotex/api/routes/` | FastAPI 路由：生成任务、Cookies、转写器、系统状态、模型、聊天等 |
| `apps/api/src/bilinotex/services/note_pipeline/orchestrator.py` | 主流程：下载、转写、总结、截图、写结果 |
| `apps/api/src/bilinotex/infrastructure/transcription/` | 转写引擎：`bcut`、`fast-whisper`（`whisper/` 子包）、`groq` |
| `apps/api/src/bilinotex/infrastructure/llm/` | LLM 调用与 OpenAI 兼容适配 |
| `apps/api/src/bilinotex/core/` | 基础设施：日志、路径统一出口、环境探测、ffmpeg、响应封装 |
| `apps/api/src/bilinotex/infrastructure/storage/vector_store.py` | 笔记 RAG 向量库 |
| `config/` | 本地运行配置（不进 Git），敏感项在 `secrets/` |
| `runtime/data/` | 需备份的业务数据（不进 Git） |
| `runtime/cache/` | 可重建缓存：下载、抽帧、拼图、模型 |
| `runtime/logs/` | 前后端运行日志，可清理 |
| `apps/web/src/routes/home/` | 首页表单、预览、生成历史 |
| `apps/web/src/routes/settings/` | 设置页：模型供应商、音频转写、下载、监控 |
| `apps/web/src/features/model-provider/` | 模型供应商界面组件 |

## 3. 配置

### 环境变量（config/.env）

模板见 `.env.example`，不要提交。要点：

| 变量 | 缺省 | 说明 |
|---|---|---|
| `BACKEND_PORT` | `8483` | 后端端口 |
| `BACKEND_HOST` | `0.0.0.0` | 监听地址 |
| `VITE_API_BASE_URL` | `http://127.0.0.1:8483` | 前端构建时变量（烘进 JS bundle，改后需重启 pnpm dev） |
| `VITE_FRONTEND_PORT` | `3015` | 前端端口（构建时变量） |
| `STATIC` | `/static` | 静态挂载 URL 前缀（历史笔记图片依赖，勿改） |
| `IMAGE_BASE_URL` | `/static/screenshots` | Markdown 中截图 URL 前缀 |
| `FFMPEG_BIN_PATH` | 空 | 留空用 PATH 中的 ffmpeg；也可填 bin 目录绝对路径 |
| `TRANSCRIBER_TYPE` | `bcut` | 转写引擎：bcut / fast-whisper / groq |
| `WHISPER_MODEL_SIZE` | `local-turbo` | 本地模型名（需自行下载并在 `config/whisper_models.json` 登记） |
| `GROQ_TRANSCRIBER_MODEL` | `whisper-large-v3-turbo` | Groq 转写模型 |
| `BILINOTEX_RUNTIME_DIR` | `runtime` | 运行时数据整体迁移 |
| `BILINOTEX_CONFIG_DIR` | `config` | 配置目录整体迁移 |
| `DATABASE_URL` | 空 | 留空用 SQLite；换 PostgreSQL/MySQL 才需要 |
| `TASK_MAX_WORKERS` | `3` | 任务并发线程数 |
| `TRANSCRIPT_VERIFY_ENABLED` | `1` | 关闭「联网校对」设为 0 |
| `OPENAI_MAX_REQUEST_BYTES` | `47185920` | LLM 请求分块上限 |
| `OPENAI_RETRY_ATTEMPTS` | `3` | LLM 重试次数 |
| `OPENAI_RETRY_BACKOFF_SECONDS` | `1.5` | LLM 重试退避 |
| `MODEL_PROVIDER_CONFIG_PATH` | `config/secrets/model_providers.json` | 模型配置文件位置 |
| `API_BASE_URL` | `http://localhost` | Markdown 中封面/截图绝对 URL 的主机部分 |
| `GROQ_API_KEY` | 空 | Groq Key 兜底（正常请在设置页填写） |

已废弃、代码不再读取的变量（勿再加）：`FRONTEND_PORT` / `APP_PORT` / `ENV` / `VITE_SCREENSHOT_BASE_URL` / `OUT_DIR` / `NOTE_OUTPUT_DIR` / `VECTOR_DB_DIR` / `DATA_DIR`。运行时路径统一由 `apps/api/src/bilinotex/core/paths.py` 管理。

### 配置文件

| 路径 | 用途 |
|---|---|
| `config/secrets/model_providers.json` | LLM 供应商和模型配置；含 API Key，界面不回显明文 |
| `config/secrets/transcriber.json` | 当前转写引擎及 Groq 配置 |
| `config/whisper_models.json` | Whisper 模型映射（不进 Git，首次需自行创建）；设置页固定使用模型名 `local-turbo`，通常映射到 HF repo `deepdml/faster-whisper-large-v3-turbo-ct2` 或本地模型目录 |
| `config/secrets/downloader.json` | 下载器 Cookie 等本地配置 |

## 4. 运行数据

路径由 `apps/api/src/bilinotex/core/paths.py` 统一管理；可用环境变量 `BILINOTEX_RUNTIME_DIR`、`BILINOTEX_CONFIG_DIR` 整体改到其它位置。

| 路径 | 说明 | 是否可删 |
|---|---|---|
| `runtime/cache/models/` | 本地 Whisper 模型目录（首次启动自动创建空目录；模型需自行下载放入，约 1.6G） | 不要删 |
| `runtime/cache/downloads/` | 下载的视频/音频缓存 | 无任务时可删，按需重新下载 |
| `runtime/cache/grids/` | 视频理解拼图中间产物 | 无任务时可删 |
| `runtime/cache/frames/` | 视频理解抽帧中间产物 | 无任务时可删 |
| `runtime/data/db/bilinotex.db` | SQLite：生成历史等记录 | 历史需要则不要删 |
| `runtime/data/notes/` | 每条任务的转写、音频信息、Markdown、检查点 | 历史需要则不要删 |
| `runtime/data/static/screenshots/` | 历史笔记引用的截图（URL 仍为 `/static/...`） | 历史需要则不要删 |
| `runtime/data/vector_db/` | AI 问答 RAG 索引 | 不用问答或可重建时可删 |
| `runtime/data/uploads/` | 上传文件目录（URL 仍为 `/uploads/...`） | 保留空目录 |
| `runtime/logs/` | 后端与前端运行日志 | 停服务后可清空，保留目录 |

历史链路：`runtime/data/db/bilinotex.db` 的 `video_tasks` → `runtime/data/notes/` 对应 task_id 文件 → `runtime/data/static/screenshots/` 图片 → `runtime/data/vector_db/` 索引。清历史时这四类要一起处理，不要只删其中一个。

清理方式：前端「设置 → 部署监控」页提供存储统计与一键清理（仅清理 cache / logs，有任务执行中时拒绝）；或停服后手动删除 `runtime/cache/` 内容。

## 5. 业务约定

### 转写引擎

- 当前只保留三个引擎：`bcut`（默认，无需凭据）、`fast-whisper`（本地 `local-turbo`）、`groq`（在线）
- 本地 Whisper 固定模型：`fast-whisper` 固定使用 large-v3-turbo（HF repo `deepdml/faster-whisper-large-v3-turbo-ct2`，约 1.6GB）。模型需自行下载：从 HuggingFace 获取后放入 `runtime/cache/models/`，并在 `config/whisper_models.json` 中登记映射（格式：`{"local-turbo": "<repo_id 或本地路径>"}`，该文件不进 Git，首次需自行创建）。设置页「音频转写配置」会显示模型状态：已就绪 / 未下载
- Groq 必须在设置页填写 API Key 并点击"保存 Groq 配置"后才能在下拉框选择；未配置时选项锁定
- Groq API Key 只回传 `groq_api_key_configured` 布尔值，不回显明文；留空保存表示保持原值
- 每个任务启动时读取一次配置并固定转写器：Groq 的 client/model 在构造时快照，整段转写期间不重读设置；设置改动只影响下一个任务
- `/generate_note` 有就绪门禁：本地 Whisper 模型未就绪或 Groq 未配置 Key 时，在创建任务前直接拒绝

### 前端界面约定

- 采用「工业包装」视觉：纸白 `#F1F1EA`、铬黄 `#F9C80D`、钴蓝 `#0A6FB5`、近黑 `#0B0A09`；平面印刷风格，无渐变无阴影，大圆角、粗黑字、几何环（详见 [design.md](design.md)）
- 模型供应商页使用同一套工业包装语义色；页面不套外层圆角框，左侧供应商列表与右侧详情直接融合在页面背景
- 设置页左侧为深蓝侧栏，顶部是普通文字链接"返回首页"，不显示 Logo 大图标
- 首页左上角不显示 Logo 图片；顶部只保留标题和标题右侧的全局配置图标，不显示收起工作区按钮
- 首页生成历史栏始终显示，不提供收起/展开功能
- 首页表单不显示视频链接、模型选择、笔记风格、视频理解、笔记格式的提示气泡；档位提示和备注提示保留

## 6. 开发流程

### 检查命令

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

`apps/api/tests/` 存放测试用例；`pytest` 是开发依赖（见 `apps/api/requirements-dev.txt`）。

### 数据安全

- 删除数据前先确认没有正在运行的任务；`runtime/cache/` 可在空闲时清理
- 日志和运行数据已在 `.gitignore` 中忽略；配置文件、模型、数据库、历史结果不要误提交或误删
- 敏感配置（API Key、Cookie）只写入 `config/secrets/`，该目录不进 Git
