import request from '@/lib/http'
import toast from 'react-hot-toast'
import type { AudioMeta, Markdown, RunInfo, Transcript } from '@/types/note'

export interface GenerateNotePayload {
  video_url: string
  platform: string
  quality: string
  model_name: string
  provider_id: string
  reasoning_level?: string
  task_id?: string
  format?: string[]
  style?: string
  extras?: string
  video_understand?: boolean
  video_understanding?: boolean
  verify_transcript?: boolean
  video_interval?: number
  grid_size?: number[]
}

export interface GenerateNoteResponse {
  task_id: string
}

export const generateNote = async (
  data: GenerateNotePayload,
): Promise<GenerateNoteResponse | null> => {
  try {
    const response = await request.post<GenerateNoteResponse>('/generate_note', data)

    if (!response) {
      return null
    }
    toast.success('笔记生成任务已提交！')

    return response
  } catch (e: unknown) {
    console.error('❌ 请求出错', e)
    throw e // 抛出错误以便调用方处理
  }
}

export const delete_task = async ({
  video_id,
  platform,
}: {
  video_id: string
  platform: string
}) => {
  try {
    const data = {
      video_id,
      platform,
    }
    const res = await request.post('/delete_task', data)

    toast.success('任务已成功删除')
    return res
  } catch (e) {
    toast.error('请求异常，删除任务失败')
    console.error('❌ 删除任务失败:', e)
    throw e
  }
}

/** 任务成功时后端返回的生成结果 */
export interface TaskStatusResult {
  markdown: string | Markdown[]
  transcript: Transcript
  audio_meta: AudioMeta
  run_info?: RunInfo
}

export interface TaskStatusResponse {
  status: string
  message?: string
  task_id?: string
  result: TaskStatusResult
}

export const get_task_status = async (task_id: string): Promise<TaskStatusResponse> => {
  try {
    return await request.get<TaskStatusResponse>('/task_status/' + task_id)
  } catch (e) {
    console.error('❌ 请求出错', e)

    // 错误提示
    toast.error('笔记生成失败，请稍后重试')

    throw e // 抛出错误以便调用方处理
  }
}
