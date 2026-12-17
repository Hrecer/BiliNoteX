import datetime
import json
import os
import re
from typing import Union, Optional
from urllib.parse import quote, urlencode

import httpx
import requests
from pydantic import BaseModel

from bilinotex.infrastructure.downloaders.base import Downloader
from bilinotex.infrastructure.downloaders.douyin.abogus import ABogus
from bilinotex.shared.enums.download_quality import DownloadQuality
from bilinotex.domain.audio import AudioDownloadResult
from bilinotex.infrastructure.storage.cookies import CookieConfigManager
from bilinotex.core.paths import get_data_dir
from dotenv import load_dotenv
from bilinotex.core.paths import ENV_PATH

load_dotenv(ENV_PATH)
DOUYIN_DOMAIN = "https://www.douyin.com"

cfm=CookieConfigManager()
def get_timestamp(unit: str = "milli"):
    """
    根据给定的单位获取当前时间 (Get the current time based on the given unit)

    Args:
        unit (str): 时间单位，可以是 "milli"、"sec"、"min" 等
            (The time unit, which can be "milli", "sec", "min", etc.)

    Returns:
        int: 根据给定单位的当前时间 (The current time based on the given unit)
    """

    now = datetime.datetime.utcnow() - datetime.datetime(1970, 1, 1)
    if unit == "milli":
        return int(now.total_seconds() * 1000)
    elif unit == "sec":
        return int(now.total_seconds())
    elif unit == "min":
        return int(now.total_seconds() / 60)
    else:
        raise ValueError("Unsupported time unit")

class DouyinConfig:
    HEADERS = {
        "Accept-Language": "zh-CN,zh;q=0.8,zh-TW;q=0.7,zh-HK;q=0.5,en-US;q=0.3,en;q=0.2",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/90.0.4430.212 Safari/537.36",
        "Referer": "https://www.douyin.com/",
        "Cookie": None
    }

    PROXIES = {
        "http": None,
        "https": None,
    }

class BaseRequestModel(BaseModel):
    device_platform: str = "webapp"
    aid: str = "6383"
    channel: str = "channel_pc_web"
    pc_client_type: int = 1
    version_code: str = "290100"
    version_name: str = "29.1.0"
    cookie_enabled: str = "true"
    screen_width: int = 1920
    screen_height: int = 1080
    browser_language: str = "zh-CN"
    browser_platform: str = "Win32"
    browser_name: str = "Chrome"
    browser_version: str = "130.0.0.0"
    browser_online: str = "true"
    engine_name: str = "Blink"
    engine_version: str = "130.0.0.0"
    os_name: str = "Windows"
    os_version: str = "10"
    cpu_core_num: int = 12
    device_memory: int = 8
    platform: str = "PC"
    downlink: str = "10"
    effective_type: str = "4g"
    from_user_page: str = "1"
    locate_query: str = "false"
    need_time_list: str = "1"
    pc_libra_divert: str = "Windows"
    publish_video_strategy_type: str = "2"
    round_trip_time: str = "0"
    show_live_replay_strategy: str = "1"
    time_list_query: str = "0"
    whale_cut_token: str = ""
    update_version_code: str = "170400"


