/* eslint-disable react-refresh/only-export-components -- shadcn/ui 标准模式：组件与 inputVariants/InputProps 同文件导出 */
import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '@/lib/utils';

const inputVariants = cva(
  'w-full min-w-0 border-2 border-edge bg-input text-foreground transition-colors outline-none file:inline-flex file:border-0 file:bg-transparent file:font-medium file:text-foreground placeholder:text-foreground-subtlest hover:border-edge focus-visible:border-edge focus-visible:bg-input-focused focus-visible:ring-0 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/20',
  {
    variants: {
      size: {
        xs: 'h-5 rounded-sm px-2 py-0.5 text-ui-base',
        sm: 'h-6 rounded-md px-2 py-0.5 text-ui-base/relaxed',
        default: 'h-7 rounded-md px-2 py-0.5 text-ui-base',
        lg: 'h-8 rounded-lg px-3 py-1.5 text-ui-base',
      },
    },
    defaultVariants: {
      size: 'default',
    },
  },
)

type InputVariantProps = VariantProps<typeof inputVariants>

interface InputProps extends Omit<React.ComponentProps<'input'>, 'size'>, InputVariantProps {
  htmlSize?: number
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, htmlSize, size = 'default', type, ...props },
  ref,
) {
  return (
    <input
      ref={ref}
      type={type}
      size={htmlSize}
      data-slot="input"
      className={cn(inputVariants({ size }), className)}
      {...props}
    />
  )
})

export { Input, inputVariants, type InputProps }
