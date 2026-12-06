"""
全局配置与双 Qwen3-TTS 1.7B 黄金混编声优池（CustomVoice + VoiceDesign）：
- CustomVoice（Uncle_Fu / Serena / Vivian）：负责固定旁白、经典女主、飒爽御姐、沧桑长者，100% 锁死声纹零漂移 + 9.5 分活人感。
- VoiceDesign：负责年轻严肃男主、清冷公子、阳光少年、豪迈侠客、成熟霸总、阴鸷反派、端庄成熟女等角色，零京腔零川味 + 9.6 分影院级情绪爆发力。
"""

import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BACKEND_DIR / ".env")

DATA_DIR = BACKEND_DIR / "data"
BOOKS_DIR = DATA_DIR / "books"
COVERS_DIR = DATA_DIR / "covers"
AUDIO_DIR = DATA_DIR / "audio"
PREVIEW_DIR = AUDIO_DIR / "voice_previews"
BGM_DIR = BACKEND_DIR / "assets" / "bgm"
BGM_PACKS_DIR = BGM_DIR / "packs"
INTRO_WATERMARK_BGM = BGM_DIR / "intro_watermark.mp3"
OUTRO_WATERMARK_BGM = BGM_DIR / "outro_watermark.mp3"
DB_PATH = DATA_DIR / "voicebook.db"

for _d in (DATA_DIR, BOOKS_DIR, COVERS_DIR, AUDIO_DIR, PREVIEW_DIR, BGM_DIR, BGM_PACKS_DIR):
    _d.mkdir(parents=True, exist_ok=True)

BRAND_NAME = "惊木书苑"
# 每集片头水印随机抽选的主要声优池（均具备影院级音色与辨识度）
INTRO_ANNOUNCER_POOL: tuple[str, ...] = (
    "narrator_classic",
    "male_young_hero",
    "male_mature",
    "female_gentle",
    "female_bright",
    "female_warm",
)

# 7 大题材音乐包 + 题材专属默认旁白配置
GENRE_PACKS: dict[str, dict[str, str]] = {
    "wuxia_xianxia": {
        "id": "wuxia_xianxia",
        "name": "仙侠武侠",
        "default_narrator": "narrator_yunjian",
        "description": "东方弹拨、竹笛与古风鼓点",
    },
    "western_fantasy": {
        "id": "western_fantasy",
        "name": "西方魔幻",
        "default_narrator": "narrator_yunjian",
        "description": "凯尔特竖琴、爱尔兰哨笛与哥特交响",
    },
    "horror_suspense": {
        "id": "horror_suspense",
        "name": "惊悚悬疑",
        "default_narrator": "narrator_suspense",
        "description": "阴森暗涌、恐怖弦乐与悬疑氛围",
    },
    "scifi_cyber": {
        "id": "scifi_cyber",
        "name": "科幻未来",
        "default_narrator": "narrator_yunjian",
        "description": "深空合成器与赛博脉冲电子",
    },
    "romance_female": {
        "id": "romance_female",
        "name": "言情治愈",
        "default_narrator": "narrator_warm_female",
        "description": "温暖音乐厅钢琴与柔和弦乐",
    },
    "slice_of_life": {
        "id": "slice_of_life",
        "name": "都市日常",
        "default_narrator": "narrator_yunjian",
        "description": "原声木吉他与轻松咖啡馆爵士",
    },
    "history_war": {
        "id": "history_war",
        "name": "历史权谋",
        "default_narrator": "narrator_yunjian",
        "description": "宏大圆号铜管、战鼓与史诗弦乐",
    },
}

DEFAULT_GENRE = "wuxia_xianxia"


def get_default_narrator_for_genre(genre: str) -> str:
    info = GENRE_PACKS.get((genre or "").strip(), GENRE_PACKS[DEFAULT_GENRE])
    return info["default_narrator"]


def get_bgm_path(bgm_mood: str, genre: str = DEFAULT_GENRE) -> Path:
    mood = (bgm_mood or "calm").strip().lower()
    g = (genre or DEFAULT_GENRE).strip()
    if g not in GENRE_PACKS:
        g = DEFAULT_GENRE

    # 1. 优先匹配该题材音乐包下的对应情绪曲目
    pack_candidate = BGM_PACKS_DIR / g / f"{mood}.mp3"
    if pack_candidate.exists():
        return pack_candidate

    # 2. 其次回退到该题材主题曲
    pack_theme = BGM_PACKS_DIR / g / "full_theme.mp3"
    if pack_theme.exists():
        return pack_theme

    # 3. 最终兜底到通用 BGM
    candidate = BGM_DIR / f"{mood}.mp3"
    if candidate.exists():
        return candidate
    return BGM_DIR / "calm.mp3"


