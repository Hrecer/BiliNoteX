import request from '@/lib/http'

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

export interface ChatSource {
  text: string
  source_type: 'markdown' | 'transcript'
  section_title?: string
  start_time?: number
  end_time?: number
}

export interface AskResponse {
  answer: string
  sources: ChatSource[]
}

export type IndexStatus = 'idle' | 'indexing' | 'indexed' | 'failed'

export interface ChatStatusResponse {
  indexed: boolean
  status: IndexStatus
}

export const indexTask = async (
  taskId: string,
  options?: { versionId?: string; markdown?: string },
): Promise<void> => {
  return await request.post('/chat/index', {
    task_id: taskId,
    version_id: options?.versionId,
    markdown: options?.markdown,
  })
}

export const askQuestion = async (
  data: {
    task_id: string
    version_id?: string
    markdown?: string
    question: string
    history: ChatMessage[]
    provider_id: string
    model_name: string
    reasoning_level?: string
  },
  options?: { signal?: AbortSignal },
): Promise<AskResponse> => {
  return await request.post('/chat/ask', data, { timeout: 60000, signal: options?.signal })
}

export const getChatStatus = async (taskId: string, versionId?: string): Promise<ChatStatusResponse> => {
  return await request.get(`/chat/status`, {
    params: versionId ? { task_id: taskId, version_id: versionId } : { task_id: taskId },
  })
}