class DouyinDownloader(Downloader):
    def __init__(self, cookie=None):
        super().__init__()
        self.headers_config = DouyinConfig.HEADERS.copy()
        self.headers_config["Cookie"] = cfm.get('douyin')
        self.proxies_config = DouyinConfig.PROXIES.copy()

    @staticmethod
    def find_url(string: str) -> list:
        url = re.findall(r'http[s]?://(?:[a-zA-Z]|[0-9]|[$-_@.&+]|[!*\(\),]|(?:%[0-9a-fA-F][0-9a-fA-F]))+', string)
        return url

    def extract_video_id(self, url: str) -> str:
        video_url = self.find_url(url)

        if len(video_url):
            video_url = video_url[0]
            try:
                response = requests.head(video_url, allow_redirects=True)
                url = response.url
            except Exception as e:
                return ""
        patterns = [
            r'video/(\d+)',
            r'aweme_id=(\d+)',
        ]
        for pattern in patterns:
            match = re.search(pattern, url)
            if match:
                return match.group(1)
        return ""

    def fetch_video_info(self, video_url: str) -> json:
        try:

            aweme_id = self.extract_video_id(video_url)
            kwargs = self.headers_config
            print("@kwargs:", kwargs)
            base_params = BaseRequestModel().model_dump()

            base_params["aweme_id"] = aweme_id
            bogus = ABogus()
            ab_value = bogus.get_value(base_params)
            a_bogus = quote(ab_value, safe='')
            print("@a_bogus:", a_bogus)
            print(base_params)
            query_str = urlencode(base_params)
            full_url = f"{DOUYIN_DOMAIN}/aweme/v1/web/aweme/detail/?{query_str}&a_bogus={a_bogus}"

            print("Request URL:", full_url)

            response = requests.get(full_url, headers=kwargs)

            print("Response JSON:", response.content)
            return response.json()
        except Exception as e:
            print("请求失败:", e)
            raise ValueError("请求失败:", e)
        # print(kwargs)

    def download(
            self,
            video_url: str,
            output_dir: Union[str, None] = None,
            quality: DownloadQuality = "fast",
            need_video: Optional[bool] = False
    ) -> AudioDownloadResult:
        try:
            print(
                f"正在下载视频: {video_url}，保存路径: {output_dir}，质量: {quality}"
            )
            if output_dir is None:
                output_dir = get_data_dir()
            if not output_dir:
                output_dir = self.cache_data
            os.makedirs(output_dir, exist_ok=True)

            output_path = os.path.join(output_dir, "%(id)s.%(ext)s")

            video_data = self.fetch_video_info(video_url)
            output_path = output_path % {
                "id": video_data['aweme_detail']['aweme_id'],
                "ext": "mp3",
            }
            url = video_data['aweme_detail']['music']['play_url']['uri']
            # 下载音频
            audio_data = requests.get(url)
            with open(output_path, 'wb') as f:
                f.write(audio_data.content)
            print(url)
            tags = []
            for tag in video_data['aweme_detail']['video_tag']:
                if tag['tag_name']:
                    tags.append(tag['tag_name'])

            return AudioDownloadResult(
                file_path=output_path,
                title=video_data['aweme_detail']['item_title'],
                duration=video_data['aweme_detail']['video']['duration'],
                cover_url=video_data['aweme_detail']['video']['cover_original_scale']['url_list'][0] if
                video_data['aweme_detail']['video']['cover'] else video_data['video']['big_thumbs']['img_url'],
                platform="douyin",
                video_id=video_data['aweme_detail']['aweme_id'],
                raw_info={
                    'tags': video_data['aweme_detail']['caption'] + ''.join(tags),
                },
                video_path=None  # ❗音频下载不包含视频路径
            )
        except Exception as e:
            raise e

    def download_video(self, video_url: str, output_dir: Union[str, None] = None) -> str:

        try:

            if output_dir is None:
                output_dir = get_data_dir()
            if not output_dir:
                output_dir = self.cache_data
            os.makedirs(output_dir, exist_ok=True)

            video_id = self.extract_video_id(video_url)
            video_path = os.path.join(output_dir, f"{video_id}.mp4")
            if os.path.exists(video_path):
                return video_path

            output_path = os.path.join(output_dir, "%(id)s.%(ext)s")

            video_data = self.fetch_video_info(video_url)
            output_path = output_path % {
                "id": video_data['aweme_detail']['aweme_id'],
                "ext": "mp4",
            }

            url=video_data['aweme_detail']['video']['download_addr']['url_list'][0]
            _data = requests.get(url,allow_redirects=True,headers=self.headers_config)

            with open(output_path, 'wb') as f:
                f.write(_data.content)

            return output_path
        except Exception as e:
            print("请求失败:", e)
            raise ValueError("请求失败:", e)
