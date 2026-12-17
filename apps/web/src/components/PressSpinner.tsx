import { cn } from '@/lib/utils'

/** 工业包装风格加载环：粗墨黑缺角环 + 缺口处的钴蓝方形印记。 */
const PressSpinner = ({
  className,
  accent = 'var(--blue)',
}: {
  className?: string
  accent?: string
}) => (
  <svg
    className={cn('press-spinner', className)}
    viewBox="0 0 48 48"
    fill="none"
    aria-hidden="true"
  >
    <circle
      cx="24"
      cy="24"
      r="18"
      stroke="currentColor"
      strokeWidth="6"
      pathLength="360"
      strokeDasharray="270 90"
    />
    <rect x="33.5" y="8" width="6.5" height="6.5" rx="1.2" fill={accent} />
  </svg>
)

export default PressSpinner
