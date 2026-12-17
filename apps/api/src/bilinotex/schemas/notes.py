from dataclasses import dataclass
from typing import Optional

from bilinotex.domain.audio import AudioDownloadResult
from bilinotex.schemas.transcription import TranscriptResult


@dataclass
class NoteResult:
    markdown: str                  # GPT 总结的 Markdown 内容
    transcript: TranscriptResult                # Whisper 转写结果
    audio_meta: AudioDownloadResult  # 音频下载的元信息（title、duration、封面等）
    # 本次实际执行情况：转录来源/引擎、搜索核实状态、总耗时，供前端元数据展示
    run_info: Optional[dict] = None