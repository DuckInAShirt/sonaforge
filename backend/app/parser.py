"""
电子书解析与智能分章模块：
- 支持 TXT（自动编码检测 + 智能中文分章）
- 支持 EPUB（深度解析层级 TOC 还原完整“卷名 · 章节名”，自动过滤主目录/广告/版权/返回目录等非正文页）
"""

import math
import re
from pathlib import Path
from typing import Tuple

import ebooklib
from bs4 import BeautifulSoup
from ebooklib import epub

# 两级智能切章黄金阈值：6,000 字以下保持原章，超过则先还原真子标题，仍超长再按 ~3,800 字均匀软切
MAX_CHAPTER_CHARS = 6000
TARGET_SPLIT_CHARS = 3800

# 常见中英文小说章节标题正则
CHAPTER_PATTERN = re.compile(
    r"^\s*("
    r"第[零一二三四五六七八九十百千万两0-9]+[章节回集卷部篇][^\n]{0,40}"
    r"|楔子[^\n]{0,30}"
    r"|序章[^\n]{0,30}"
    r"|引子[^\n]{0,30}"
    r"|尾声[^\n]{0,30}"
    r"|番外[^\n]{0,30}"
    r"|Chapter\s+[0-9IVXivx]+[^\n]{0,50}"
    r")\s*$",
    re.MULTILINE,
)

# EPUB 非正文/广告/目录页过滤关键词
JUNK_TITLE_KEYWORDS = ("主目录", "目录", "封面", "版权", "扉页", "致谢", "内容简介", "作者简介", "书名页")
JUNK_BODY_KEYWORDS = ("微信公众号", "扫码关注", "严选电子书", "仅供个人学习之用", "返回主目录")


def _decode_bytes(raw: bytes) -> str:
    for enc in ("utf-8-sig", "utf-8", "gb18030", "gbk", "utf-16"):
        try:
            return raw.decode(enc)
        except UnicodeDecodeError:
            continue
    return raw.decode("utf-8", errors="ignore")


def _clean_text(text: str) -> str:
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def _fallback_split(text: str, max_chars: int = 3000) -> list[dict[str, str]]:
    """当 TXT 没有标准章节标题时，按段落智能切分为每章约 3000 字。"""
    paragraphs = [p.strip() for p in text.split("\n") if p.strip()]
    chapters: list[dict[str, str]] = []
    buf: list[str] = []
    buf_len = 0
    idx = 1

    for p in paragraphs:
        if buf and buf_len + len(p) > max_chars:
            chapters.append({"title": f"第{idx}节", "content": "\n".join(buf)})
            idx += 1
            buf = [p]
            buf_len = len(p)
        else:
            buf.append(p)
            buf_len += len(p)

    if buf:
        chapters.append({"title": f"第{idx}节", "content": "\n".join(buf)})
    return chapters


def parse_txt(file_path: Path, default_title: str) -> Tuple[str, str, list[dict[str, str]]]:
    text = _clean_text(_decode_bytes(file_path.read_bytes()))
    matches = list(CHAPTER_PATTERN.finditer(text))

    chapters: list[dict[str, str]] = []
    if matches:
        preamble = text[: matches[0].start()].strip()
        if len(preamble) >= 100:
            chapters.append({"title": "序言", "content": preamble})

        for i, m in enumerate(matches):
            ch_title = m.group(1).strip()
            start = m.end()
            end = matches[i + 1].start() if i + 1 < len(matches) else len(text)
            body = text[start:end].strip()
            if body:
                chapters.append({"title": ch_title, "content": body})

    if not chapters:
        chapters = _fallback_split(text)

    return default_title, "未知作者", chapters


def _flatten_epub_toc(toc_items, parent_title: str = "") -> dict[str, str]:
    """
    递归解析 EPUB 的层级目录树（TOC），把每个 HTML 文件路径映射到完整层级标题。
    例如 parent='第一章 蛮荒', child='一' -> '第一章 蛮荒 · 一'
    """
    mapping: dict[str, str] = {}
    for entry in toc_items or []:
        if isinstance(entry, epub.Link):
            href = (entry.href or "").split("#")[0].lstrip("./")
            label = (entry.title or "").strip()
            if href and label:
                full = f"{parent_title} · {label}" if parent_title and label != parent_title else label
                mapping.setdefault(href, full)
                mapping.setdefault(Path(href).name, full)
        elif isinstance(entry, tuple) and len(entry) == 2:
            section, children = entry
            sec_title = (getattr(section, "title", "") or "").strip()
            sec_href = (getattr(section, "href", "") or "").split("#")[0].lstrip("./")
            next_parent = sec_title
            if parent_title and sec_title and sec_title != parent_title:
                # 保留最近一层有意义的卷/章名，避免标题过长
                next_parent = sec_title if len(sec_title) >= 3 else f"{parent_title} · {sec_title}"
            if sec_href and sec_title:
                mapping.setdefault(sec_href, next_parent)
                mapping.setdefault(Path(sec_href).name, next_parent)
            child_map = _flatten_epub_toc(children, parent_title=next_parent)
            for k, v in child_map.items():
                mapping.setdefault(k, v)
    return mapping