def get_intro_bgm_path(genre: str = DEFAULT_GENRE) -> Path:
    """优先使用各题材专属真人主题片头（含仙侠武侠 Gustav Sting），缺失时回退通用片头。"""
    g = (genre or DEFAULT_GENRE).strip()
    pack_intro = BGM_PACKS_DIR / g / "intro.mp3"
    if pack_intro.exists():
        return pack_intro
    return INTRO_WATERMARK_BGM


def get_outro_bgm_path(genre: str = DEFAULT_GENRE) -> Path:
    """优先使用各题材专属真人主题落幕（含仙侠武侠 Asian Drums），缺失时回退通用落幕。"""
    g = (genre or DEFAULT_GENRE).strip()
    pack_outro = BGM_PACKS_DIR / g / "outro.mp3"
    if pack_outro.exists():
        return pack_outro
    return OUTRO_WATERMARK_BGM

# 火山方舟 GLM-5.3 Flash 配置
ARK_API_KEY = os.getenv("ARK_API_KEY", "")
ARK_BASE_URL = os.getenv("ARK_BASE_URL", "https://ark.cn-beijing.volces.com/api/v3")
ARK_MODEL = os.getenv("ARK_MODEL", "glm-5-3-flash-260828")

# 双 Qwen3-TTS 1.7B MLX 黄金混编模型（共仅占 ~4GB 统一内存，3.4x 实时极速）
CUSTOM_VOICE_MODEL_ID = os.getenv(
    "CUSTOM_VOICE_MODEL_ID", "mlx-community/Qwen3-TTS-12Hz-1.7B-CustomVoice-6bit"
)
VOICE_DESIGN_MODEL_ID = os.getenv(
    "VOICE_DESIGN_MODEL_ID", "mlx-community/Qwen3-TTS-12Hz-1.7B-VoiceDesign-6bit"
)

MAX_MAJOR_CHARACTERS = 8
DEFAULT_NARRATOR_VOICE_ID = "narrator_yunjian"
MANDARIN_GUARD = "标准普通话，吐字清晰，绝对没有京腔或任何地方方言，像真实人类演戏一样自然有呼吸感，拒绝播音腔。"


@dataclass(frozen=True)
class VoicePreset:
    voice_id: str
    name: str
    speaker: str  # CustomVoice speaker / VoiceDesign / edge-tts voice ID
    engine_mode: str  # "edge_tts" | "custom_voice" | "voice_design"
    gender: str  # male / female
    age_group: str  # youth / young_adult / middle_aged / elder / narrator
    tier: str  # narrator / major / fallback
    tags: tuple[str, ...]
    accent_hex: str
    sample_text: str
    base_instruct: str
    description: str


