"""Windows / Linux NVIDIA CUDA (PyTorch) inference backend for Qwen3-TTS.

Uses the official `qwen-tts` package (https://github.com/QwenLM/Qwen3-TTS).
Lazy-imported only when TTS_BACKEND=cuda or auto-detected on non-macOS systems.
"""

import os
from typing import Optional

import numpy as np
import torch
from qwen_tts import Qwen3TTSModel

from .base import BaseQwenTTSBackend

CUDA_CUSTOM_VOICE_MODEL_ID = os.getenv(
    "CUDA_CUSTOM_VOICE_MODEL_ID", "Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice"
)
CUDA_VOICE_DESIGN_MODEL_ID = os.getenv(
    "CUDA_VOICE_DESIGN_MODEL_ID", "Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign"
)


class CudaQwenTTSBackend(BaseQwenTTSBackend):
    name = "cuda"

    def __init__(self):
        self._custom_model = None
        self._design_model = None
        self._device = "cuda:0" if torch.cuda.is_available() else "cpu"
        self._dtype = torch.bfloat16 if torch.cuda.is_available() else torch.float32

    def _load(self, model_id: str):
        kwargs = {
            "device_map": self._device,
            "dtype": self._dtype,
        }
        try:
            import flash_attn  # noqa: F401
            kwargs["attn_implementation"] = "flash_attention_2"
        except ImportError:
            pass
        return Qwen3TTSModel.from_pretrained(model_id, **kwargs)

    def _get_custom_model(self):
        if self._custom_model is None:
            print(f"[TTS-CUDA] Loading CustomVoice ({self._device}): {CUDA_CUSTOM_VOICE_MODEL_ID} ...")
            self._custom_model = self._load(CUDA_CUSTOM_VOICE_MODEL_ID)
            print("[TTS-CUDA] CustomVoice ready")
        return self._custom_model

    def _get_design_model(self):
        if self._design_model is None:
            print(f"[TTS-CUDA] Loading VoiceDesign ({self._device}): {CUDA_VOICE_DESIGN_MODEL_ID} ...")
            self._design_model = self._load(CUDA_VOICE_DESIGN_MODEL_ID)
            print("[TTS-CUDA] VoiceDesign ready")
        return self._design_model

    def _seed(self, seed: Optional[int]) -> None:
        if seed is None:
            return
        torch.manual_seed(seed)
        if torch.cuda.is_available():
            torch.cuda.manual_seed_all(seed)

    def generate_custom_voice(
        self,
        text: str,
        speaker: str,
        language: str,
        instruct: str,
        seed: Optional[int] = None,
    ) -> tuple[np.ndarray, int]:
        self._seed(seed)
        model = self._get_custom_model()
        wavs, sr = model.generate_custom_voice(
            text=text,
            speaker=speaker,
            language=language,
            instruct=instruct,
        )
        wav = np.asarray(wavs[0], dtype=np.float32).flatten()
        return wav, int(sr)

    def generate_voice_design(
        self,
        text: str,
        language: str,
        instruct: str,
        seed: Optional[int] = None,
    ) -> tuple[np.ndarray, int]:
        self._seed(seed)
        model = self._get_design_model()
        wavs, sr = model.generate_voice_design(
            text=text,
            language=language,
            instruct=instruct,
        )
        wav = np.asarray(wavs[0], dtype=np.float32).flatten()
        return wav, int(sr)
