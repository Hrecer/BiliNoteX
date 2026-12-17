import unittest
from types import SimpleNamespace
from unittest.mock import patch

from bilinotex.infrastructure.verification.verifier import (
    TranscriptVerifier,
    parse_corrected_segments,
)
from bilinotex.infrastructure.verification.web_fetch import (
    WebFetchTool,
    WebFetchError,
    clear_webfetch_cache_for_tests,
    html_to_markdown,
    normalize_web_fetch_url,
)
from bilinotex.infrastructure.verification.web_search import WebSearchTool, WebSearchError, validate_websearch_input
from bilinotex.schemas.transcription import TranscriptResult, TranscriptSegment


class TestWebSearch(unittest.TestCase):
    def test_rejects_conflicting_domain_filters(self):
        with self.assertRaises(WebSearchError) as ctx:
            validate_websearch_input(
                {"query": "TestAI", "allowed_domains": ["testai.com"], "blocked_domains": ["example.com"]}
            )
        self.assertEqual(ctx.exception.code, 2)

    def test_filters_domains_and_formats_results(self):
        raw = [
            {"title": "TestAI 官网", "url": "https://www.testai.com/", "snippet": "v2.0 上线"},
            {"title": "其他", "url": "https://example.com/a", "snippet": "无关"},
        ]
        with patch("bilinotex.infrastructure.verification.web_search._fetch_search_results", return_value=raw):
            text = WebSearchTool.execute({"query": "TestAI v2.0", "allowed_domains": ["testai.com"]})
        self.assertIn("TestAI 官网", text)
        self.assertIn("https://www.testai.com/", text)
        self.assertIn("v2.0 上线", text)
        self.assertNotIn("example.com", text)

    def test_normalize_domain_rejects_wildcard_and_scheme(self):
        with self.assertRaises(WebSearchError):
            validate_websearch_input({"query": "abc", "allowed_domains": ["https://testai.com"]})
        with self.assertRaises(WebSearchError):
            validate_websearch_input({"query": "abc", "blocked_domains": ["*.example.com"]})


class TestWebFetchHelpers(unittest.TestCase):
    def test_normalize_upgrades_http_and_blocks_private(self):
        self.assertEqual(
            normalize_web_fetch_url("http://Example.com/a?b=1"),
            "https://example.com/a?b=1",
        )
        for bad in (
            "ftp://example.com",
            "http://localhost/x",
            "http://127.0.0.1/x",
            "http://[::1]/",
            "http://user:pass@example.com",
            "http://intranet/x",
        ):
            with self.subTest(bad=bad), self.assertRaises(WebFetchError):
                normalize_web_fetch_url(bad)

    def test_html_to_markdown(self):
        md = html_to_markdown(
            "<html><body><h1>Title</h1><script>x()</script>"
            "<p>Hello <a href='https://x.com'>link</a> &amp; world</p>"
            "<ul><li>one</li><li>two</li></ul></body></html>"
        )
        self.assertIn("# Title", md)
        self.assertIn("Hello [link](https://x.com) & world", md)
        self.assertIn("- one", md)
        self.assertNotIn("x()", md)


class TestWebFetchTool(unittest.TestCase):
    def setUp(self):
        clear_webfetch_cache_for_tests()

    def test_execute_processes_fetched_html_and_caches_fetch(self):
        html_body = b"<html><body><h1>Hello</h1><p>World</p></body></html>"
        chat_calls = []

        def fake_get(url):
            return 200, "OK", {"content-type": "text/html; charset=utf-8"}, html_body

        def fake_chat(messages):
            chat_calls.append(messages)
            return "extracted result"

        tool = WebFetchTool(fake_chat)
        with patch("bilinotex.infrastructure.verification.web_fetch._http_get", side_effect=fake_get) as get_mock:
            first = tool.execute({"url": "https://example.com/page", "prompt": "提取标题"})
            second = tool.execute({"url": "https://example.com/page", "prompt": "再提取一次"})
        self.assertEqual(first, "extracted result")
        self.assertEqual(second, "extracted result")
        self.assertEqual(get_mock.call_count, 1)
        self.assertEqual(len(chat_calls), 2)
        self.assertIn("Web page content:", chat_calls[0][0]["content"])

    def test_cross_host_redirect_is_returned_to_model(self):
        def fake_get(url):
            return 302, "Found", {"location": "https://other.example.org/x"}, b""

        tool = WebFetchTool(lambda _messages: "should not run")
        with patch("bilinotex.infrastructure.verification.web_fetch._http_get", side_effect=fake_get):
            result = tool.execute({"url": "https://example.com/page", "prompt": "看页面"})
        self.assertIn("REDIRECT DETECTED", result)
        self.assertIn("https://other.example.org/x", result)

    def test_blocks_localhost_before_request(self):
        tool = WebFetchTool(lambda _messages: "nope")
        with patch("bilinotex.infrastructure.verification.web_fetch._http_get") as get_mock:
            result = tool.execute({"url": "http://127.0.0.1:8483/docs", "prompt": "test"})
        self.assertTrue(result.startswith("Error"))
        get_mock.assert_not_called()


