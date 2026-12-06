import { useEffect, useMemo, useRef } from 'react';
import knobCapImg from '../assets/hw/knob_cap.png';

interface RotaryDialProps {
  label?: string;
  valueText?: string;
  /** 0..1 normalized position */
  normalized: number;
  onClick: () => void;
  title?: string;
  compact?: boolean;
}

/** Precision 3D machined-aluminum rotary knob (49 dense radial ticks + 3D rendered PNG cap + rotating engraved pointer) */
export function RotaryDial({
  label,
  valueText,
  normalized,
  onClick,
  title,
  compact = false,
}: RotaryDialProps) {
  const dragStartY = useRef<number | null>(null);
  const didDrag = useRef(false);

  const clamped = Math.max(0, Math.min(1, normalized));
  const angle = -135 + clamped * 270;

  // 49 dense radial ticks covering -150deg..+150deg (matching concept dial density)
  const ticks = useMemo(() => Array.from({ length: 49 }, (_, i) => -150 + (i / 48) * 300), []);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    dragStartY.current = e.clientY;
    didDrag.current = false;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (dragStartY.current === null) return;
    const dy = dragStartY.current - e.clientY;
    if (Math.abs(dy) >= 18) {
      didDrag.current = true;
      dragStartY.current = e.clientY;
      onClick();
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (dragStartY.current !== null) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore if not captured
      }
      dragStartY.current = null;
    }
  };

  const handleClick = () => {
    if (didDrag.current) {
      didDrag.current = false;
      return;
    }
    onClick();
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      title={title ?? label}
      className="group flex cursor-ns-resize items-center gap-2 text-left outline-none select-none"
    >
      <div className={`relative shrink-0 ${compact ? 'h-[74px] w-[74px]' : 'h-[82px] w-[82px]'}`}>
        {/* 49 Crisp Vector Radial Dial Ticks */}
        <svg viewBox="0 0 92 92" className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
          {ticks.map((deg, idx) => {
            const rad = ((deg - 90) * Math.PI) / 180;
            const isMajor = idx % 6 === 0;
            const r1 = 30;
            const r2 = isMajor ? 43 : 40;
            const x1 = 46 + Math.cos(rad) * r1;
            const y1 = 46 + Math.sin(rad) * r1;
            const x2 = 46 + Math.cos(rad) * r2;
            const y2 = 46 + Math.sin(rad) * r2;
            return (
              <line
                key={deg}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={isMajor ? '#2b2722' : 'rgba(43, 39, 34, 0.56)'}
                strokeWidth={isMajor ? 1.1 : 0.75}
                strokeLinecap="round"
              />
            );
          })}
        </svg>

        {/* 3x Photorealistic 3D Rendered Aluminum Knob Cap (with built-in bevel & directional shadow) */}
        <img
          src={knobCapImg}
          alt=""
          draggable={false}
          className="pointer-events-none absolute top-1/2 left-1/2 h-[88%] w-[88%] max-w-none -translate-x-1/2 -translate-y-1/2 object-contain"
        />

        {/* Rotating Engraved Indicator Line Overlay */}
        <svg viewBox="0 0 92 92" className="pointer-events-none absolute inset-0 h-full w-full">
          <g
            style={{
              transform: `rotate(${angle}deg)`,
              transformOrigin: '46px 46px',
              transition: 'transform 200ms cubic-bezier(0.23, 1, 0.32, 1)',
            }}
          >
            <line
              x1="46.7"
              y1="38.5"
              x2="46.7"
              y2="25.5"
              stroke="rgba(255,255,255,0.52)"
              strokeWidth="1.3"
              strokeLinecap="round"
            />
            <line
              x1="46"
              y1="38.5"
              x2="46"
              y2="25.3"
              stroke="#1f1c18"
              strokeWidth="2.1"
              strokeLinecap="round"
            />
          </g>
        </svg>
      </div>

      {(valueText || label) && (
        <div className="min-w-0">
          {valueText && (
            <div className="font-mono-data text-xs font-semibold text-[#18181b] group-hover:text-[var(--signal)]">
              {valueText}
            </div>
          )}
          {label && <div className="text-[11px] font-medium text-[#57554f]">{label}</div>}
        </div>
      )}
    </button>
  );
}

interface WaveformScrubberProps {
  currentTime: number;
  duration: number;
  isPlaying: boolean;
  analyser: AnalyserNode | null;
  seedKey: number;
  variant: 'oled' | 'alabaster';
  onSeek: (sec: number) => void;
}

