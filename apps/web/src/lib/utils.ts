import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

// 主题里定义了自定义字号 token --text-ui-*（text-ui-base 等）。tailwind-merge 默认
// 不认识这些名字，会把 text-ui-* 误判为文字颜色，与 text-primary-foreground 等
// 颜色类冲突并把颜色类覆盖掉。注册进 text 主题组后按字号正确分组。
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ['ui-xl', 'ui-lg', 'ui-base', 'ui-caption', 'ui-sm', 'ui-xs'],
    },
  },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
