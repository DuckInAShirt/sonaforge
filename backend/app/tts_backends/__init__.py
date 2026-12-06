"""Factory for selecting the appropriate local Qwen3-TTS inference backend."""

import os
import platform

from .base import BaseQwenTTSBackend


def create_tts_backend() -> BaseQwenTTSBackend:
    """Select TTS backend based on TTS_BACKEND env var or host platform.

    - TTS_BACKEND=mlx  -> macOS Apple Silicon (mlx-audio)
    - TTS_BACKEND=cuda -> Windows / Linux NVIDIA CUDA (qwen-tts PyTorch)
    - TTS_BACKEND=auto -> macOS arm64 uses mlx, otherwise cuda
    """
    choice = (os.getenv("TTS_BACKEND", "auto") or "auto").strip().lower()
    if choice == "auto":
        is_apple_silicon = platform.system() == "Darwin" and platform.machine().lower() in ("arm64", "aarch64")
        choice = "mlx" if is_apple_silicon else "cuda"

    if choice == "mlx":
        from .mlx_backend import MLXQwenTTSBackend
        return MLXQwenTTSBackend()
    if choice == "cuda":
        from .cuda_backend import CudaQwenTTSBackend
        return CudaQwenTTSBackend()

    raise ValueError(f"Unsupported TTS_BACKEND={choice!r}. Expected 'auto', 'mlx', or 'cuda'.")