/** High-density acoustic waveform scrubber (crisp 210 copper-amber needles in OLED mode) */
export function WaveformScrubber({
  currentTime,
  duration,
  isPlaying,
  analyser,
  seedKey,
  variant,
  onSeek,
}: WaveformScrubberProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const barCount = variant === 'oled' ? 210 : 96;

  const staticEnvelope = useMemo(() => {
    const arr: number[] = [];
    let s = (seedKey * 9301 + 49297) % 233280;
    for (let i = 0; i < barCount; i++) {
      s = (s * 9301 + 49297) % 233280;
      const rand = s / 233280;
      const nx = i / (barCount - 1);
      // Organic multi-phrase voice cadence tapering cleanly at both ends
      const macro =
        0.22 +
        0.78 *
          Math.abs(
            Math.sin(nx * Math.PI * 5.2 + seedKey * 0.6) *
              Math.cos(nx * Math.PI * 2.1 - seedKey * 0.25),
          );
      const syllabic = 0.55 + 0.45 * Math.abs(Math.sin(nx * Math.PI * 19.5 + seedKey));
      const edge = Math.sin(nx * Math.PI) ** 0.72;
      const val = (0.12 + rand * 0.88) * macro * syllabic * edge;
      arr.push(Math.max(0.03, Math.min(0.96, val)));
    }
    return arr;
  }, [seedKey, barCount]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let phase = 0;
    const freqBins = new Uint8Array(64);
    let viewW = 0;
    let viewH = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      viewW = rect.width || canvas.clientWidth || 620;
      viewH = rect.height || canvas.clientHeight || 128;
      canvas.width = Math.max(1, Math.floor(viewW * dpr));
      canvas.height = Math.max(1, Math.floor(viewH * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    function render() {
      phase += 0.065;
      const w = viewW;
      const h = viewH;
      if (w < 2 || h < 2) return;
      ctx!.clearRect(0, 0, w, h);

      const progress = duration > 0 ? Math.max(0, Math.min(1, currentTime / duration)) : 0;

      let liveEnergy = 0;
      if (isPlaying && analyser) {
        analyser.getByteFrequencyData(freqBins);
        let sum = 0;
        for (let i = 0; i < 32; i++) sum += freqBins[i];
        liveEnergy = sum / (32 * 255);
      }

      if (variant === 'oled') {
        const mainCenterY = h * 0.45;
        const maxHalfH = h * 0.41;
        const step = w / barCount;
        const needleW = Math.max(1.1, Math.min(1.8, step * 0.48));

        // Crisp warm horizontal baseline
        ctx!.strokeStyle = 'rgba(220, 96, 48, 0.28)';
        ctx!.lineWidth = 1;
        ctx!.beginPath();
        ctx!.moveTo(0, mainCenterY);
        ctx!.lineTo(w, mainCenterY);
        ctx!.stroke();

        // Crisp 210-needle copper-amber mirrored waveform (no muddy blur)
        for (let i = 0; i < barCount; i++) {
          const nx = i / (barCount - 1);
          const isPlayed = nx <= progress;
          const distToHead = Math.abs(nx - progress);

          let amp = staticEnvelope[i];
          if (isPlaying && distToHead < 0.08) {
            const boost = (1 - distToHead / 0.08) * (0.24 + liveEnergy * 0.55);
            amp = Math.min(0.98, amp + boost * (0.6 + 0.4 * Math.sin(phase + i * 0.7)));
          }

          const halfH = Math.max(1.2, amp * maxHalfH);
          const x = i * step;

          if (distToHead < 0.008 && progress > 0) {
            ctx!.fillStyle = '#ffbe94';
          } else if (isPlayed) {
            ctx!.fillStyle = '#ef6a33';
          } else {
            ctx!.fillStyle = 'rgba(216, 94, 48, 0.82)';
          }
          ctx!.fillRect(x, mainCenterY - halfH, needleW, halfH * 2);
        }

        // Secondary bottom micro-spectrum trace nestled cleanly along the bottom
        const subY = h - 3;
        const subMaxH = h * 0.16;
        const subStart = w * 0.18;
        const subEnd = w * 0.80;
        const subCount = 110;
        const subStep = (subEnd - subStart) / subCount;
        ctx!.strokeStyle = 'rgba(216, 94, 48, 0.25)';
        ctx!.beginPath();
        ctx!.moveTo(subStart, subY);
        ctx!.lineTo(subEnd, subY);
        ctx!.stroke();

        for (let i = 0; i < subCount; i++) {
          const env = staticEnvelope[Math.floor((i / subCount) * barCount)];
          const liveMod = isPlaying ? 0.65 + 0.35 * Math.sin(phase * 1.4 + i * 0.5) : 0.82;
          const sh = Math.max(1.2, env * subMaxH * liveMod);
          ctx!.fillStyle = 'rgba(228, 102, 52, 0.78)';
          ctx!.fillRect(subStart + i * subStep, subY - sh, Math.max(1.0, subStep * 0.46), sh);
        }
      } else {
        // Alabaster clean vertical bar scrubber
        const gap = 3;
        const barW = Math.max(2, (w - gap * (barCount - 1)) / barCount);
        for (let i = 0; i < barCount; i++) {
          const nx = i / (barCount - 1);
          const isPlayed = nx <= progress;
          const distToHead = Math.abs(nx - progress);

          let amp = staticEnvelope[i];
          if (isPlaying && distToHead < 0.08) {
            const boost = (1 - distToHead / 0.08) * (0.25 + liveEnergy * 0.55);
            amp = Math.min(0.98, amp + boost * (0.6 + 0.4 * Math.sin(phase + i)));
          }

          const barH = Math.max(3, amp * (h - 8));
          const x = i * (barW + gap);
          const y = (h - barH) / 2;

          ctx!.fillStyle = isPlayed ? '#e85d2a' : '#d6d3cb';
          ctx!.beginPath();
          ctx!.roundRect(x, y, barW, barH, barW / 2);
          ctx!.fill();
        }
      }

      if (isPlaying) {
        rafId = requestAnimationFrame(render);
      }
    }

    resize();
    render();
    const ro = new ResizeObserver(() => {
      resize();
      render();
    });
    ro.observe(canvas);
    window.addEventListener('resize', resize);

    if (isPlaying) {
      rafId = requestAnimationFrame(render);
    }

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, [currentTime, duration, isPlaying, analyser, staticEnvelope, variant, barCount]);

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    onSeek(ratio * duration);
  };

  const progress = duration > 0 ? Math.max(0, Math.min(1, currentTime / duration)) : 0;

  return (
    <div
      onClick={handleClick}
      className="relative h-full w-full cursor-pointer select-none"
      role="slider"
      aria-label="Audio waveform scrubber"
      aria-valuemin={0}
      aria-valuemax={Math.round(duration)}
      aria-valuenow={Math.round(currentTime)}
    >
      {variant === 'oled' && !isPlaying ? (
        <svg
          viewBox="0 0 800 138"
          preserveAspectRatio="none"
          className="h-full w-full"
          aria-hidden="true"
        >
          {/* Crisp warm horizontal baseline */}
          <line x1="0" y1="62" x2="800" y2="62" stroke="rgba(220, 96, 48, 0.28)" strokeWidth="1" />
          {/* 210 crisp copper-amber mirrored needles */}
          {staticEnvelope.map((amp, i) => {
            const nx = i / (barCount - 1);
            const isPlayed = nx <= progress;
            const distToHead = Math.abs(nx - progress);
            const halfH = Math.max(1.4, amp * 56);
            const x = nx * 796 + 2;
            const fill =
              distToHead < 0.008 && progress > 0
                ? '#ffc49b'
                : isPlayed
                  ? '#f06b34'
                  : 'rgba(218, 94, 48, 0.84)';
            return (
              <rect
                key={i}
                x={x}
                y={62 - halfH}
                width={1.75}
                height={halfH * 2}
                rx={0.5}
                fill={fill}
              />
            );
          })}
          {/* Secondary bottom micro-spectrum trace */}
          <line x1="144" y1="134" x2="640" y2="134" stroke="rgba(216, 94, 48, 0.28)" strokeWidth="1" />
          {Array.from({ length: 108 }, (_, i) => {
            const env = staticEnvelope[Math.floor((i / 108) * barCount)];
            const sh = Math.max(1.5, env * 22);
            const x = 144 + (i / 108) * 496;
            return (
              <rect
                key={`sub-${i}`}
                x={x}
                y={134 - sh}
                width={1.7}
                height={sh}
                fill="rgba(228, 102, 52, 0.78)"
              />
            );
          })}
        </svg>
      ) : (
        <canvas ref={canvasRef} className="h-full w-full" />
      )}
    </div>
  );
}
