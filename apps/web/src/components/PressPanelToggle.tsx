import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

interface PressPanelToggleProps {
  collapsed: boolean
  onToggle: () => void
  title: string
  className?: string
}

function PressPanelToggle({ collapsed, onToggle, title, className }: PressPanelToggleProps) {
  const label = collapsed ? `展开${title}` : `收起${title}`
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={onToggle}
          aria-label={label}
          aria-expanded={!collapsed}
          className={cn('press-panel-toggle', className)}
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom" sideOffset={6}>
        <span>{label}</span>
      </TooltipContent>
    </Tooltip>
  )
}

export default PressPanelToggle
