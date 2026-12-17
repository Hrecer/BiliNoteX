import { resolveModelConfigService } from '@/features/model-provider/services/modelConfigResolver'

export function useServices() {
  return {
    providerSettingsService: {
      resolveModelConfig: resolveModelConfigService,
    },
  }
}
