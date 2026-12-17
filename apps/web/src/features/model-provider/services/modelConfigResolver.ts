import type { ModelConfigObject } from '@/features/model-provider/types'

type Resolver = (modelId: string) => Promise<{
  config: ModelConfigObject
  matched: boolean
}>

let resolver: Resolver | null = null

export function setModelConfigResolver(next: Resolver | null) {
  resolver = next
}

export async function resolveModelConfigService({
  modelId,
}: {
  providerId?: string
  originalModelId?: string
  modelId: string
  personalConfig?: ModelConfigObject
}): Promise<{ config: ModelConfigObject; matched: boolean }> {
  if (!resolver) return { config: {}, matched: false }
  try {
    return await resolver(modelId)
  } catch {
    return { config: {}, matched: false }
  }
}
