export type TaskStatus =
  | 'PENDING'
  | 'RUNNING'
  | 'PARSING'
  | 'DOWNLOADING'
  | 'TRANSCRIBING'
  | 'VERIFYING'
  | 'SUMMARIZING'
  | 'FORMATTING'
  | 'SAVING'
  | 'SUCCESS'
  | 'FAILED'
  | 'FAILD'

/** 后端透传的原始音视频元数据：字段不固定，只声明已知会被读取的字段 */
export interface AudioRawInfo {
  uploader?: string
  webpage_url?: string
  [key: string]: unknown
}

export interface AudioMeta {
  cover_url: string
  duration: number
  file_path: string
  platform: string
  raw_info: AudioRawInfo | null
  title: string
  video_id: string
}

export interface Segment {
  start: number
  end: number
  text: string
}

export interface Transcript {
  full_text: string
  language: string
  raw: unknown
  segments: Segment[]
}

export interface NoteMeta {
  provider_id?: string
  model_name?: string
  reasoning_level?: string
  style?: string
  quality?: string
  platform?: string
  video_url?: string
  format?: string[]
  extras?: string
  video_understanding?: boolean
  video_interval?: number
  grid_size?: number[]
  verify_transcript?: boolean
}

// 后端记录的本轮实际执行情况（与表单设置无关）
export interface RunVerifyInfo {
  status?: 'applied' | 'skipped' | 'cached' | 'disabled' | 'failed' | string
  changed_segments?: number
  total_segments?: number
  elapsed_seconds?: number
}

export interface RunInfo {
  transcript_source?: 'platform_subtitles' | 'audio_transcribe' | 'cache' | 'unknown' | string
  transcriber_type?: string | null
  transcriber_model_size?: string | null
  verify?: RunVerifyInfo
  elapsed_seconds?: number
}

export interface Markdown {
  ver_id: string
  content: string
  style: string
  model_name: string
  created_at: string
  meta?: NoteMeta
  run_info?: RunInfo
}

export interface Task {
  id: string
  markdown: string | Markdown[] // 兼容早期以字符串保存的笔记
  transcript: Transcript
  status: TaskStatus
  /** FAILED 时的失败原因（来自后端 task_status 返回） */
  message?: string
  audioMeta: AudioMeta
  createdAt: string
  platform: string
  run_info?: RunInfo
  formData: {
    video_url: string
    link?: boolean
    screenshot?: boolean
    platform: string
    quality: string
    style?: string
    model_name: string
    provider_id: string
    reasoning_level?: string
    task_id?: string
    format?: string[]
    extras?: string
    video_understanding?: boolean
    video_interval?: number
    grid_size?: number[]
    verify_transcript?: boolean
  }
}
