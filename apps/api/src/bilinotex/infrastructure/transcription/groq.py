import os

from bilinotex.shared.timing import timeit
from bilinotex.schemas.transcription import TranscriptResult, TranscriptSegment
from bilinotex.infrastructure.transcription.base import Transcriber
from bilinotex.infrastructure.llm.client import build_openai_client
import ffmpeg
import tempfile
from dotenv import load_dotenv
from bilinotex.core.paths import ENV_PATH
load_dotenv(ENV_PATH)
MAX_SIZE_MB = 18
MAX_SIZE_BYTES = MAX_SIZE_MB * 1024 * 1024
def compress_audio(input_path: str, target_bitrate='64k') -> str:
    output_fd, output_path = tempfile.mkstemp(suffix=".mp3")  # 临时输出文件
    os.close(output_fd)  # 关闭文件描述符，ffmpeg 会用路径操作
    ffmpeg.input(input_path).output(output_path, audio_bitrate=target_bitrate).run(quiet=True, overwrite_output=True)
    return output_path

class GroqTranscriber(Transcriber):
    def __init__(self, api_key: str, base_url: str, model: str):
        self.model_name = model
        # 任务启动时快照配置，整段转写期间不受设置页改动影响
        self.client = build_openai_client(
            api_key=api_key,
            base_url=base_url,
            key_label="Groq 转写引擎的 API Key",
        )

    @timeit
    def transcript(self, file_path: str) -> TranscriptResult:
        file_size = os.path.getsize(file_path)
        temp_output = None
        if file_size > MAX_SIZE_BYTES:
            print(f"文件超过 {MAX_SIZE_MB}MB，开始压缩（当前 {round(file_size / (1024 * 1024), 2)}MB）...")
            temp_output = compress_audio(file_path)
            file_path = temp_output
            print(f"压缩完成，临时路径：{file_path}")

        try:
            filename = file_path
            with open(filename, "rb") as file:
                transcription = self.client.audio.transcriptions.create(
                    file=(filename, file.read()),
                    model=self.model_name,
                    response_format="verbose_json",
                )
                print(transcription.text)
            print(transcription)
            segments = []
            full_text = ""

            for seg in transcription.segments:
                text = seg.text.strip()
                full_text += text + " "
                segments.append(TranscriptSegment(
                    start=seg.start,
                    end=seg.end,
                    text=text
                ))

            return TranscriptResult(
                language=transcription.language,
                full_text=full_text.strip(),
                segments=segments,
                raw=transcription.to_dict()
            )
        finally:
            if temp_output:
                os.remove(temp_output)
