/* eslint-disable react-refresh/only-export-components -- metadata 是与布局组件同文件导出的页面常量，拆分会改变现有引用 */
import type { ReactNode, FC } from 'react'
import { Toaster } from 'react-hot-toast'
import { Check, X } from 'lucide-react'
import PressSpinner from '@/components/PressSpinner'

interface RootLayoutProps {
  children: ReactNode
}

export const metadata = {
  title: 'BiliNoteX',
  description: '通过视频链接结合大模型自动生成对应的笔记',
}

const ToastStamp = ({ tone }: { tone: 'success' | 'error' | 'loading' }) => (
  <span className={`press-toast-icon is-${tone}`} aria-hidden="true">
    {tone === 'success' ? (
      <Check strokeWidth={3.2} />
    ) : tone === 'error' ? (
      <X strokeWidth={3.2} />
    ) : (
      <PressSpinner accent="var(--yellow)" />
    )}
  </span>
)

const RootLayout: FC<RootLayoutProps> = ({ children }) => {
  return (
    <div className="h-full bg-paper font-sans text-ink">
      <Toaster
        position="top-center"
        gutter={10}
        toastOptions={{
          className: 'press-toast',
          success: {
            className: 'press-toast is-success',
            icon: <ToastStamp tone="success" />,
          },
          error: {
            className: 'press-toast is-error',
            icon: <ToastStamp tone="error" />,
          },
          loading: {
            className: 'press-toast is-loading',
            icon: <ToastStamp tone="loading" />,
          },
          blank: {
            className: 'press-toast',
          },
        }}
      />
      {children}
    </div>
  )
}

export default RootLayout
