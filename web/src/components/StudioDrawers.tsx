import { useRef, useState } from 'react';
import { Lock, Play, Sliders, Square, Users, X } from 'lucide-react';
import {
  api,
  type Character,
  type StudioSettings,
  type VoicePreset,
} from '../lib/api';
import { useI18n } from '../lib/i18n';

interface CastDrawerProps {
  open: boolean;
  onClose: () => void;
  characters: Character[];
  voices: VoicePreset[];
  onAssignVoice: (characterId: number, voiceId: string) => Promise<void>;
}

export function CastDrawer({
  open,
  onClose,
  characters,
  voices,
  onAssignVoice,
}: CastDrawerProps) {
  const { t } = useI18n();
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null);
  const [savingCharId, setSavingCharId] = useState<number | null>(null);

  if (!open) return null;

  const togglePreview = (voiceId: string) => {
    const audio = previewAudioRef.current;
    if (!audio) return;
    if (playingVoiceId === voiceId && !audio.paused) {
      audio.pause();
      setPlayingVoiceId(null);
      return;
    }
    audio.src = api.getVoicePreviewUrl(voiceId);
    audio.play().catch(() => {});
    setPlayingVoiceId(voiceId);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/30 backdrop-blur-xs">
      <audio
        ref={previewAudioRef}
        onEnded={() => setPlayingVoiceId(null)}
        onPause={() => setPlayingVoiceId(null)}
      />
      <div className="flex h-full w-full max-w-lg flex-col border-l border-[var(--hairline-strong)] bg-[var(--bg-chassis)] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--hairline)] pb-4">
          <div className="flex items-center gap-2.5">
            <Users className="h-5 w-5 text-[var(--signal)]" strokeWidth={1.75} />
            <h3 className="text-base font-semibold text-[var(--ink-primary)]">
              {t.castDrawerTitle}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-tactile flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[var(--hairline)] bg-[var(--bg-paper)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex-1 space-y-6 overflow-y-auto pr-1">
          <div>
            <div className="mb-2.5 text-xs font-medium text-[var(--ink-secondary)]">
              {t.castSectionTitle}
            </div>
            {characters.length === 0 ? (
              <div className="rounded-xl border border-[var(--hairline)] bg-[var(--bg-well)] p-4 text-xs text-[var(--ink-muted)]">
                {t.castEmpty}
              </div>
            ) : (
              <div className="space-y-2.5">
                {characters.map((ch) => (
                  <div
                    key={ch.id}
                    className="rounded-xl border border-[var(--hairline)] bg-[var(--bg-paper)] p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-[var(--ink-primary)]">
                          {ch.name}
                        </span>
                        <span className="rounded bg-[var(--bg-well)] px-1.5 py-0.5 text-[10px] text-[var(--ink-secondary)]">
                          {ch.gender === 'female'
                            ? t.genderFemale
                            : ch.gender === 'male'
                              ? t.genderMale
                              : t.genderUnknown}
                        </span>
                        {Boolean(ch.voice_locked) && (
                          <span className="inline-flex items-center gap-1 text-[10px] text-[var(--signal)]">
                            <Lock className="h-3 w-3" />
                            <span>{t.lockedBadge}</span>
                          </span>
                        )}
                      </div>
                      <select
                        value={ch.voice_id}
                        disabled={savingCharId === ch.id}
                        onChange={async (e) => {
                          setSavingCharId(ch.id);
                          try {
                            await onAssignVoice(ch.id, e.target.value);
                          } finally {
                            setSavingCharId(null);
                          }
                        }}
                        className="rounded-lg border border-[var(--hairline-strong)] bg-white px-2.5 py-1.5 text-xs text-[var(--ink-primary)]"
                      >
                        {voices.map((v) => (
                          <option key={v.voice_id} value={v.voice_id}>
                            {v.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    {ch.personality && (
                      <p className="mt-1.5 text-xs text-[var(--ink-muted)]">{ch.personality}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <div className="mb-2.5 text-xs font-medium text-[var(--ink-secondary)]">
              {t.voicePoolTitle(voices.length)}
            </div>
            <div className="space-y-2">
              {voices.map((v) => {
                const isPlaying = playingVoiceId === v.voice_id;
                return (
                  <div
                    key={v.voice_id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[var(--hairline)] bg-[var(--bg-paper)] px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-medium text-[var(--ink-primary)]">
                          {v.name}
                        </span>
                        <span className="font-mono-data text-[10px] text-[var(--ink-muted)]">
                          {v.tier}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-[var(--ink-muted)]">
                        {v.description}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => togglePreview(v.voice_id)}
                      className={`btn-tactile flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border ${
                        isPlaying
                          ? 'border-[var(--signal)] bg-[var(--signal)] text-white'
                          : 'border-[var(--hairline-strong)] bg-white text-[var(--ink-primary)] hover:border-[var(--signal)]'
                      }`}
                      title={t.auditionTitle}
                    >
                      {isPlaying ? (
                        <Square className="h-3 w-3 fill-current" />
                      ) : (
                        <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface SettingsDrawerProps {
  open: boolean;
  onClose: () => void;
  settings: StudioSettings | null;
  onUpdate: (patch: Partial<StudioSettings>) => Promise<void>;
}

export function SettingsDrawer({
  open,
  onClose,
  settings,
  onUpdate,
}: SettingsDrawerProps) {
  const { t } = useI18n();
  if (!open || !settings) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/30 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-md flex-col border-l border-[var(--hairline-strong)] bg-[var(--bg-chassis)] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--hairline)] pb-4">
          <div className="flex items-center gap-2.5">
            <Sliders className="h-5 w-5 text-[var(--signal)]" strokeWidth={1.75} />
            <h3 className="text-base font-semibold text-[var(--ink-primary)]">
              {t.settingsDrawerTitle}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-tactile flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[var(--hairline)] bg-[var(--bg-paper)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-6 space-y-4">
          <div className="flex items-center justify-between rounded-xl border border-[var(--hairline)] bg-[var(--bg-paper)] p-4">
            <div>
              <div className="text-sm font-medium text-[var(--ink-primary)]">
                {t.introWatermarkLabel}
              </div>
              <div className="mt-0.5 text-xs text-[var(--ink-muted)]">
                {t.introWatermarkDesc}
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.enable_intro_watermark}
              onChange={(e) => onUpdate({ enable_intro_watermark: e.target.checked })}
              className="h-4 w-4 cursor-pointer accent-[var(--signal)]"
            />
          </div>

          <div className="flex items-center justify-between rounded-xl border border-[var(--hairline)] bg-[var(--bg-paper)] p-4">
            <div>
              <div className="text-sm font-medium text-[var(--ink-primary)]">
                {t.bgmEnableLabel}
              </div>
              <div className="mt-0.5 text-xs text-[var(--ink-muted)]">
                {t.bgmEnableDesc}
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.enable_bgm}
              onChange={(e) => onUpdate({ enable_bgm: e.target.checked })}
              className="h-4 w-4 cursor-pointer accent-[var(--signal)]"
            />
          </div>

          <div className="rounded-xl border border-[var(--hairline)] bg-[var(--bg-paper)] p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-[var(--ink-primary)]">{t.bgmVolumeLabel}</span>
              <span className="font-mono-data text-xs text-[var(--signal)]">
                {Math.round(settings.bgm_volume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.05}
              max={0.5}
              step={0.02}
              value={settings.bgm_volume}
              onChange={(e) => onUpdate({ bgm_volume: Number(e.target.value) })}
              className="acoustic-range mt-3 w-full cursor-pointer"
            />
            <div className="mt-2 flex justify-between font-mono-data text-[10px] text-[var(--ink-muted)]">
              <span>{t.bgmVolLow}</span>
              <span>{t.bgmVolRec}</span>
              <span>{t.bgmVolHigh}</span>
            </div>
          </div>

          <div className="rounded-xl border border-[var(--hairline)] bg-[var(--bg-well)] p-4 text-xs leading-relaxed text-[var(--ink-muted)]">
            {t.bgmCredit}
          </div>
        </div>
      </div>
    </div>
  );
}
