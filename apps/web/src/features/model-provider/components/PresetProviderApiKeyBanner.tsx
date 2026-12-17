import { Button } from '@/features/model-provider/ui/compact-button'

export function PresetProviderApiKeyBanner({ onOpenApiKey }: { onOpenApiKey: () => void }) {
  return (
    <Button
      type="button"
      variant="link"
      size="sm"
      className="h-auto px-0 text-ui-sm text-foreground-subtle"
      onClick={onOpenApiKey}
    >
      获取 API Key
    </Button>
  )
}
