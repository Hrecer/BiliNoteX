import re


def prepend_source_link(markdown: str | None, source_url: str) -> str | None:
    """
    在笔记开头添加来源链接；若首个非空行已包含来源链接，则更新该行并避免重复。
    """
    if markdown is None:
        return None

    source = (source_url or "").strip()
    if not source:
        return markdown

    header = f"> 来源链接：{source}"
    lines = markdown.splitlines()
    first_non_empty_idx = None
    for idx, line in enumerate(lines):
        if line.strip():
            first_non_empty_idx = idx
            break

    if first_non_empty_idx is not None:
        first_line = lines[first_non_empty_idx].strip()
        if first_line.startswith("> 来源链接：") or first_line.startswith("来源链接："):
            lines[first_non_empty_idx] = header
            return "\n".join(lines)

    if markdown.strip():
        return f"{header}\n\n{markdown}"
    return header


def replace_content_markers(markdown: str, video_id: str, platform: str = 'bilibili') -> str:
    """
    替换 *Content-04:16*、Content-04:16、Content-[04:16]（含模型额外包裹的 * / **）
    为超链接，跳转到对应平台视频的时间位置
    """
    pattern = r"\*{0,2}Content-\s*(?:\[\s*(\d{1,2}):(\d{2})\s*\]|(\d{1,2}):(\d{2}))\*{0,2}"
    safe_video_id = (video_id or "").strip()

    def replacer(match):
        mm = match.group(1) or match.group(3)
        ss = match.group(2) or match.group(4)
        total_seconds = int(mm) * 60 + int(ss)

        if platform == 'bilibili':
            if "_p" in safe_video_id:
                base_id, part = safe_video_id.rsplit("_p", 1)
                url = f"https://www.bilibili.com/video/{base_id}?p={part}&t={total_seconds}"
            else:
                url = f"https://www.bilibili.com/video/{safe_video_id}?t={total_seconds}"
        elif platform == 'youtube':
            url = f"https://www.youtube.com/watch?v={safe_video_id}&t={total_seconds}s"
        elif platform == 'douyin':
            url = f"https://www.douyin.com/video/{safe_video_id}"
        else:
            return f"({mm}:{ss})"

        return f"[原片 @ {mm}:{ss}]({url})"

    return re.sub(pattern, replacer, markdown)


def strip_content_markers(markdown: str) -> str:
    """未启用「原片跳转」时，清理模型残留的 Content 时间标记。"""
    pattern = r"[ \t]*\*{0,2}Content-\s*(?:\[\s*(\d{1,2}):(\d{2})\s*\]|(\d{1,2}):(\d{2}))\*{0,2}"
    return re.sub(pattern, "", markdown)

