"""
后台单线程配音任务队列：
由于 MLX Metal GPU 推理适合串行执行以最大化吞吐与稳定显存占用，
通过持久化状态 + 后台队列实现按章按需异步配音与实时进度回报。
"""

import queue
import threading
import traceback

from . import database as db
from .config import DEFAULT_GENRE, get_bgm_path
from .director import analyze_chapter
from .tts_engine import ChapterCancelledError, tts_engine


class ChapterWorker:
    def __init__(self):
        self._queue: queue.Queue[int] = queue.Queue()
        self._queued_ids: set[int] = set()
        self._cancelled_ids: set[int] = set()
        self._lock = threading.Lock()
        self._thread = threading.Thread(target=self._run_loop, daemon=True, name="tts-worker")
        self._started = False

    def start(self):
        with self._lock:
            if not self._started:
                self._thread.start()
                self._started = True

    def enqueue(self, chapter_id: int) -> bool:
        self.start()
        with self._lock:
            self._cancelled_ids.discard(chapter_id)
            if chapter_id in self._queued_ids:
                return False
            self._queued_ids.add(chapter_id)
        db.update_chapter_status(chapter_id, status="analyzing", progress=5, error_message="")
        self._queue.put(chapter_id)
        return True

    def cancel(self, chapter_id: int) -> bool:
        """取消排队中或正在配音的章节，立即释放给下一本优先配音。"""
        with self._lock:
            self._cancelled_ids.add(chapter_id)
            self._queued_ids.discard(chapter_id)
        db.update_chapter_status(chapter_id, status="pending", progress=0, error_message="")
        return True

    def is_cancelled(self, chapter_id: int) -> bool:
        with self._lock:
            return chapter_id in self._cancelled_ids

    def process_chapter_sync(self, chapter_id: int):
        """同步执行单章完整流水线（可用于队列线程或独立测试脚本）。"""
        if self.is_cancelled(chapter_id):
            return
        chapter = db.get_chapter(chapter_id)
        if not chapter:
            raise ValueError(f"章节不存在: {chapter_id}")

        try:
            db.update_chapter_status(chapter_id, status="analyzing", progress=10, error_message="")
            bgm_mood, script_lines = analyze_chapter(
                book_id=chapter["book_id"],
                chapter_id=chapter_id,
                chapter_title=chapter["title"],
                content=chapter["content"],
            )
            if self.is_cancelled(chapter_id):
                raise ChapterCancelledError("用户取消了本章配音")

            db.update_chapter_status(
                chapter_id,
                status="synthesizing",
                progress=20,
                bgm_mood=bgm_mood,
            )

            book = db.get_book(chapter["book_id"])
            book_genre = (book.get("genre") if book else None) or DEFAULT_GENRE
            settings = db.get_app_settings()
            line_timings: list[tuple[int, int]] = []
            enable_bgm = bool(settings.get("enable_bgm", True))
            mp3_path, duration_sec = tts_engine.synthesize_chapter(
                book_id=chapter["book_id"],
                chapter_id=chapter_id,
                script_lines=script_lines,
                on_progress=lambda pct: (
                    None
                    if self.is_cancelled(chapter_id)
                    else db.update_chapter_status(chapter_id, status="synthesizing", progress=pct)
                ),
                bgm_path=get_bgm_path(bgm_mood, genre=book_genre) if enable_bgm else None,
                bgm_mood=bgm_mood,
                enable_bgm=enable_bgm,
                bgm_volume=float(settings.get("bgm_volume", 0.24)),
                book_title=book["title"] if book else "",
                brand_name=str(settings.get("brand_name", "惊木书苑")),
                enable_intro=bool(settings.get("enable_intro_watermark", True)),
                genre=book_genre,
                timings_out=line_timings,
                should_cancel=lambda: self.is_cancelled(chapter_id),
            )
            if self.is_cancelled(chapter_id):
                raise ChapterCancelledError("用户取消了本章配音")

            db.update_script_line_timings(chapter_id, line_timings)

            db.update_chapter_status(
                chapter_id,
                status="ready",
                progress=100,
                bgm_mood=bgm_mood,
                audio_path=str(mp3_path),
                duration_sec=duration_sec,
                error_message="",
            )
        except ChapterCancelledError:
            print(f"[Worker] Chapter {chapter_id} cancelled cleanly by user.")
            db.update_chapter_status(chapter_id, status="pending", progress=0, error_message="")
        except Exception as e:
            traceback.print_exc()
            db.update_chapter_status(
                chapter_id,
                status="failed",
                progress=0,
                error_message=str(e),
            )
            raise

    def _run_loop(self):
        while True:
            chapter_id = self._queue.get()
            try:
                if not self.is_cancelled(chapter_id):
                    self.process_chapter_sync(chapter_id)
            except Exception:
                pass
            finally:
                with self._lock:
                    self._queued_ids.discard(chapter_id)
                    self._cancelled_ids.discard(chapter_id)
                self._queue.task_done()


chapter_worker = ChapterWorker()
