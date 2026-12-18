import React, { FC, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Pencil, SlidersHorizontal, TriangleAlert } from 'lucide-react'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'

import { useNavigate } from 'react-router-dom'
import { ResizablePanel, ResizablePanelGroup, ResizableHandle } from '@/components/ui/resizable'
import type { ImperativePanelGroupHandle } from 'react-resizable-panels'
import { useSystemHealthStore } from '@/stores/systemHealthStore'
import { useUiStateStore } from '@/stores/uiStateStore'
import PressPanelToggle from '@/components/PressPanelToggle'

interface IProps {
  NoteForm: React.ReactNode
  Preview: React.ReactNode
  History: (props: { collapsed: boolean; onToggle: () => void }) => React.ReactNode
}

const RAIL_WIDTH_PX = 56
const DEFAULT_LEFT = 24
const DEFAULT_HISTORY = 17
// 拖拽缩小的下限：左栏默认宽度的 70%，历史栏默认宽度的 80%；继续收起只能通过标题栏按钮
const DRAG_MIN_LEFT = Math.round(DEFAULT_LEFT * 0.7 * 10) / 10
const DRAG_MIN_HISTORY = Math.round(DEFAULT_HISTORY * 0.8 * 10) / 10
const MAX_LEFT = 36
const MAX_HISTORY = 30
const MIN_PREVIEW = 30

