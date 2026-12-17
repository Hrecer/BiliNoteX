import { useState } from 'react'
import { ExternalLink } from 'lucide-react'
import type { AudioMeta } from '@/stores/taskStore'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

interface VideoBannerProps {
  audioMeta?: AudioMeta
  videoUrl?: string
}

/** 平台 label 映射 */
const platformLabel: Record<string, string> = {
  bilibili: '哔哩哔哩',
  youtube: 'YouTube',
  douyin: '抖音',
  kuaishou: '快手',
  xiaohongshu: '小红书',
  local: '本地视频',
}

export default function VideoBanner({ audioMeta, videoUrl }: VideoBannerProps) {
  const [failedCover, setFailedCover] = useState<string | null>(null)
  if (!audioMeta) return null

  const rawCover = audioMeta.cover_url
  // 通过后端代理加载封面，避免跨域/Referrer 限制
  const apiBase = String(import.meta.env.VITE_API_BASE_URL || 'api').replace(/\/$/, '')
  const coverUrl = rawCover
    ? `${apiBase}/image_proxy?url=${encodeURIComponent(rawCover)}`
    : ''
  const coverSrc = coverUrl && failedCover !== coverUrl ? coverUrl : '/placeholder.svg'
  const title = audioMeta.title
  const uploader = audioMeta.raw_info?.uploader || ''
  const platform = platformLabel[audioMeta.platform] || audioMeta.platform || ''
  const originalUrl = videoUrl || audioMeta.raw_info?.webpage_url || ''

  return (
    <div className="press-yellow-surface relative mb-5 overflow-hidden rounded-[20px] bg-yellow">
      <span className="pointer-events-none absolute -right-10 -top-16 h-44 w-44 rounded-full border-[26px] border-ink/10" />

      {/* 内容层 */}
      <div className="relative flex items-center gap-4 px-4 py-4 sm:px-5">
        {/* 封面缩略图（加载失败或无封面时回退到主题占位图） */}
        <img
          src={coverSrc}
          alt={title}
          referrerPolicy="no-referrer"
          onError={() => {
            if (coverUrl && failedCover !== coverUrl) setFailedCover(coverUrl)
          }}
          className="h-16 w-28 shrink-0 rounded-[12px] border border-line object-cover"
        />

        {/* 文字信息 */}
        <div className="min-w-0 flex-1">
          <Tooltip>
            <TooltipTrigger asChild>
              <h2 className="truncate text-base font-black text-ink">{title}</h2>
            </TooltipTrigger>
            <TooltipContent className="max-w-xs break-words">{title}</TooltipContent>
          </Tooltip>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs font-semibold text-ink/65">
            {uploader && <span>{uploader}</span>}
            {uploader && platform && <span className="text-ink/35">·</span>}
            {platform && (
              <span className="rounded-md bg-ink px-2 py-0.5 text-[10px] font-extrabold tracking-[0.08em] text-yellow">
                {platform}
              </span>
            )}
          </div>
        </div>

        {/* 跳转原视频 */}
        {originalUrl && (
          <a
            href={originalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="press-btn is-dark !h-9 shrink-0 !px-4 !text-xs"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>原视频</span>
          </a>
        )}
      </div>
    </div>
  )
}
