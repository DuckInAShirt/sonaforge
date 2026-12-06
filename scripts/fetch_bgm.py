#!/usr/bin/env python3
"""Download and normalize the 7-genre CC-BY 4.0 BGM packs from Incompetech.

All music tracks are composed by Kevin MacLeod (https://incompetech.com)
and licensed under Creative Commons: By Attribution 4.0 License (CC-BY 4.0).
"""

import json
import subprocess
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BGM_DIR = ROOT / "backend" / "assets" / "bgm"
RAW_DIR = BGM_DIR / "_incompetech_raw"
PACKS_DIR = BGM_DIR / "packs"

PACK_TRACKS: dict[str, dict[str, str]] = {
    "wuxia_xianxia": {
        "calm": "Ishikari Lore",
        "tense": "Division",
        "epic": "Morgana Rides",
        "romantic": "Senbazuru",
        "melancholy": "Night Vigil",
        "mysterious": "Ripples",
    },
    "western_fantasy": {
        "calm": "Skye Cuillin",
        "tense": "Satiate - only strings",
        "epic": "Magistar",
        "romantic": "Ashton Manor",
        "melancholy": "Hero Down",
        "mysterious": "Private Reflection",
    },
    "horror_suspense": {
        "calm": "The Dread",
        "tense": "Unseen Horrors",
        "epic": "Giant Wyrm",
        "romantic": "Classic Horror 1",
        "melancholy": "Long Note Four",
        "mysterious": "SCP-x2x (Unseen Presence)",
    },
    "scifi_cyber": {
        "calm": "Equatorial Complex",
        "tense": "Brain Dance",
        "epic": "Miami Nights - Extended Theme",
        "romantic": "Dewdrop Fantasy",
        "melancholy": "Dreams Become Real",
        "mysterious": "Mesmerizing Galaxy",
    },
    "romance_female": {
        "calm": "There is Romance",
        "tense": "Man Down",
        "epic": "Heartwarming",
        "romantic": "Gymnopedie No. 1",
        "melancholy": "At Rest",
        "mysterious": "Dreamy Flashback",
    },
    "slice_of_life": {
        "calm": "Relaxing Piano Music",
        "tense": "Quirky Dog",
        "epic": "Modern Jazz Samba",
        "romantic": "Bossa Antigua",
        "melancholy": "Night on the Docks - Sax",
        "mysterious": "Ancient Mystery Waltz (Presto)",
    },
    "history_war": {
        "calm": "Morning",
        "tense": "Curse of the Scarab",
        "epic": "For the Fallen",
        "romantic": "Peaceful Desolation",
        "melancholy": "Devastation and Revenge",
        "mysterious": "Stay the Course",
    },
}

GENRE_STINGERS: dict[str, tuple[str, str]] = {
    "wuxia_xianxia": ("Gustav Sting", "Asian Drums"),
    "western_fantasy": ("Skye Cuillin", "Ashton Manor"),
    "horror_suspense": ("The Dread", "Long Note Four"),
    "scifi_cyber": ("Equatorial Complex", "Dreams Become Real"),
    "romance_female": ("There is Romance", "At Rest"),
    "slice_of_life": ("Relaxing Piano Music", "Bossa Antigua"),
    "history_war": ("For the Fallen", "Peaceful Desolation"),
}


def download_track(title: str, catalog: dict[str, str]) -> Path:
    fname = catalog.get(title.lower())
    if not fname:
        fname = f"{title}.mp3"
    dst = RAW_DIR / fname
    if dst.exists() and dst.stat().st_size > 10_000:
        return dst
    url = "https://incompetech.com/music/royalty-free/mp3-royaltyfree/" + urllib.parse.quote(fname)
    print(f"  [DL] {title} -> {fname}")
    req = urllib.request.Request(url, headers={"User-Agent": "SONAFORGE-BGM-Fetcher/1.0"})
    with urllib.request.urlopen(req, timeout=30) as resp, open(dst, "wb") as f:
        f.write(resp.read())
    return dst


def normalize_body(src: Path, dst: Path) -> None:
    dst.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        [
            "ffmpeg", "-y", "-i", str(src), "-vn",
            "-af", "equalizer=f=1200:t=q:w=1.2:g=-3.5,highpass=f=60,lowpass=f=12000,loudnorm=I=-19:TP=-2:LRA=11",
            "-ar", "44100", "-ac", "1", "-b:a", "128k", str(dst),
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )


def normalize_stinger(src: Path, dst: Path, duration: int) -> None:
    dst.parent.mkdir(parents=True, exist_ok=True)
    fade_start = max(1, duration - 1.5)
    subprocess.run(
        [
            "ffmpeg", "-y", "-i", str(src), "-vn", "-t", str(duration),
            "-af", f"loudnorm=I=-15:TP=-1.5:LRA=11,afade=t=out:st={fade_start}:d=1.5",
            "-ar", "44100", "-ac", "1", "-b:a", "160k", str(dst),
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )


def main() -> None:
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    PACKS_DIR.mkdir(parents=True, exist_ok=True)

    print("Fetching Incompetech catalog...")
    req = urllib.request.Request(
        "https://incompetech.com/music/royalty-free/pieces.json",
        headers={"User-Agent": "SONAFORGE-BGM-Fetcher/1.0"},
    )
    with urllib.request.urlopen(req, timeout=20) as resp:
        pieces = json.loads(resp.read().decode("utf-8"))
    catalog = {str(p.get("title", "")).lower(): str(p.get("filename", "")) for p in pieces}

    for genre, moods in PACK_TRACKS.items():
        print(f"\n=== Genre: {genre} ===")
        for mood, title in moods.items():
            raw = download_track(title, catalog)
            out = PACKS_DIR / genre / f"{mood}.mp3"
            if not out.exists():
                normalize_body(raw, out)
                print(f"  [OK] {genre}/{mood}.mp3")

        intro_title, outro_title = GENRE_STINGERS[genre]
        intro_out = PACKS_DIR / genre / "intro.mp3"
        outro_out = PACKS_DIR / genre / "outro.mp3"
        if not intro_out.exists():
            normalize_stinger(download_track(intro_title, catalog), intro_out, 15)
            print(f"  [OK] {genre}/intro.mp3")
        if not outro_out.exists():
            normalize_stinger(download_track(outro_title, catalog), outro_out, 14)
            print(f"  [OK] {genre}/outro.mp3")

    (PACKS_DIR / "manifest.json").write_text(
        json.dumps(PACK_TRACKS, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    print("\nAll 7 genre BGM packs are ready in backend/assets/bgm/packs/.")


if __name__ == "__main__":
    main()
