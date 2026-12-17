import React, { FC } from 'react'
import { Pencil, SlidersHorizontal, TriangleAlert } from 'lucide-react'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'

import { useNavigate } from 'react-router-dom'
import { ResizablePanel, ResizablePanelGroup, ResizableHandle } from '@/components/ui/resizable'
import { useSystemHealthStore } from '@/stores/systemHealthStore'

interface IProps {
  NoteForm: React.ReactNode
  Preview: React.ReactNode
  History: React.ReactNode
}

const HomeLayout: FC<IProps> = ({ NoteForm, Preview, History }) => {
  const navigate = useNavigate()
  const ffmpegAvailable = useSystemHealthStore(s => s.ffmpegAvailable)
  return (
    <div className="press-shell">
      <header className="press-topbar">
        <div className="press-brand">
          <span className="press-brand-name">BiliNoteX</span>
          <span className="press-brand-sub">视频笔记工作台</span>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => navigate('/settings')}
                  className="press-icon-btn ml-3"
                  aria-label="全局配置"
                >
                  <SlidersHorizontal className="h-4 w-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent>
                <span>全局配置</span>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
        {ffmpegAvailable === false && (
          <button
            type="button"
            onClick={() => navigate('/settings/monitor')}
            className="press-pill ml-auto !bg-transparent !text-destructive"
            title="未检测到 FFmpeg：请先安装，并将安装路径写入 .env 的 FFMPEG_BIN_PATH（点击查看部署监控）"
          >
            <TriangleAlert className="h-3.5 w-3.5" />
            未检测到 FFmpeg
          </button>
        )}
      </header>

      <div className="press-frame">
        <ResizablePanelGroup direction="horizontal" className="h-full w-full">
          {/* 左边表单 */}
          <ResizablePanel defaultSize={24} minSize={12} maxSize={36}>
            <aside className="flex h-full flex-col overflow-hidden bg-blue-ink text-white">
              <div className="press-panel-head is-navy">
                <span className="press-panel-icon">
                  <Pencil className="h-4 w-4" />
                </span>
                <span className="press-panel-title">新建笔记</span>
              </div>
              <div className="flex min-h-0 flex-1 flex-col overflow-hidden">{NoteForm}</div>
            </aside>
          </ResizablePanel>

          <ResizableHandle />

          {/* 中间历史 */}
          <ResizablePanel defaultSize={17} minSize={10} maxSize={30}>
            <div className="flex h-full">
              {/* 整块历史区域使用纸灰色 var(--paper)（设计语言基底色），顶部 56px 延续钴蓝标题条底色 */}
              <aside className="press-history-panel flex h-full min-w-0 flex-1 flex-col overflow-hidden border-l-2 border-edge">
                {History}
              </aside>
            </div>
          </ResizablePanel>

          <ResizableHandle />

          {/* 右边预览 */}
          <ResizablePanel defaultSize={59} minSize={30}>
            <main className="press-preview-panel flex h-full min-w-0 flex-1 flex-col overflow-hidden border-l-2 border-edge p-5">
              <div className="press-preview-canvas flex h-full min-h-0 flex-col overflow-hidden">
                {Preview}
              </div>
            </main>
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
    </div>
  )
}

export default HomeLayout
