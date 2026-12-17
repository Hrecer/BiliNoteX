export const TID_MODEL_PROVIDER_ADD_MODEL_BUTTON = 'model-provider-add-model'
export const TID_MODEL_PROVIDER_BASE_URL_INPUT = 'model-provider-base-url'
export const TID_MODEL_PROVIDER_MODEL_DELETE_BUTTON = 'model-provider-model-delete'
export const TID_MODEL_PROVIDER_MODEL_INPUT = 'model-provider-model'
export const TID_MODEL_PROVIDER_NAME_EDIT_BUTTON = 'model-provider-name-edit'
export const TID_MODEL_PROVIDER_NAME_INPUT = 'model-provider-name'
export const TID_MODEL_PROVIDER_API_KEY_INPUT = 'model-provider-api-key'
export const TID_MODEL_PROVIDER_API_FORMAT_ITEM = 'model-provider-api-format-item'
export const TID_MODEL_PROVIDER_API_FORMAT_TRIGGER = 'model-provider-api-format-trigger'

export function testId(prefix: string, suffix: string): string {
  return `${prefix}-${suffix}`
}
