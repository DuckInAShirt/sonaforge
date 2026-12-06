"""Abstract TTS inference backend interface (macOS MLX / Windows & Linux CUDA)."""

from abc import ABC, abstractmethod
from typing import Optional

import numpy as np


class BaseQwenTTSBackend(ABC):
    """Platform-specific Qwen3-TTS inference adapter."""

    name: str = "base"

    @abstractmethod
    def generate_custom_voice(
        self,
        text: str,
        speaker: str,
        language: str,
        instruct: str,
        seed: Optional[int] = None,
    ) -> tuple[np.ndarray, int]:
        """Synthesize speech using Qwen3-TTS CustomVoice."""

    @abstractmethod
    def generate_voice_design(
        self,
        text: str,
        language: str,
        instruct: str,
        seed: Optional[int] = None,
    ) -> tuple[np.ndarray, int]:
        """Synthesize speech using Qwen3-TTS VoiceDesign."""
