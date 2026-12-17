import re
from typing import List, Tuple


def extract_screenshot_timestamps(markdown: str) -> List[Tuple[str, int]]:
    # 模型常把标记包成斜体/加粗（如 *Screenshot-[00:06]*），整个匹配掉避免残留孤立星号
    pattern = r"\*{0,2}Screenshot-\s*(?:\[\s*(\d{1,2}):(\d{2})\s*\]|(\d{1,2}):(\d{2}))\*{0,2}"
    results: List[Tuple[str, int]] = []
    for match in re.finditer(pattern, markdown):
        mm = match.group(1) or match.group(3)
        ss = match.group(2) or match.group(4)
        total_seconds = int(mm) * 60 + int(ss)
        results.append((match.group(0), total_seconds))
    return results
