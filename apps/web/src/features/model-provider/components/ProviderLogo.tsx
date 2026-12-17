/* eslint-disable react-refresh/only-export-components -- 徽标组件与 shouldShowModelVisionBadge 判定函数同文件导出，拆分会改变现有引用 */
import { ImageIcon, PackageIcon } from 'lucide-react'
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

export function ProviderLogo({
  logo,
  className,
}: {
  logo?: { type: 'builtin'; key: string } | null
  className?: string
}) {
  if (!logo) {
    return <PackageIcon className={cn('shrink-0', className)} aria-hidden="true" />
  }
  return <PackageIcon className={cn('shrink-0', className)} aria-hidden="true" />
}

export function ModelInputCapabilityBadge({ className }: { className?: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span aria-label="支持图片输入" className={cn('provider-mini-badge', className)}>
          <ImageIcon className="size-3" aria-hidden="true" />
        </span>
      </TooltipTrigger>
      <TooltipContent>支持图片输入</TooltipContent>
    </Tooltip>
  )
}

export function shouldShowModelVisionBadge(
  modelId: string,
  supportsImage: boolean | undefined,
): boolean {
  if (supportsImage) return true
  return /(vision|vl|image|omni)/i.test(modelId)
}