def _is_junk_epub_page(title: str, body: str) -> bool:
    if len(body) < 120:
        return True
    if any(k in title for k in JUNK_TITLE_KEYWORDS):
        return True
    if len(body) < 400 and any(k in body for k in JUNK_BODY_KEYWORDS):
        return True
    return False


def parse_epub(file_path: Path, default_title: str) -> Tuple[str, str, list[dict[str, str]]]:
    book = epub.read_epub(str(file_path))

    title_meta = book.get_metadata("DC", "title")
    author_meta = book.get_metadata("DC", "creator")
    title = title_meta[0][0].strip() if title_meta and title_meta[0][0] else default_title
    author = author_meta[0][0].strip() if author_meta and author_meta[0][0] else "未知作者"

    toc_map = _flatten_epub_toc(book.toc)

    # 按 spine 阅读顺序遍历文档，确保章节顺序与原书 100% 一致
    spine_items = []
    for item_id, _ in book.spine:
        item = book.get_item_with_id(item_id)
        if item is not None and item.get_type() == ebooklib.ITEM_DOCUMENT:
            spine_items.append(item)
    if not spine_items:
        spine_items = list(book.get_items_of_type(ebooklib.ITEM_DOCUMENT))

    chapters: list[dict[str, str]] = []
    idx = 1
    current_volume = ""

    for item in spine_items:
        soup = BeautifulSoup(item.get_content(), "lxml")
        for tag in soup(["script", "style"]):
            tag.decompose()

        heading = soup.find(["h1", "h2", "h3"])
        html_heading = heading.get_text(" ", strip=True) if heading else ""

        item_name = (item.get_name() or "").lstrip("./")
        toc_title = toc_map.get(item_name) or toc_map.get(Path(item_name).name) or ""

        paragraphs = [p.get_text(" ", strip=True) for p in soup.find_all(["p", "div"]) if p.get_text(strip=True)]
        if not paragraphs:
            raw_text = _clean_text(soup.get_text("\n"))
        else:
            seen = set()
            dedup = []
            for p in paragraphs:
                if p not in seen and "返回主目录" not in p:
                    seen.add(p)
                    dedup.append(p)
            raw_text = "\n".join(dedup)

        raw_text = _clean_text(raw_text)

        # 如果是极短的卷/章扉页（如“第一章 蛮荒”），记住当前卷名用于补全后续“一、二、三”小节标题
        candidate_title = toc_title or html_heading
        if len(raw_text) < 120:
            if candidate_title and not any(k in candidate_title for k in JUNK_TITLE_KEYWORDS):
                current_volume = candidate_title
            continue

        if _is_junk_epub_page(candidate_title, raw_text):
            continue

        # 组装清晰标题
        ch_title = toc_title or html_heading
        if not ch_title:
            first_line = raw_text.split("\n", 1)[0].strip()
            ch_title = first_line[:28] if len(first_line) <= 28 else f"第{idx}章"
        elif len(ch_title) <= 3 and current_volume and current_volume not in ch_title:
            ch_title = f"{current_volume} · {ch_title}"

        # 去掉正文首行与纯小节号重复的行（如首行单独写了个“一”）
        lines = raw_text.split("\n")
        if len(lines) > 1 and (lines[0].strip() == html_heading or lines[0].strip() == ch_title):
            raw_text = "\n".join(lines[1:]).strip()

        chapters.append({"title": ch_title, "content": raw_text})
        idx += 1

    if not chapters:
        raise ValueError("EPUB 文件中未解析到有效正文内容")

    return title, author, chapters


def parse_ebook(file_path: Path, original_filename: str) -> Tuple[str, str, str, list[dict[str, str]]]:
    ext = Path(original_filename).suffix.lower().lstrip(".")
    stem = Path(original_filename).stem
    if ext == "txt":
        title, author, chapters = parse_txt(file_path, stem)
        return title, author, "txt", _smart_split_chapters(chapters)
    elif ext == "epub":
        title, author, chapters = parse_epub(file_path, stem)
        return title, author, "epub", _smart_split_chapters(chapters)
    else:
        raise ValueError(f"暂不支持的文件格式: .{ext}（当前支持 .txt 和 .epub）")


def _cn_part_label(idx: int, total: int) -> str:
    if total == 2:
        return "上" if idx == 1 else "下"
    digits = "零一二三四五六七八九十"
    if 1 <= idx <= 10:
        return digits[idx]
    if 11 <= idx <= 19:
        return "十" + digits[idx - 10]
    if 20 <= idx <= 99:
        tens, ones = divmod(idx, 10)
        return digits[tens] + "十" + ("" if ones == 0 else digits[ones])
    return str(idx)


