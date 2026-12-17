import request from '@/lib/http'

export interface TranscriberConfig {
  transcriber_type: string
  whisper_model_size: string
  available_types: { value: string; label: string }[]
  whisper_model_sizes: string[]
  groq_api_key_configured: boolean
  groq_base_url: string
  groq_model: string
  /** 内置模型映射：size → HF repo_id */
  whisper_builtin_models?: Record<string, string>
  /** 用户自定义模型映射：名称 → HF repo_id 或本地路径 */
  whisper_custom_models?: Record<string, string>
}

export const getTranscriberConfig = async (): Promise<TranscriberConfig> => {
  return await request.get('/transcriber_config')
}

export interface WhisperModelStatus {
  model_size: string
  downloaded: boolean
}

/** 查询所有 whisper 模型的本地就绪状态（含自定义模型） */
export const getTranscriberModelsStatus = async (): Promise<{ whisper: WhisperModelStatus[] }> => {
  return await request.get('/transcriber_models_status')
}

export const updateTranscriberConfig = async (data: {
  transcriber_type: string
  whisper_model_size?: string
  groq_api_key?: string
  groq_base_url?: string
  groq_model?: string
}) => {
  return await request.post('/transcriber_config', data)
}
