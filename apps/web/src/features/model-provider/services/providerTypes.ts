export type {
  ProviderApiType,
  ModelConfigObject,
  ProviderSettingsFormModel,
  ProviderSettingsFormProvider,
  ModelConnectivityResult,
  SavePersonalModelDraftInput,
} from '@/features/model-provider/types'

export interface ProviderConfigObject {
  api?: { type?: import('@/features/model-provider/types').ProviderApiType; baseUrl?: string; apiKey?: string }
  access?: { type: 'api-key' | 'zhipu-account' }
  logo?: { type: 'builtin'; key: string }
}

export interface ModelConfigResolution {
  config: import('@/features/model-provider/types').ModelConfigObject
  matched?: boolean
}
