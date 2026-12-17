# API 参考

所有端点前缀 `/api`，响应统一封装为：

```json
{ "code": 0, "msg": "...", "data": {...} }
```

`code: 0` 表示成功，非 0 表示业务错误（HTTP 状态码可能仍为 200）。

## 系统

### `GET /sys_check`
轻量存活判定。供前端启动轮询使用，不查外部依赖。

### `GET /sys_health`
结构化健康状态。每个字段取值 `ok` / `missing` / `error`：

| 字段 | 说明 |
|---|---|
| `backend` | 后端进程状态 |
| `ffmpeg` | FFmpeg 是否可用 |
| `db` | 数据库读写是否正常 |
| `whisper_model` | 当前转写引擎、模型档位、是否已下载 |

### `GET /deploy_status`
部署监控页数据源：

| 字段 | 说明 |
|---|---|
| `backend` | 运行状态与端口 |
| `cuda` | GPU 可用性、torch 版本、GPU 名称 |
| `whisper` | 转写引擎、模型档位、下载状态 |
| `ffmpeg` | 是否可用 |

### `GET /storage_stats`
各目录占用统计（字节）：`cache`（downloads/frames/grids）、`logs`、`models`、`data`，以及 `active_tasks` 执行中任务数。

### `POST /clear_storage`
一键清理。仅接受白名单目标，有任务执行中时返回 409。

| 参数 | 说明 |
|---|---|
| `targets` | `["cache"]` / `["logs"]` / `["cache", "logs"]`，默认两者都清 |

返回 `{ "freed": <字节数> }`。

## 笔记

### `POST /generate_note`
创建笔记任务。校验顺序：URL 规范化 → 平台支持 → 视觉能力（视频理解/原片跳转需要）→ FFmpeg 就绪 → 转写引擎就绪。

| 参数 | 类型 | 说明 |
|---|---|---|
| `video_url` | str | 视频链接（支持稍后再看/收藏夹等 B 站链接，自动规范化） |
| `platform` | str | `bilibili` / `youtube` / `douyin` / `kuaishou` / `local` |
| `quality` | str | `fast` / `medium` / `slow` |
| `model_name` | str | 模型名称 |
| `provider_id` | str | 供应商 ID |
| `reasoning_level` | str? | 推理档位 |
| `format` | list? | 输出格式：`link` / `screenshot` / `screenshot` 等 |
| `style` | str? | 笔记风格 |
| `extras` | str? | 备注 |
| `video_understanding` | bool? | 视频理解（需要多模态模型） |
| `video_interval` | int? | 采样间隔 |
| `grid_size` | list? | 拼图尺寸 [列, 行] |
| `verify_transcript` | bool? | 联网校对 |
| `task_id` | str? | 重试时复用已有 task_id |

返回 `{ "task_id": "..." }`。

### `GET /task_status/{task_id}`
查询任务状态与结果。`status` 取值：`PENDING` / `PROCESSING` / `VERIFYING` / `SUMMARIZING` / `SUCCESS` / `FAILED`。成功时 `result` 字段含完整笔记。

### `POST /delete_task`
删除笔记任务。

| 参数 | 说明 |
|---|---|
| `video_id` | 视频 ID |
| `platform` | 平台 |

### `POST /upload`
上传本地视频文件，返回 `{ "url": "/uploads/<filename>" }`。

### `GET /image_proxy?url=<url>`
代理图片请求（用于 B 站封面等跨域图片），带 Referer 与浏览器 UA，缓存一天。

## 模型供应商

### `GET /model_config`
读取全部供应商配置。

### `PUT /model_config`
保存供应商配置。API Key 不会回显明文。

### `POST /model_config/resolve`
按模型名解析智能配置（上下文窗口、视觉能力、推理档位等）。

| 参数 | 说明 |
|---|---|
| `model_name` | 模型名称 |

### `POST /model_config/fetch_models`
从供应商拉取可用模型列表。

| 参数 | 说明 |
|---|---|
| `base_url` | 供应商 Base URL |
| `api_key` | API Key |

### `POST /model_config/test`
测试供应商连接。未传 `base_url` 时按 `provider_id` + `model_name` 解析后测试。

## 转写配置

### `GET /transcriber_config`
当前转写引擎配置、可选引擎列表、Whisper 模型档位（内置 + 自定义）。

### `POST /transcriber_config`
更新转写配置。

| 参数 | 说明 |
|---|---|
| `transcriber_type` | `bcut` / `fast-whisper` / `groq` |
| `whisper_model_size` | 模型档位（fast-whisper） |
| `groq_api_key` / `groq_base_url` / `groq_model` | Groq 配置 |

### `GET /whisper_models`
列出内置 + 自定义 Whisper 模型映射。

### `POST /whisper_models`
添加自定义模型映射（名称 → HF repo_id 或本地路径）。

### `DELETE /whisper_models/{name}`
删除自定义模型映射（不影响已下载文件）。

### `GET /transcriber_models_status`
所有 Whisper 模型的本地就绪状态。

## Cookie

### `GET /get_downloader_cookie/{platform}`
读取平台 Cookie。

### `POST /update_downloader_cookie`
保存平台 Cookie。

| 参数 | 说明 |
|---|---|
| `platform` | 平台名 |
| `cookie` | Cookie 字符串 |

## AI 问答

### `POST /chat/index`
触发笔记向量索引（后台执行）。指定 `version_id` 时为该版本建立独立索引。

### `GET /chat/status?task_id=&version_id=`
查询索引状态：`idle` / `indexing` / `indexed` / `failed`。

### `POST /chat/ask`
基于笔记内容的 RAG 问答。

| 参数 | 说明 |
|---|---|
| `task_id` | 笔记任务 ID |
| `version_id` | 版本 ID（可选） |
| `question` | 问题 |
| `history` | 历史消息 `[{role, content}]` |
| `provider_id` / `model_name` / `reasoning_level` | LLM 配置 |
