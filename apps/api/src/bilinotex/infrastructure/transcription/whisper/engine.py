from faster_whisper import WhisperModel

from bilinotex.shared.timing import timeit
from bilinotex.schemas.transcription import TranscriptSegment, TranscriptResult
from bilinotex.infrastructure.transcription.base import Transcriber
from bilinotex.infrastructure.transcription.whisper.registry import resolve_whisper_model
from bilinotex.core.config import is_cuda_available, is_torch_installed
from bilinotex.core.logging import get_logger
from bilinotex.core.paths import get_model_dir


logger=get_logger(__name__)

# 模型必须由用户自行下载到本地，这里 local_files_only=True 绝不联网自动下载：
#   - target 为本地目录 → 直接加载；
#   - target 为 HF repo_id → 只在 download_root 的 HF cache 中查找，
#     找不到直接报错（由就绪门禁在创建任务前拦截）。
class WhisperTranscriber(Transcriber):
    def __init__(
            self,
            model_size: str = "base",
            device: str = 'cpu',
            compute_type: str = None,
            cpu_threads: int = 1,
    ):
        if device == 'cpu' or device is None:
            self.device = 'cpu'
        else:
            self.device = "cuda" if self.is_cuda() else "cpu"
            if device == 'cuda' and self.device == 'cpu':
                print('没有 cuda 使用 cpu进行计算')

        self.compute_type = compute_type or ("float16" if self.device == "cuda" else "int8")
        self.model_size = model_size

        model_dir = get_model_dir("whisper")
        self.model = self._build_model(model_size, model_dir)

    def _build_model(self, model_size: str, model_dir: str) -> WhisperModel:
        # resolve 把模型名映射成可加载标识：内置 size→repo_id、自定义映射、
        # 直通的 repo_id 或本地路径。本地目录 os.path.isdir 直接加载；
        # repo_id 只读 download_root 下的本地 HF cache，local_files_only 禁止下载。
        target = resolve_whisper_model(model_size)
        return WhisperModel(
            model_size_or_path=target,
            device=self.device,
            compute_type=self.compute_type,
            download_root=model_dir,
            local_files_only=True,
        )
    @staticmethod
    def is_torch_installed() -> bool:
        try:
            import torch
            return True
        except ImportError:
            return False

    @staticmethod
    def is_cuda() -> bool:
        try:
            if is_cuda_available():
                print(" CUDA 可用，使用 GPU")
                return True
            elif is_torch_installed():
                print(" 只装了 torch，但没有 CUDA，用 CPU")
                return False
            else:
                print(" 还没有安装 torch，请先安装")
                return False

        except ImportError:
            return False

    @timeit
    def transcript(self, file_path: str) -> TranscriptResult:
        try:

            segments_raw, info = self.model.transcribe(file_path)

            segments = []
            full_text = ""

            for seg in segments_raw:
                text = seg.text.strip()
                full_text += text + " "
                segments.append(TranscriptSegment(
                    start=seg.start,
                    end=seg.end,
                    text=text
                ))

            result= TranscriptResult(
                language=info.language,
                full_text=full_text.strip(),
                segments=segments,
                raw=info
            )
            return result
        except Exception as e:
            logger.error(f"转写失败：{e}", exc_info=True)
            raise