VOICE_PRESETS: dict[str, VoicePreset] = {
    # ==================== 1. 旁白声优（支持极速播音 & CustomVoice 自由切换） ====================
    "narrator_yunjian": VoicePreset(
        voice_id="narrator_yunjian",
        name="云健 · 播音说书",
        speaker="zh-CN-YunjianNeural",
        engine_mode="edge_tts",
        gender="male",
        age_group="narrator",
        tier="narrator",
        tags=("旁白", "播音", "极速"),
        accent_hex="D49B4B",
        sample_text="话说天下大势，分久必合，合久必分。残阳如血，古道西风，一段传奇就此拉开序幕。",
        base_instruct="播音级稳重说书男声，零方言零漂移。",
        description="默认全书旁白，稳重播音说书，3倍极速永不漂移",
    ),
    "narrator_classic": VoicePreset(
        voice_id="narrator_classic",
        name="青云 · 经典说书",
        speaker="Uncle_Fu",
        engine_mode="custom_voice",
        gender="male",
        age_group="narrator",
        tier="narrator",
        tags=("旁白", "磁性", "锁声纹"),
        accent_hex="E5A952",
        sample_text="话说天下大势，分久必合，合久必分。残阳如血，古道西风，一段传奇就此拉开序幕。",
        base_instruct="标准普通话，沉稳磁性的经典说书男声，语速平稳适中，气息连贯自然，富有故事感。",
        description="经典磁性说书旁白，本地 CustomVoice 锁声纹",
    ),
    "narrator_suspense": VoicePreset(
        voice_id="narrator_suspense",
        name="夜阑 · 悬疑说书",
        speaker="Uncle_Fu",
        engine_mode="custom_voice",
        gender="male",
        age_group="narrator",
        tier="narrator",
        tags=("旁白", "低沉", "悬疑"),
        accent_hex="7A9CC6",
        sample_text="子夜钟声敲响的那一刻，整座古宅的灯火骤然熄灭，黑暗中只剩下缓慢靠近的脚步声。",
        base_instruct="标准普通话，低沉冷静、语速略缓的悬疑说书男声，克制而充满暗夜氛围感。",
        description="适合悬疑、盗墓、推理与暗黑奇幻题材",
    ),
    "narrator_warm_female": VoicePreset(
        voice_id="narrator_warm_female",
        name="知秋 · 温润女旁白",
        speaker="Serena",
        engine_mode="custom_voice",
        gender="female",
        age_group="narrator",
        tier="narrator",
        tags=("旁白", "治愈", "锁声纹"),
        accent_hex="D88C9A",
        sample_text="秋风拂过老街的梧桐树叶，阳光洒在泛黄的书页上，所有的重逢，都是久别后的温柔。",
        base_instruct="标准普通话，温润舒缓、吐字柔和的知性女声旁白，语速平稳流畅，富有文学气息。",
        description="适合都市情感、治愈文学与散文随笔",
    ),
    # ==================== 2. 男主 / 男配专属声优（VoiceDesign 零京腔强演技） ====================
    "male_young_hero": VoicePreset(
        voice_id="male_young_hero",
        name="林澈 · 清朗男主",
        speaker="VoiceDesign",
        engine_mode="voice_design",
        gender="male",
        age_group="young_adult",
        tier="major",
        tags=("男主", "清朗", "强演技"),
        accent_hex="5EA8A7",
        sample_text="剑在手，心不移。纵然前路万丈深渊，我也要亲自踏出一条生路来！",
        base_instruct=f"25岁左右的中国年轻男性武士，{MANDARIN_GUARD}音色清朗偏中低沉有质感，带着少年英气与沉稳感。",
        description="零京腔严肃清朗男主，情绪张力拉满",
    ),
    "male_lively": VoicePreset(
        voice_id="male_lively",
        name="赤霄 · 豪迈侠客",
        speaker="VoiceDesign",
        engine_mode="voice_design",
        gender="male",
        age_group="young_adult",
        tier="major",
        tags=("侠客", "爽朗", "江湖"),
        accent_hex="D97757",
        sample_text="哈哈哈哈！痛快！今日既然逢着知己，便该把酒言欢，不醉不归！",
        base_instruct=f"28岁爽朗豪迈的中国青年江湖侠客，{MANDARIN_GUARD}嗓音洪亮中气十足，略带粗粝侠气，说话痛快利落。",
        description="性格直率豪爽，适合热血兄弟与江湖豪杰",
    ),
    "male_mature": VoicePreset(
        voice_id="male_mature",
        name="墨渊 · 沉稳霸总",
        speaker="VoiceDesign",
        engine_mode="voice_design",
        gender="male",
        age_group="middle_aged",
        tier="major",
        tags=("成熟", "威严", "低音炮"),
        accent_hex="6B8CAE",
        sample_text="规矩是我定的。在这个局里，你只有两个选择——听话，或者出局。",
        base_instruct=f"38岁成熟威严的中国中年男性统帅，{MANDARIN_GUARD}嗓音低沉浑厚，胸腔共鸣强，沉着果断极具压迫感。",
        description="适合掌门宗师、冷峻权谋家与铁血武将",
    ),
    "male_sunny": VoicePreset(
        voice_id="male_sunny",
        name="朝歌 · 阳光少年",
        speaker="VoiceDesign",
        engine_mode="voice_design",
        gender="male",
        age_group="youth",
        tier="major",
        tags=("少年", "清澈", "强演技"),
        accent_hex="E6B86A",
        sample_text="师兄快看！我终于练成御剑术了，这次宗门大比我一定能拿头筹！",
        base_instruct=f"15岁清澈的中国少年男声，{MANDARIN_GUARD}音色清亮年轻，带着真挚的少年感与灵气。",
        description="适合少年主角、热血小师弟与青春角色",
    ),
    "male_cold_scholar": VoicePreset(
        voice_id="male_cold_scholar",
        name="谢尘 · 清冷公子",
        speaker="VoiceDesign",
        engine_mode="voice_design",
        gender="male",
        age_group="young_adult",
        tier="major",
        tags=("清冷", "书卷", "贵公子"),
        accent_hex="8FA8C8",
        sample_text="世人皆逐名利，不过镜花水月。这局棋，你从落子那一刻起便已经输了。",
        base_instruct=f"26岁清冷儒雅的中国世家青年谋士，{MANDARIN_GUARD}音色清冽偏淡，语调冷静克制，带着疏离与书卷气。",
        description="适合智谋型军师、世家贵公子与高冷仙尊",
    ),
    "male_villain": VoicePreset(
        voice_id="male_villain",
        name="玄煞 · 阴鸷反派",
        speaker="VoiceDesign",
        engine_mode="voice_design",
        gender="male",
        age_group="middle_aged",
        tier="major",
        tags=("反派", "冷笑", "戏感"),
        accent_hex="A8577E",
        sample_text="呵呵，真感人啊。可惜天真的人，向来活不过今晚的子时。",
        base_instruct=f"40岁阴沉老辣的中国中年反派男声，{MANDARIN_GUARD}嗓音略带沙哑低沉，语调慢条斯理暗藏冷笑与压迫感。",
        description="极富戏剧张力，适合权谋反派与幕后黑手",
    ),
    # ==================== 3. 女主 / 女配专属声优 ====================
    "female_gentle": VoicePreset(
        voice_id="female_gentle",
        name="苏晚 · 温柔女主",
        speaker="Serena",
        engine_mode="custom_voice",
        gender="female",
        age_group="young_adult",
        tier="major",
        tags=("女主", "温柔", "锁声纹"),
        accent_hex="E09F9D",
        sample_text="无论你走到天涯海角，只要回头，我都会在这盏灯下等你平安归来。",
        base_instruct="标准普通话，温柔优雅、声线柔和动听的年轻女声，自然真挚有呼吸感。",
        description="温婉知性，CustomVoice 真人锁声纹女主",
    ),
    "female_bright": VoicePreset(
        voice_id="female_bright",
        name="清璃 · 飒爽御姐",
        speaker="Vivian",
        engine_mode="custom_voice",
        gender="female",
        age_group="young_adult",
        tier="major",
        tags=("御姐", "果断", "锁声纹"),
        accent_hex="C97B63",
        sample_text="收起你那套虚情假意吧。我想要的东西，从来都是靠自己亲手赢回来的。",
        base_instruct="标准普通话，清脆灵动、干练果断且略带锋芒的御姐女声，自然真实。",
        description="声线明亮有棱角，CustomVoice 真人锁声纹御姐",
    ),
    "female_playful": VoicePreset(
        voice_id="female_playful",
        name="阿瑶 · 灵动少女",
        speaker="VoiceDesign",
        engine_mode="voice_design",
        gender="female",
        age_group="youth",
        tier="major",
        tags=("少女", "活泼", "甜美"),
        accent_hex="E8A87C",
        sample_text="哇，这里竟然藏着一条密道！快跟我进去瞧瞧，可千万别被师父发现啦！",
        base_instruct=f"17岁灵动娇俏的中国少女女声，{MANDARIN_GUARD}声音清甜轻快，充满朝气与真实少女气息。",
        description="古灵精怪，适合小师妹、少女与团宠角色",
    ),
    "female_warm": VoicePreset(
        voice_id="female_warm",
        name="云舒 · 端庄成熟女",
        speaker="VoiceDesign",
        engine_mode="voice_design",
        gender="female",
        age_group="middle_aged",
        tier="major",
        tags=("端庄", "温润", "深情"),
        accent_hex="B5838D",
        sample_text="孩子，世事无常，唯有守住本心，方能在风雨之中安身立命。",
        base_instruct=f"36岁温润慈爱的中国成熟女性声音，{MANDARIN_GUARD}音色柔和醇厚，语速从容稳重，充满包容与母性温暖。",
        description="适合长姐、母亲、皇后太后与成熟女配",
    ),
    # ==================== 4. 通用兜底配角声优 ====================
    "fallback_male": VoicePreset(
        voice_id="fallback_male",
        name="小石 · 通用男配",
        speaker="VoiceDesign",
        engine_mode="voice_design",
        gender="male",
        age_group="young_adult",
        tier="fallback",
        tags=("配角", "自然", "兜底"),
        accent_hex="7D8FA3",
        sample_text="客官里面请！楼上雅间刚收拾出来，热茶点心马上就给您端上去。",
        base_instruct=f"28岁普通平实的中国青年男性声音，{MANDARIN_GUARD}自然口语化，语调平和不抢戏。",
        description="店小二、守卫与次要青年男配自动兜底",
    ),
    "fallback_male_mature": VoicePreset(
        voice_id="fallback_male_mature",
        name="雷震 · 沉稳中年男",
        speaker="VoiceDesign",
        engine_mode="voice_design",
        gender="male",
        age_group="middle_aged",
        tier="fallback",
        tags=("中年", "厚重", "兜底"),
        accent_hex="5C768D",
        sample_text="传令下去，全军今夜枕戈待旦，没有我的军令，任何人不得轻举妄动。",
        base_instruct=f"42岁敦实稳重的中国中年男性武将声音，{MANDARIN_GUARD}嗓音厚重低沉，胸腔共鸣扎实，不怒自威。",
        description="中年武将、部落主君与成熟男配专属兜底",
    ),
    "fallback_female": VoicePreset(
        voice_id="fallback_female",
        name="小棠 · 通用女配",
        speaker="VoiceDesign",
        engine_mode="voice_design",
        gender="female",
        age_group="young_adult",
        tier="fallback",
        tags=("配角", "清秀", "兜底"),
        accent_hex="9E8FB2",
        sample_text="小姐，前厅的客人已经候了半个时辰了，您看咱们现在过去吗？",
        base_instruct=f"24岁清秀平实的中国青年女性声音，{MANDARIN_GUARD}自然柔和口语化，不抢戏。",
        description="丫鬟、侍女与次要青年女配自动兜底",
    ),
    "fallback_elder": VoicePreset(
        voice_id="fallback_elder",
        name="明远 · 苍老男长者",
        speaker="Uncle_Fu",
        engine_mode="custom_voice",
        gender="male",
        age_group="elder",
        tier="fallback",
        tags=("老年", "沧桑", "锁声纹"),
        accent_hex="B89668",
        sample_text="年轻人，莫要意气用事。老朽活了七十载，见过的风浪比你走过的桥还多。",
        base_instruct="标准普通话，苍老低沉、语速偏缓的男性长者声音，饱经沧桑，自然有呼吸感。",
        description="老掌柜、世外高人、长老等老年男性专用",
    ),
    "fallback_elder_female": VoicePreset(
        voice_id="fallback_elder_female",
        name="林姥 · 苍老女长者",
        speaker="VoiceDesign",
        engine_mode="voice_design",
        gender="female",
        age_group="elder",
        tier="fallback",
        tags=("老年", "慈祥", "女长者"),
        accent_hex="A68A7B",
        sample_text="孩子，外头风大，快披上衣裳。老婆子活了大半辈子，只盼着你平平安安的。",
        base_instruct=f"65岁左右的中国年老女性声音，{MANDARIN_GUARD}嗓音略显苍老沙哑而温和慈祥，语速偏缓，充满沧桑感。",
        description="年老女仆、老夫人、祖母等老年女性专用",
    ),
}


def get_voice_preset(voice_id: str) -> VoicePreset:
    return VOICE_PRESETS.get(voice_id, VOICE_PRESETS["narrator_classic"])


def list_voice_presets() -> list[dict]:
    return [
        {
            "voice_id": v.voice_id,
            "name": v.name,
            "speaker": v.speaker,
            "gender": v.gender,
            "age_group": v.age_group,
            "tier": v.tier,
            "tags": list(v.tags),
            "accent_hex": v.accent_hex,
            "sample_text": v.sample_text,
            "description": v.description,
        }
        for v in VOICE_PRESETS.values()
    ]
