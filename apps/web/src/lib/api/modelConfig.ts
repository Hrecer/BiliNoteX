import request from '@/lib/http'

export interface ModelEntry {
  id: string
  name: string
  enabled: boolean
  reasoning_levels: string[]
  default_reasoning_level: string | null
  max_output_tokens: number | null
  reasoning_map: Record<string, unknown>
  max_output_map: Record<string, unknown>
  input_format?: {
    supportsText?: boolean
    supportsImage?: boolean
    supportsVideo?: boolean
    supportsAudio?: boolean
    supportsPdf?: boolean
  }
}

export interface ModelProvider {
  id: string
  name: string
  base_url: string
  api_key: string
  enabled?: boolean
  models: ModelEntry[]
}

export interface ModelProviderDefault {
  provider_id: string
  model_name: string
  reasoning_level: string | null
}

export interface ModelProviderConfig {
  providers: ModelProvider[]
  default: ModelProviderDefault | null
}

export const getModelConfig = async (): Promise<ModelProviderConfig> => {
  return await request.get('/model_config')
}

export const saveModelConfig = async (
  data: ModelProviderConfig,
): Promise<ModelProviderConfig> => {
  const saved = await request.put('/model_config', data)
  modelLabelCache = null
  return saved
}

interface ModelLabelCache {
  at: number
  labels: Record<string, string>
  providers: Record<string, string>
}

let modelLabelCache: ModelLabelCache | null = null
const MODEL_LABEL_CACHE_TTL = 60_000

const buildModelLabelMaps = (config: ModelProviderConfig) => {
  const labels: Record<string, string> = {}
  const providers: Record<string, string> = {}
  for (const provider of config.providers) {
    providers[provider.id] = provider.name?.trim() || provider.id
    for (const model of provider.models) {
      const label = model.name?.trim() || model.id
      labels[`${provider.id}::${model.id}`] = label
      if (!(model.id in labels)) labels[model.id] = label
    }
  }
  return { labels, providers }
}

const ensureModelLabelCache = async () => {
  if (!modelLabelCache || Date.now() - modelLabelCache.at > MODEL_LABEL_CACHE_TTL) {
    const config = await getModelConfig()
    modelLabelCache = { at: Date.now(), ...buildModelLabelMaps(config) }
  }
  return modelLabelCache
}

// 界面展示一律用「显示名称」，请求参数仍用模型 id；解析不到时回退 id
export const resolveModelDisplayName = async (
  modelId: string | null | undefined,
  providerId?: string | null,
): Promise<string> => {
  const id = (modelId || '').trim()
  if (!id) return ''
  try {
    const cache = await ensureModelLabelCache()
    const byProvider = providerId ? cache.labels[`${providerId}::${id}`] : undefined
    return byProvider || cache.labels[id] || id
  } catch {
    return id
  }
}

export const resolveProviderDisplayName = async (
  providerId: string | null | undefined,
): Promise<string> => {
  const id = (providerId || '').trim()
  if (!id) return ''
  try {
    const cache = await ensureModelLabelCache()
    return cache.providers[id] || id
  } catch {
    return id
  }
}

export const testModelConnection = async (data: {
  provider_id?: string
  model_name?: string
  base_url?: string
  api_key?: string
}) => {
  return await request.post('/model_config/test', data)
}

export interface SmartModelConfig {
  matched: boolean
  reasoning_levels: string[]
  default_reasoning_level: string | null
  max_output_tokens: number | null
  reasoning_map: Record<string, unknown>
  max_output_map: Record<string, unknown>
}

export const resolveModelSmartConfig = async (model_name: string): Promise<SmartModelConfig> => {
  return await request.post('/model_config/resolve', { model_name })
}