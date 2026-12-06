import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type Locale = 'zh' | 'en';

export const DICT = {
  zh: {
    pageTitle: 'SONAFORGE 声锻 — 本地多人有声书生成引擎',
    brandSub: '声锻',
    navPipeline: '处理流程',
    navStudio: '本地工作台',
    themeConsole: '工业台',
    themeAlabaster: '极简棚',
    engineOnline: '引擎在线',
    engineOffline: '引擎离线',
    enterStudio: '进入工作台',

    heroSubtitle: '将本地电子书转为多角色有声书',
    heroBody:
      '开源本地有声书生成工具。通过大语言模型拆分旁白与角色对白，结合本地语音合成、声纹一致性校验与题材背景配乐，直接在你的设备上生成章节音频。',
    heroPrimaryCta: '进入本地工作台',
    heroSecondaryCta: '查看处理流程',
    heroSpec1: 'TTS：Qwen3-TTS 1.7B',
    heroSpec2: '声纹校验：3D-Speaker',
    heroSpec3: '配乐：7 题材 × 42 曲 (-19 LUFS)',
    scrollDown: '向下滚动',

    pipelineTitle: '四步生成流程',
    pipelineSubtitle: '每一章从导入、剧本拆分、语音合成到混音输出均在本地执行，随时可以查看进度、取消或更换音色。',
    stages: [
      {
        id: 'parser',
        tag: '01 · 文本解析',
        title: '章节解析与长章切分',
        summary:
          '支持导入本地 EPUB 与 TXT 文件，自动识别卷内章节标题；对超过 6,000 字的单章进行均匀切分，避免单次合成过长，并提取原书封面。',
        specs: ['支持 EPUB / TXT', '单章上限 6,000 字', '自动提取封面'],
      },
      {
        id: 'director',
        tag: '02 · 剧本拆分',
        title: '大语言模型角色与情绪标注',
        summary:
          '通过 OpenAI 兼容接口（可配置 GLM、DeepSeek、Qwen 等）分析整章内容，分离旁白与角色台词，合并人物别名，并标注说话情绪与章节配乐情绪。',
        specs: ['OpenAI 兼容接口', '跨章上下文衔接', '角色音色名册锁定'],
      },
      {
        id: 'tts',
        tag: '03 · 语音合成',
        title: '多音色本地语音合成与校验',
        summary:
          '旁白与角色对话分别使用稳定音色与情绪驱动模型合成，并结合 3D-Speaker 声纹模型做一致性检测，降低同一角色在不同段落中音色漂移的问题。',
        specs: ['CustomVoice + VoiceDesign', '3D-Speaker 声纹校验', '本地离线合成'],
      },
      {
        id: 'mix',
        tag: '04 · 音频混音',
        title: '题材配乐与动态人声闪避',
        summary:
          '内置 7 类题材 × 6 种情绪的 CC-BY 4.0 原声配乐，统一经过人声频段避让均衡与 -19 LUFS 响度处理，在人声出现时自动压低背景音量。',
        specs: ['7 题材 × 42 曲', '人声频段避让 EQ', '自动音量闪避'],
      },
    ],

    studioTitle: '本地工作台',
    studioSubtitle: '连接本地后端服务，管理书库、配音队列、角色音色与章节播放。',
    importBtn: '导入 EPUB / TXT',
    importingBtn: '解析中',
    castBtn: '角色与声优',
    settingsBtn: '混音设置',
    libraryLabel: '本地书库',
    refreshTitle: '刷新书库',
    emptyLibrary: '点击右上角「导入 EPUB / TXT」添加第一本电子书',
    chaptersUnit: '章',
    readyProgress: (ready: number, total: number) => `${ready} / ${total} 章已生成`,
    searchPlaceholder: '搜索章节标题',
    filterAll: '全部',
    filterReady: '已生成',
    filterPending: '未生成',
    statusReady: '已生成',
    statusAnalyzing: '剧本拆分中',
    statusSynthesizing: '语音合成中',
    statusPending: '未生成',
    statusError: '生成失败',
    playBtn: '播放',
    playingBtn: '当前章节',
    regenTitle: '用当前音色与配乐重新生成本章',
    cancelBtn: '取消',
    generateBtn: '生成音频',
    showingFirst120: '当前显示前 120 章，可通过上方搜索框快速定位其他章节',
    selectBookPrompt: '请选择或导入一本电子书',
    deleteConfirm: (title: string) => `确定删除《${title}》及其本地生成的音频文件吗？`,

    stageIdleTitle: '播放器待命',
    stageIdleDesc: '在中间列表选择任意已生成的章节，即可收听音频并查看同步台词。',
    loadingScript: '正在加载同步台词…',
    linesUnit: '句',
    narratorName: '旁白',
    rewindTitle: '快退 15 秒',
    forwardTitle: '快进 15 秒',
    playTitle: '播放',
    pauseTitle: '暂停',

    castDrawerTitle: '角色卡司与音色试听',
    castSectionTitle: '已建档角色（修改音色后自动锁定，重新生成章节即可生效）',
    castEmpty: '本书尚未生成章节。生成第一章后，系统会自动整理角色列表。',
    genderMale: '男',
    genderFemale: '女',
    genderUnknown: '未知',
    lockedBadge: '已锁定',
    voicePoolTitle: (count: number) => `内置音色试听（共 ${count} 组）`,
    auditionTitle: '试听音色',

    settingsDrawerTitle: '混音与片头设置',
    introWatermarkLabel: '片头与片尾配乐',
    introWatermarkDesc: '为章节自动添加对应题材的开场与落幕配乐及报幕',
    bgmEnableLabel: '正片背景配乐',
    bgmEnableDesc: '根据章节情绪叠加对应题材的背景音乐',
    bgmVolumeLabel: '背景配乐音量',
    bgmVolLow: '5% 较轻',
    bgmVolRec: '24% 默认',
    bgmVolHigh: '50% 偏大',
    bgmCredit:
      '配乐素材来自 Kevin MacLeod (incompetech.com)，遵循 CC-BY 4.0 协议，经本地均衡与 -19 LUFS 响度处理。',

    footerDesc: '开源本地多人有声书生成引擎',
    footerNotice: '仅限个人学习与非商业娱乐使用 · BGM: Kevin MacLeod (CC-BY 4.0)',

    toastImported: (title: string, count: number) => `已导入《${title}》，共 ${count} 章`,
    toastQueued: (title: string) => `已加入生成队列：${title}`,
    toastCancelled: (title: string) => `已取消生成：${title}`,
    toastGenreChanged: (name: string) => `已切换配乐题材为「${name}」`,
    toastDeleted: (title: string) => `已删除《${title}》`,
    toastVoiceLocked: '已锁定角色新音色',
    toastSettingsSaved: '设置已保存',
    toastScriptFailed: '台词加载失败',

    moods: {
      calm: '平静叙事',
      tense: '紧张对峙',
      epic: '激战史诗',
      romantic: '温情舒缓',
      melancholy: '低沉悲凉',
      mysterious: '神秘悬疑',
    } as Record<string, string>,
    genres: {
      wuxia_xianxia: '仙侠武侠',
      western_fantasy: '西方魔幻',
      horror_suspense: '惊悚悬疑',
      scifi_cyber: '科幻未来',
      romance_female: '言情治愈',
      slice_of_life: '都市日常',
      history_war: '历史权谋',
    } as Record<string, string>,
  },

  en: {
    pageTitle: 'SONAFORGE — Local Multi-Voice Audiobook Engine',
    brandSub: 'Audio Engine',
    navPipeline: 'Pipeline',
    navStudio: 'Studio',
    themeConsole: 'Console',
    themeAlabaster: 'Alabaster',
    engineOnline: 'Online',
    engineOffline: 'Offline',
    enterStudio: 'Open Studio',

    heroSubtitle: 'Turn local ebooks into multi-voice audiobooks',
    heroBody:
      'An open-source local audiobook engine. An LLM splits narration and character dialogue, paired with local multi-voice TTS synthesis, speaker voiceprint checks, and genre background music—all running on your own machine.',
    heroPrimaryCta: 'Open Local Studio',
    heroSecondaryCta: 'View Pipeline',
    heroSpec1: 'TTS: Qwen3-TTS 1.7B',
    heroSpec2: 'Voiceprint: 3D-Speaker',
    heroSpec3: 'BGM: 7 Genres × 42 Tracks (-19 LUFS)',
    scrollDown: 'Scroll',

    pipelineTitle: 'Four-Stage Pipeline',
    pipelineSubtitle:
      'Every chapter runs locally from parsing and script splitting to synthesis and mixing. Inspect progress, cancel jobs, or override character voices at any time.',
    stages: [
      {
        id: 'parser',
        tag: '01 · Parser',
        title: 'Chapter Parsing & Smart Splitting',
        summary:
          'Imports local EPUB and TXT files, detects internal chapter headings, evenly splits chapters over 6,000 characters to keep synthesis manageable, and extracts embedded book covers.',
        specs: ['EPUB / TXT support', 'Max 6,000 chars / chapter', 'Cover extraction'],
      },
      {
        id: 'director',
        tag: '02 · Script Director',
        title: 'LLM Speaker & Emotion Tagging',
        summary:
          'Uses any OpenAI-compatible LLM (GLM, DeepSeek, Qwen, etc.) to separate narration from dialogue, merge character aliases, and tag line emotions and chapter mood.',
        specs: ['OpenAI-compatible API', 'Cross-chapter context', 'Persistent cast ledger'],
      },
      {
        id: 'tts',
        tag: '03 · Synthesis',
        title: 'Local Multi-Voice TTS & Verification',
        summary:
          'Pairs stable narrator voices with expressive character synthesis, checking speaker consistency via 3D-Speaker embeddings to reduce voice drift across paragraphs.',
        specs: ['CustomVoice + VoiceDesign', '3D-Speaker voiceprint check', 'Local offline inference'],
      },
      {
        id: 'mix',
        tag: '04 · Mixing',
        title: 'Genre BGM & Dynamic Ducking',
        summary:
          'Includes 7 genre packs × 6 moods (42 CC-BY 4.0 tracks) processed with vocal-pocket EQ and -19 LUFS loudness normalization, automatically ducking under speech.',
        specs: ['7 genres × 42 tracks', 'Vocal-pocket EQ', 'Automatic voice ducking'],
      },
    ],

    studioTitle: 'Local Studio',
    studioSubtitle:
      'Connected directly to your local backend. Manage books, generation queues, cast voices, and synchronized playback.',
    importBtn: 'Import EPUB / TXT',
    importingBtn: 'Parsing',
    castBtn: 'Cast & Voices',
    settingsBtn: 'Mix Settings',
    libraryLabel: 'Library',
    refreshTitle: 'Refresh library',
    emptyLibrary: 'Click "Import EPUB / TXT" above to add your first book',
    chaptersUnit: 'ch',
    readyProgress: (ready: number, total: number) => `${ready} / ${total} chapters ready`,
    searchPlaceholder: 'Search chapters',
    filterAll: 'All',
    filterReady: 'Ready',
    filterPending: 'Pending',
    statusReady: 'Ready',
    statusAnalyzing: 'Directing',
    statusSynthesizing: 'Synthesizing',
    statusPending: 'Pending',
    statusError: 'Failed',
    playBtn: 'Play',
    playingBtn: 'Selected',
    regenTitle: 'Re-generate chapter with current voices and BGM',
    cancelBtn: 'Cancel',
    generateBtn: 'Generate',
    showingFirst120: 'Showing first 120 chapters — use search to locate any chapter',
    selectBookPrompt: 'Select or import an ebook to begin',
    deleteConfirm: (title: string) => `Delete "${title}" and its local generated audio files?`,

    stageIdleTitle: 'Player Ready',
    stageIdleDesc: 'Select any generated chapter to listen with live synchronized script lines.',
    loadingScript: 'Loading synchronized script…',
    linesUnit: 'lines',
    narratorName: 'Narrator',
    rewindTitle: 'Rewind 15s',
    forwardTitle: 'Forward 15s',
    playTitle: 'Play',
    pauseTitle: 'Pause',

    castDrawerTitle: 'Cast Ledger & Voice Audition',
    castSectionTitle: 'Detected characters (overriding locks voice for future chapter renders)',
    castEmpty: 'No characters indexed yet. Generate Chapter 1 to build the book cast.',
    genderMale: 'M',
    genderFemale: 'F',
    genderUnknown: '?',
    lockedBadge: 'Locked',
    voicePoolTitle: (count: number) => `Voice Presets (${count})`,
    auditionTitle: 'Audition voice',

    settingsDrawerTitle: 'Mix & Intro Settings',
    introWatermarkLabel: 'Intro & Outro Music',
    introWatermarkDesc: 'Add genre-matched intro and outro stingers with voice announcement',
    bgmEnableLabel: 'Background Music',
    bgmEnableDesc: 'Layer mood-matched background tracks underneath chapter narration',
    bgmVolumeLabel: 'Background Music Volume',
    bgmVolLow: '5% subtle',
    bgmVolRec: '24% default',
    bgmVolHigh: '50% loud',
    bgmCredit:
      'Music by Kevin MacLeod (incompetech.com), licensed under CC-BY 4.0, locally processed with vocal-pocket EQ and -19 LUFS.',

    footerDesc: 'Open-source local multi-voice audiobook engine',
    footerNotice: 'For personal, non-commercial use only · BGM: Kevin MacLeod (CC-BY 4.0)',

    toastImported: (title: string, count: number) => `Imported "${title}" (${count} chapters)`,
    toastQueued: (title: string) => `Queued for generation: ${title}`,
    toastCancelled: (title: string) => `Cancelled: ${title}`,
    toastGenreChanged: (name: string) => `Switched BGM genre to ${name}`,
    toastDeleted: (title: string) => `Deleted "${title}"`,
    toastVoiceLocked: 'Character voice updated and locked',
    toastSettingsSaved: 'Settings saved',
    toastScriptFailed: 'Failed to load script',

    moods: {
      calm: 'Calm',
      tense: 'Tense',
      epic: 'Epic',
      romantic: 'Warm',
      melancholy: 'Somber',
      mysterious: 'Mysterious',
    } as Record<string, string>,
    genres: {
      wuxia_xianxia: 'Wuxia & Xianxia',
      western_fantasy: 'Western Fantasy',
      horror_suspense: 'Horror & Suspense',
      scifi_cyber: 'Sci-Fi & Cyber',
      romance_female: 'Romance & Slice',
      slice_of_life: 'Urban Daily',
      history_war: 'History & War',
    } as Record<string, string>,
  },
} as const;

interface I18nContextValue {
  locale: Locale;
  setLocale: (loc: Locale) => void;
  toggleLocale: () => void;
  t: (typeof DICT)[Locale];
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() => {
    try {
      const saved = localStorage.getItem('sonaforge_locale');
      if (saved === 'en' || saved === 'zh') return saved;
    } catch {
      // ignore storage errors
    }
    return 'zh';
  });

  const setLocale = (loc: Locale) => {
    setLocaleState(loc);
    try {
      localStorage.setItem('sonaforge_locale', loc);
    } catch {
      // ignore
    }
  };

  const toggleLocale = () => setLocale(locale === 'zh' ? 'en' : 'zh');

  useEffect(() => {
    document.documentElement.lang = locale === 'zh' ? 'zh-Hans' : 'en';
    document.title = DICT[locale].pageTitle;
  }, [locale]);

  return (
    <I18nContext.Provider value={{ locale, setLocale, toggleLocale, t: DICT[locale] }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used within LocaleProvider');
  return ctx;
}
