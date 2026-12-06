"""macOS Apple Silicon MLX inference backend for Qwen3-TTS."""

from typing import Optional

import mlx.core as mx
import numpy as np
from mlx_audio.tts.utils import load_model

from ..config import CUSTOM_VOICE_MODEL_ID, VOICE_DESIGN_MODEL_ID
from .base import BaseQwenTTSBackend


class MLXQwenTTSBackend(BaseQwenTTSBackend):
    name = "mlx"

    def __init__(self):
        self._custom_model = None
        self._design_model = None
        self._sample_rate = 24000

    def _get_custom_model(self):
        if self._custom_model is None:
            print(f"[TTS-MLX] Loading CustomVoice model: {CUSTOM_VOICE_MODEL_ID} ...")
            self._custom_model = load_model(CUSTOM_VOICE_MODEL_ID)
            self._sample_rate = getattr(self._custom_model, "sample_rate", 24000)
            print(f"[TTS-MLX] CustomVoice ready (sr={self._sample_rate}Hz)")
        return self._custom_model

    def _get_design_model(self):
        if self._design_model is None:
            print(f"[TTS-MLX] Loading VoiceDesign model: {VOICE_DESIGN_MODEL_ID} ...")
            self._design_model = load_model(VOICE_DESIGN_MODEL_ID)
            self._sample_rate = getattr(self._design_model, "sample_rate", 24000)
            print(f"[TTS-MLX] VoiceDesign ready (sr={self._sample_rate}Hz)")
        return self._design_model

    def generate_custom_voice(
        self,
        text: str,
        speaker: str,
        language: str,
        instruct: str,
        seed: Optional[int] = None,
    ) -> tuple[np.ndarray, int]:
        if seed is not None:
            mx.random.seed(seed)
        model = self._get_custom_model()
        results = list(
            model.generate_custom_voice(
                text=text,
                speaker=speaker,
                language=language,
                instruct=instruct,
            )
        )
        chunks = [np.array(r.audio, dtype=np.float32).flatten() for r in results]
        wav = np.concatenate(chunks) if len(chunks) > 1 else chunks[0]
        sr = getattr(results[0], "sample_rate", None) or self._sample_rate
        return wav, sr

    def generate_voice_design(
        self,
        text: str,
        language: str,
        instruct: str,
        seed: Optional[int] = None,
    ) -> tuple[np.ndarray, int]:
        if seed is not None:
            mx.random.seed(seed)
        model = self._get_design_model()
        results = list(
            model.generate_voice_design(
                text=text,
                language=language,
                instruct=instruct,
            )
        )
        chunks = [np.array(r.audio, dtype=np.float32).flatten() for r in results]
        wav = np.concatenate(chunks) if len(chunks) > 1 else chunks[0]
        sr = getattr(results[0], "sample_rate", None) or self._sample_rate
        return wav, sr
