import importlib.util
import pathlib
import unittest


ROOT = pathlib.Path(__file__).resolve().parents[1]
MODULE_PATH = ROOT / "src" / "bilinotex" / "shared" / "note_helper.py"
spec = importlib.util.spec_from_file_location("note_helper", MODULE_PATH)
if spec is None or spec.loader is None:
    raise ImportError("note_helper module spec not found")
note_helper = importlib.util.module_from_spec(spec)
spec.loader.exec_module(note_helper)
replace_content_markers = note_helper.replace_content_markers
strip_content_markers = note_helper.strip_content_markers


class TestContentMarkers(unittest.TestCase):
    def test_bilibili_link_uses_query_timestamp(self):
        markdown = "## 章节 *Content-[00:03]"
        self.assertEqual(
            replace_content_markers(markdown, "BV1ocCXzeEaC", "bilibili"),
            "## 章节 [原片 @ 00:03](https://www.bilibili.com/video/BV1ocCXzeEaC?t=3)",
        )

    def test_bilibili_multi_part_and_wrapping_stars(self):
        markdown = "## 章节 *Content-[01:02]*"
        self.assertEqual(
            replace_content_markers(markdown, "BV1xx_p2", "bilibili"),
            "## 章节 [原片 @ 01:02](https://www.bilibili.com/video/BV1xx?p=2&t=62)",
        )

    def test_youtube_and_legacy_forms(self):
        self.assertEqual(
            replace_content_markers("## A Content-00:05", "abc", "youtube"),
            "## A [原片 @ 00:05](https://www.youtube.com/watch?v=abc&t=5s)",
        )

    def test_strip_leftover_markers(self):
        self.assertEqual(strip_content_markers("## 章节 *Content-[00:03]*"), "## 章节")


if __name__ == "__main__":
    unittest.main()