def _split_evenly_by_paragraphs(title: str, content: str) -> list[dict[str, str]]:
    """
    第二级软切分：按完整自然段均匀切分超长单章，杜绝碎尾（如 4000 字 + 300 字）。
    切成 2 段标「（上）/（下）」，3 段及以上标「（一）/（二）/（三）」。
    """
    paras = [p.strip() for p in content.split("\n") if p.strip()]
    total_chars = sum(len(p) for p in paras)
    n_parts = max(2, round(total_chars / TARGET_SPLIT_CHARS))
    target = math.ceil(total_chars / n_parts)

    parts: list[list[str]] = []
    cur: list[str] = []
    cur_len = 0
    remaining_chars = total_chars

    for p in paras:
        cur.append(p)
        cur_len += len(p)
        remaining_chars -= len(p)
        parts_left = n_parts - len(parts) - 1
        # 仅当还有剩余分片且当前段达到目标长度、剩余字数足够撑起后续分片时切分
        if parts_left > 0 and cur_len >= target * 0.88 and remaining_chars >= target * 0.55:
            parts.append(cur)
            cur = []
            cur_len = 0
            target = math.ceil(remaining_chars / parts_left)

    if cur:
        parts.append(cur)

    if len(parts) <= 1:
        return [{"title": title, "content": content}]

    total = len(parts)
    return [
        {"title": f"{title}（{_cn_part_label(i, total)}）", "content": "\n".join(seg)}
        for i, seg in enumerate(parts, start=1)
    ]


def _smart_split_chapters(chapters: list[dict[str, str]]) -> list[dict[str, str]]:
    """
    导入期两级智能切章：
    - 长度 <= 6,000 字：原样保留，绝不误伤正常单章。
    - 长度 > 6,000 字：
      1) 第一级：先扫描正文内部自带的真章节标题（如《蛊真人》合卷里的「第二节」「第三节」），原汁原味还原。
      2) 第二级：还原后仍超过 6,000 字的大章，按自然段均匀软切为 ~3,800 字子集（上/下 或 一/二/三）。
    """
    result: list[dict[str, str]] = []
    for ch in chapters:
        title = ch["title"]
        content = ch["content"].strip()
        if len(content) <= MAX_CHAPTER_CHARS:
            result.append({"title": title, "content": content})
            continue

        # 第一级：尝试按内部真实章节标题还原
        matches = list(CHAPTER_PATTERN.finditer(content))
        sub_chapters: list[dict[str, str]] = []
        if matches:
            lead = content[: matches[0].start()].strip()
            if len(lead) >= 300:
                sub_chapters.append({"title": title, "content": lead})
            for i, m in enumerate(matches):
                sub_title = m.group(1).strip()
                start = m.end()
                end = matches[i + 1].start() if i + 1 < len(matches) else len(content)
                body = content[start:end].strip()
                if len(body) >= 120:
                    sub_chapters.append({"title": sub_title, "content": body})

        # 若成功拆出 >= 2 个真子章，则逐个检查是否仍超长；否则直接进入第二级均匀软切
        candidates = sub_chapters if len(sub_chapters) >= 2 else [{"title": title, "content": content}]
        for sub in candidates:
            if len(sub["content"]) > MAX_CHAPTER_CHARS:
                result.extend(_split_evenly_by_paragraphs(sub["title"], sub["content"]))
            else:
                result.append(sub)

    return result


def extract_epub_cover(file_path: Path, dest_stem: str, covers_dir: Path) -> Path | None:
    """从 EPUB 中提取原书封面图并保存为 covers_dir/<dest_stem>.<ext>。"""
    if file_path.suffix.lower() != ".epub" or not file_path.exists():
        return None
    try:
        book = epub.read_epub(str(file_path))
    except Exception:
        return None

    candidate_item = None

    # 1. 优先找明确声明为 ITEM_COVER 的资源
    for item in book.get_items_of_type(ebooklib.ITEM_COVER):
        if item.get_content():
            candidate_item = item
            break

    # 2. 其次查 OPF metadata 中的 <meta name="cover" content="id">
    if candidate_item is None:
        cover_id = None
        for _, attrs in book.get_metadata("OPF", "cover") or []:
            if isinstance(attrs, dict) and attrs.get("content"):
                cover_id = attrs["content"]
                break
        if cover_id:
            item = book.get_item_with_id(cover_id)
            if item and item.get_content():
                candidate_item = item

    # 3. 再次在所有图片中匹配文件名/ID含 cover 或第一张体积最大的图片
    if candidate_item is None:
        images = [it for it in book.get_items_of_type(ebooklib.ITEM_IMAGE) if it.get_content()]
        for it in images:
            name_low = (it.get_name() or "").lower()
            id_low = (it.get_id() or "").lower()
            if "cover" in name_low or "cover" in id_low or "fengmian" in name_low:
                candidate_item = it
                break
        if candidate_item is None and images:
            candidate_item = max(images[:3], key=lambda it: len(it.get_content() or b""))

    if candidate_item is None:
        return None

    raw = candidate_item.get_content()
    if not raw or len(raw) < 1024:
        return None

    ext = Path(candidate_item.get_name() or "cover.jpg").suffix.lower()
    if ext not in (".jpg", ".jpeg", ".png", ".webp"):
        ext = ".jpg"
    covers_dir.mkdir(parents=True, exist_ok=True)
    out_path = covers_dir / f"{dest_stem}{ext}"
    out_path.write_bytes(raw)
    return out_path
