"use client"

import { useTaskStore } from "@/stores/taskStore"
import { useUiStateStore } from "@/stores/uiStateStore"
import { useEffect, useState, useRef } from "react"
import { cn } from "@/lib/utils"
import {ScrollArea} from "@/components/ui/scroll-area";

interface Segment {
  start: number
  end: number
  text: string
  speaker?: string
}

interface Task {
  transcript?: {
    segments?: Segment[]
  }
}

const TranscriptViewer = () => {
  const getCurrentTask = useTaskStore((state) => state.getCurrentTask)
  const currentTaskId = useTaskStore((state) => state.currentTaskId)
  const [task, setTask] = useState<Task | null>(null)
  const activeSegment = useUiStateStore((state) =>
    currentTaskId ? state.transcriptActiveByTask[currentTaskId] ?? null : null,
  )
  const setActiveSegment = useUiStateStore((state) => state.setTranscriptActive)
  const segmentRefs = useRef<(HTMLDivElement | null)[]>([])

  useEffect(() => {
    setTask(getCurrentTask())
  }, [currentTaskId, getCurrentTask])

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins}:${secs.toString().padStart(2, "0")}`
  }

  const handleSegmentClick = (index: number) => {
    if (currentTaskId) setActiveSegment(currentTaskId, index)
    // Here you could add functionality to play the audio from this segment
  }

  const segments = task?.transcript?.segments ?? []

  return (
      <div className="transcript-viewer flex h-full w-full flex-col overflow-hidden rounded-[20px] border border-line bg-card p-4">
        <h2 className="mb-3 text-sm font-black tracking-[0.06em] text-ink">转写结果</h2>
        {!segments.length ? (
            <div className="flex h-full items-center justify-center text-xs font-semibold text-ink-3">暂无转写内容</div>
        ) : (
            <>


            <div className="mb-3 grid grid-cols-[72px_1fr] gap-2 border-b border-line pb-2 text-[10px] font-extrabold tracking-[0.14em] text-ink-3">
                <div>时间</div>
                <div>内容</div>
              </div>
            <ScrollArea className="min-h-0 w-full flex-1">

              <div className="space-y-1 pr-3">
                {segments.map((segment, index) => (
                    <div
                        key={index}
                        ref={(el) => { segmentRefs.current[index] = el }}
                        className={cn(
                            "group grid grid-cols-[72px_1fr] gap-2 rounded-xl p-2 transition-colors hover:bg-yellow/15",
                            activeSegment === index && "bg-yellow/35",
                        )}
                        onClick={() => handleSegmentClick(index)}
                    >
                      <div className="flex items-center gap-1 text-[11px] font-bold text-blue-deep">
                        <button
                            className="invisible rounded-full p-0.5 text-blue hover:bg-blue/15 group-hover:visible"
                            onClick={(e) => {
                              e.stopPropagation()
                            }}
                        >
                        </button>
                        <span>{formatTime(segment.start)}</span>
                      </div>

                      <div className="text-[13px] font-medium leading-relaxed text-ink-2">
                        {segment.speaker && (
                            <span className="mr-2 rounded-md bg-blue px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                      {segment.speaker}
                    </span>
                        )}
                        {segment.text}
                      </div>
                    </div>
                ))}
              </div>
            </ScrollArea>

            </>
        )}


        {segments.length > 0 && (
            <div className="mt-4 flex justify-between border-t border-line pt-3 text-[11px] font-semibold text-ink-3">
              <span>共 {segments.length} 条片段</span>
              <span>总时长: {formatTime(segments[segments.length - 1]?.end || 0)}</span>
            </div>
        )}
      </div>
  )
}

export default TranscriptViewer
