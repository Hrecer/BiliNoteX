export type ProviderApiType =
  | 'anthropic-messages'
  | 'openai-chat-completions'
  | 'openai-responses'
  | 'google-interactions'
  | 'google-generative-ai'

export interface ModelInputFormatData {
  supportsText?: boolean
  supportsImage?: boolean
  supportsVideo?: boolean
  supportsAudio?: boolean
  supportsPdf?: boolean
}

export interface ModelConfigObject {
  enabled?: boolean
  properties?: {
    contextWindow?: number
    inputFormat?: ModelInputFormatData
    outputFormat?: { supportsText?: boolean }
    supportsToolCall?: boolean
    requiresMfjsToolSchema?: boolean
  }
  optionSpecs?: {
    maxOutputTokens?: { max?: number; map?: string }
    reasoningLevel?: { values?: string[]; map?: string }
  }
}

export interface ProviderSettingsFormModel {
  kind: 'candidate' | 'personal' | 'builtin'
  modelId: string
  builtin: boolean
  personalConfig: ModelConfigObject
  config: ModelConfigObject
  hasPersonalConfig: boolean
  executable: boolean
  selectable: boolean
  useRecommendedConfig?: boolean
  inheritedConfig?: ModelConfigObject
  issues?: { message: string }[]
  defaultReasoningLevel?: string | null
  displayName?: string
  maxOutputMap?: Record<string, unknown>
}

export interface ProviderSettingsFormProvider {
  providerId: string
  enabled: boolean
  label: string
  config: {
    api?: { type?: ProviderApiType; baseUrl?: string; apiKey?: string }
    access?: { type: 'api-key' | 'zhipu-account' }
    logo?: { type: 'builtin'; key: string }
  }
  models: ProviderSettingsFormModel[]
}

export interface ModelConnectivityResult {
  success: boolean
  error: { code?: string; message: string }
}

export interface SavePersonalModelDraftInput {
  providerId: string
  originalModelId: string
  nextModelId: string
  personalConfig: ModelConfigObject
  useRecommendedConfig?: boolean
  basedOnRevision: number
}

export function getProviderFormLabel(provider: ProviderSettingsFormProvider): string {
  return provider.label || provider.providerId
}

export function getProviderFormApiKey(provider: ProviderSettingsFormProvider): string {
  return provider.config.api?.apiKey ?? ''
}
