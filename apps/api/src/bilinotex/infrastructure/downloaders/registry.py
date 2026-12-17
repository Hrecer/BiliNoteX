"""平台 → 下载器注册表。

按需实例化：每个任务按需创建下载器实例，避免 import 时副作用。
"""
from bilinotex.infrastructure.downloaders.bilibili.downloader import BilibiliDownloader
from bilinotex.infrastructure.downloaders.douyin.downloader import DouyinDownloader
from bilinotex.infrastructure.downloaders.kuaishou.downloader import KuaiShouDownloader
from bilinotex.infrastructure.downloaders.local import LocalDownloader
from bilinotex.infrastructure.downloaders.youtube.downloader import YoutubeDownloader

_DOWNLOADER_CLASSES = {
    'youtube': YoutubeDownloader,
    'bilibili': BilibiliDownloader,
    'tiktok': DouyinDownloader,
    'kuaishou': KuaiShouDownloader,
    'douyin': DouyinDownloader,
    'local': LocalDownloader,
}


def get_downloader(platform: str):
    """按平台返回新的下载器实例；未知平台返回 None。"""
    downloader_cls = _DOWNLOADER_CLASSES.get(platform)
    return downloader_cls() if downloader_cls else None