const HomeLayout: FC<IProps> = ({ NoteForm, Preview, History }) => {
  const navigate = useNavigate()
  const ffmpegAvailable = useSystemHealthStore(s => s.ffmpegAvailable)

  const frameRef = useRef<HTMLDivElement>(null)
  const groupRef = useRef<ImperativePanelGroupHandle>(null)
  // 布局宽度与收起态存入跨路由保留的 UI store，进入设置页再返回不会重置
  const leftCollapsed = useUiStateStore(s => s.leftCollapsed)
  const historyCollapsed = useUiStateStore(s => s.historyCollapsed)
  // react-resizable-panels 的尺寸以百分比计，收起条需要固定像素宽度，按容器宽度换算
  const [collapsedSize, setCollapsedSize] = useState(() => {
    const width = typeof window !== 'undefined' ? window.innerWidth : 1400
    return Math.min(9, Math.max(1, (RAIL_WIDTH_PX / Math.max(1, width)) * 100))
  })
  const [collapseAnimating, setCollapseAnimating] = useState(false)
  const animTimerRef = useRef<number | null>(null)
  const pendingLayoutRef = useRef<number[] | null>(null)
  const draggingRef = useRef(false)
  const prevLayoutStateRef = useRef({ leftCollapsed, historyCollapsed, collapsedSize })

  useEffect(() => {
    const el = frameRef.current
    if (!el) return
    const update = () => {
      const width = el.clientWidth
      if (width > 0) {
        const pct = (RAIL_WIDTH_PX / width) * 100
        setCollapsedSize(Math.min(9, Math.max(1, pct)))
      }
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    return () => {
      if (animTimerRef.current) window.clearTimeout(animTimerRef.current)
    }
  }, [])

  const playCollapseTransition = () => {
    setCollapseAnimating(true)
    if (animTimerRef.current) window.clearTimeout(animTimerRef.current)
    animTimerRef.current = window.setTimeout(() => setCollapseAnimating(false), 240)
  }

  // 挂载时恢复上次的布局（StrictMode 下会重复执行，重复应用同一目标布局即可）
  useLayoutEffect(() => {
    const group = groupRef.current
    if (!group) return
    const state = useUiStateStore.getState()
    const left = state.leftCollapsed ? collapsedSize : state.leftWidth
    const history = state.historyCollapsed ? collapsedSize : state.historyWidth
    group.setLayout([left, history, 100 - left - history])
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 仅挂载时恢复一次，后续变化由下方布局 effect 处理
  }, [])

  // 收起 / 展开时面板的最小宽度约束随状态切换，需在约束提交后再应用目标布局
  useLayoutEffect(() => {
    const group = groupRef.current
    if (!group) return
    const prev = prevLayoutStateRef.current
    const changed =
      prev.leftCollapsed !== leftCollapsed ||
      prev.historyCollapsed !== historyCollapsed ||
      prev.collapsedSize !== collapsedSize
    prevLayoutStateRef.current = { leftCollapsed, historyCollapsed, collapsedSize }
    if (!changed) return
    const pending = pendingLayoutRef.current
    if (pending) {
      pendingLayoutRef.current = null
      group.setLayout(pending)
      return
    }
    if (leftCollapsed || historyCollapsed) {
      const [left, history] = group.getLayout()
      const nextLeft = leftCollapsed ? collapsedSize : left
      const nextHistory = historyCollapsed ? collapsedSize : history
      group.setLayout([nextLeft, nextHistory, 100 - nextLeft - nextHistory])
    }
  }, [leftCollapsed, historyCollapsed, collapsedSize])

  // 只记录用户拖拽产生的宽度，避免恢复 / 收起 / 展开等程序化布局覆盖保存值
  const saveWidths = (layout: number[]) => {
    const [left, history] = layout
    const store = useUiStateStore.getState()
    if (left >= DRAG_MIN_LEFT) store.setPanelWidth('left', left)
    if (history >= DRAG_MIN_HISTORY) store.setPanelWidth('history', history)
  }

  const handleLayout = (layout: number[]) => {
    if (draggingRef.current) saveWidths(layout)
  }

  const handleDragging = (dragging: boolean) => {
    draggingRef.current = dragging
    if (!dragging) {
      const layout = groupRef.current?.getLayout()
      if (layout) saveWidths(layout)
    }
  }

  const toggleLeft = () => {
    const group = groupRef.current
    if (!group) return
    const [curLeft, curHistory] = group.getLayout()
    const store = useUiStateStore.getState()
    const nextCollapsed = !leftCollapsed
    playCollapseTransition()
    if (nextCollapsed) {
      if (curLeft >= DRAG_MIN_LEFT) store.setPanelWidth('left', curLeft)
      const history = historyCollapsed ? collapsedSize : curHistory
      pendingLayoutRef.current = [collapsedSize, history, 100 - collapsedSize - history]
    } else {
      const history = historyCollapsed ? collapsedSize : curHistory
      const maxLeft = Math.min(MAX_LEFT, 100 - history - MIN_PREVIEW)
      const left = Math.min(maxLeft, Math.max(DRAG_MIN_LEFT, store.leftWidth))
      pendingLayoutRef.current = [left, history, 100 - left - history]
    }
    store.setLeftCollapsed(nextCollapsed)
  }

  const toggleHistory = () => {
    const group = groupRef.current
    if (!group) return
    const [curLeft, curHistory] = group.getLayout()
    const store = useUiStateStore.getState()
    const nextCollapsed = !historyCollapsed
    playCollapseTransition()
    if (nextCollapsed) {
      if (curHistory >= DRAG_MIN_HISTORY) store.setPanelWidth('history', curHistory)
      const left = leftCollapsed ? collapsedSize : curLeft
      pendingLayoutRef.current = [left, collapsedSize, 100 - left - collapsedSize]
    } else {
      const left = leftCollapsed ? collapsedSize : curLeft
      const maxHistory = Math.min(MAX_HISTORY, 100 - left - MIN_PREVIEW)
      const history = Math.min(maxHistory, Math.max(DRAG_MIN_HISTORY, store.historyWidth))
      pendingLayoutRef.current = [left, history, 100 - left - history]
    }
    store.setHistoryCollapsed(nextCollapsed)
  }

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

      <div
        ref={frameRef}
        className="press-frame"
        data-collapse-animating={collapseAnimating ? 'true' : undefined}
      >
        <ResizablePanelGroup
          ref={groupRef}
          direction="horizontal"
          className="h-full w-full"
          onLayout={handleLayout}
        >
          {/* 左边表单 */}
          <ResizablePanel
            defaultSize={DEFAULT_LEFT}
            minSize={leftCollapsed ? collapsedSize : DRAG_MIN_LEFT}
            maxSize={MAX_LEFT}
          >
            <aside className="flex h-full flex-col overflow-hidden bg-blue-ink text-white">
              {leftCollapsed && (
                <div className="press-rail">
                  <div className="press-rail-head">
                    <span className="press-panel-icon">
                      <Pencil className="h-4 w-4" />
                    </span>
                  </div>
                  <div className="press-rail-body">
                    <PressPanelToggle collapsed onToggle={toggleLeft} title="新建笔记" />
                    <span className="press-rail-title">新建笔记</span>
                  </div>
                </div>
              )}
              <div
                className={
                  leftCollapsed
                    ? 'press-panel-collapsed-content flex min-h-0 flex-1 flex-col overflow-hidden'
                    : 'flex min-h-0 flex-1 flex-col overflow-hidden'
                }
              >
                <div className="press-panel-head is-navy">
                  <span className="press-panel-icon">
                    <Pencil className="h-4 w-4" />
                  </span>
                  <span className="press-panel-title">新建笔记</span>
                  <PressPanelToggle collapsed={false} onToggle={toggleLeft} title="新建笔记" />
                </div>
                <div className="flex min-h-0 flex-1 flex-col overflow-hidden">{NoteForm}</div>
              </div>
            </aside>
          </ResizablePanel>

          {/* 相邻面板收起时禁用对应分隔条，避免拖拽把它重新拉出收起态 */}
          <ResizableHandle
            disabled={leftCollapsed || historyCollapsed}
            onDragging={handleDragging}
          />

          {/* 中间历史 */}
          <ResizablePanel
            defaultSize={DEFAULT_HISTORY}
            minSize={historyCollapsed ? collapsedSize : DRAG_MIN_HISTORY}
            maxSize={MAX_HISTORY}
          >
            {History({ collapsed: historyCollapsed, onToggle: toggleHistory })}
          </ResizablePanel>

          <ResizableHandle disabled={historyCollapsed} onDragging={handleDragging} />

          {/* 右边预览 */}
          <ResizablePanel defaultSize={59} minSize={MIN_PREVIEW}>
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
