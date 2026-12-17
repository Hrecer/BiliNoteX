from bilinotex.infrastructure.llm.base import GPT
from bilinotex.infrastructure.llm.provider import OpenAICompatibleProvider
from bilinotex.infrastructure.llm.universal import UniversalGPT
from bilinotex.schemas.model_config import ModelConfig


class GPTFactory:
    @staticmethod
    def from_config(config: ModelConfig) -> GPT:
        client = OpenAICompatibleProvider(api_key=config.api_key, base_url=config.base_url).get_client
        return UniversalGPT(
            client=client,
            model=config.model_name,
            reasoning_level=config.reasoning_level,
            reasoning_map=config.reasoning_map,
            max_output_tokens=config.max_output_tokens,
            max_output_map=config.max_output_map,
        )