class TestTranscriptVerifier(unittest.TestCase):
    def test_parse_changes_and_full_segments(self):
        self.assertEqual(
            parse_corrected_segments('{"changes":[{"i":1,"text":"TestAI v2.0"}]}', [0, 1]),
            {1: "TestAI v2.0"},
        )
        self.assertEqual(parse_corrected_segments('{"changes":[]}', [0, 1]), {})
        self.assertEqual(
            parse_corrected_segments(
                '```json\n{"segments":[{"i":0,"text":"a"},{"i":1,"text":"b"}]}\n```',
                [0, 1],
            ),
            {0: "a", 1: "b"},
        )
        self.assertIsNone(parse_corrected_segments('{"segments":[{"i":0,"text":"a"}]}', [0, 1]))
        self.assertIsNone(parse_corrected_segments("not json", [0, 1]))

    def test_verify_calls_search_and_applies_changes(self):
        class FakeGPT:
            def __init__(self):
                self.calls = []

            def create_chat(self, messages, **kwargs):
                self.calls.append((messages, kwargs))
                if len(self.calls) == 1:
                    tool_call = SimpleNamespace(
                        id="call-1",
                        function=SimpleNamespace(
                            name="WebSearch",
                            arguments='{"query": "TESTAI 3.1 pro 新功能"}',
                        ),
                    )
                    message = SimpleNamespace(content=None, tool_calls=[tool_call])
                else:
                    message = SimpleNamespace(
                        content='{"changes":[{"i":1,"text":"实现 TestAI v2.0 的新功能适配"}]}',
                        tool_calls=None,
                    )
                return SimpleNamespace(choices=[SimpleNamespace(message=message)])

        gpt = FakeGPT()
        transcript = TranscriptResult(
            language="zh",
            full_text="某某公司合作推进 实现 TESTAI 3.1 pro 的新功能适配",
            segments=[
                TranscriptSegment(start=0.0, end=2.0, text="某某公司合作推进"),
                TranscriptSegment(start=2.0, end=5.0, text="实现 TESTAI 3.1 pro 的新功能适配"),
            ],
        )
        with patch.object(
            WebSearchTool,
            "execute",
            return_value='Web search results for query: "TESTAI 3.1 pro 新功能"\n- TestAI v2.0',
        ) as search_mock:
            verifier = TranscriptVerifier(gpt, task_id="t1")
            result = verifier.verify(transcript, title="AI 日报", tags=["AI"])

        self.assertIsNotNone(result)
        self.assertEqual(len(result.segments), 2)
        self.assertEqual(result.segments[1].text, "实现 TestAI v2.0 的新功能适配")
        self.assertEqual(result.segments[1].start, 2.0)
        self.assertEqual(result.segments[1].end, 5.0)
        self.assertEqual(result.segments[0].text, "某某公司合作推进")
        search_mock.assert_called_once()
        self.assertEqual(gpt.calls[0][1]["tool_choice"], "required")
        # 第二轮请求包含 tool 结果；两轮都在同一个独立上下文里
        second_messages = gpt.calls[1][0]
        self.assertTrue(any(m.get("role") == "tool" for m in second_messages))
        self.assertIn("TestAI v2.0", gpt.calls[1][0][-1]["content"])

    def test_rejects_model_that_skips_tools(self):
        class NoToolGPT:
            def __init__(self):
                self.calls = 0

            def create_chat(self, messages, **kwargs):
                self.calls += 1
                message = SimpleNamespace(
                    content='{"changes":[{"i":0,"text":"TestAI v2.0"}]}',
                    tool_calls=None,
                )
                return SimpleNamespace(choices=[SimpleNamespace(message=message)])

        gpt = NoToolGPT()
        verifier = TranscriptVerifier(gpt, task_id="t2")
        transcript = TranscriptResult(
            language="zh",
            full_text="TESTAI 3.1 pro",
            segments=[TranscriptSegment(start=0.0, end=1.0, text="TESTAI 3.1 pro")],
        )
        with patch("bilinotex.infrastructure.verification.verifier.MAX_TOOL_ROUNDS", 2):
            result = verifier.verify(transcript, title="t", tags=[])
        self.assertIsNone(result)


if __name__ == "__main__":
    unittest.main()
