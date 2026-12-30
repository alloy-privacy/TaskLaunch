'use client';

import React, { useMemo } from 'react';
import type { DocumentaryChapter, SceneSegment } from '@/lib/timeline-schema';
import { formatTimecode, secondsToFrames } from '@/lib/timeline-utils';

interface TimelineScrubberProps {
  durationSec: number;
  fps: number;
  currentFrame: number;
  chapters: DocumentaryChapter[];
  scenes: SceneSegment[];
  waveformPeaks: number[];
  onSeekFrame: (frame: number) => void;
}

export const TimelineScrubber: React.FC<TimelineScrubberProps> = ({
  durationSec,
  fps,
  currentFrame,
  chapters,
  scenes,
  waveformPeaks,
  onSeekFrame,
}) => {
  const currentSec = currentFrame / fps;
  const playheadPct = Math.max(0, Math.min(100, (currentSec / Math.max(0.001, durationSec)) * 100));

  const ticks = useMemo(() => {
    const out: number[] = [];
    for (let t = 0; t <= durationSec; t += 30) {
      out.push(t);
    }
    return out;
  }, [durationSec]);

  const handleTrackPointer = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const targetFrame = secondsToFrames(ratio * durationSec, fps);
    onSeekFrame(targetFrame);
  };

  return (
    <section
      aria-label="Timeline scrubber"
      className="border-t border-slate-800/80 bg-[#0C1018] px-4 py-1.5 sm:px-6 shrink-0"
    >
      <div className="mb-1 flex items-center justify-between text-[11px] text-slate-400">
        <div className="flex items-center gap-2.5">
          <span className="font-medium text-slate-200">Master Timeline</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular">{scenes.length} cuts</span>
          <span aria-hidden="true">·</span>
          <span>Voice-Over Clock ({formatTimecode(durationSec)})</span>
        </div>
        <div className="hidden items-center gap-4 sm:flex">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-sm bg-sky-400/80" />
            Editorial Motion
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-sm bg-emerald-400/90" />
            Browser / IDE UI
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-full bg-amber-400" />
            SFX Cue
          </span>
        </div>
      </div>

      {/* Scrubbable Multi-Track Surface */}
      <div
        role="slider"
        aria-label="Timeline playhead position"
        aria-valuemin={0}
        aria-valuemax={Math.ceil(durationSec * fps)}
        aria-valuenow={currentFrame}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') onSeekFrame(Math.min(Math.ceil(durationSec * fps) - 1, currentFrame + fps * 2));
          if (e.key === 'ArrowLeft') onSeekFrame(Math.max(0, currentFrame - fps * 2));
        }}
        onClick={handleTrackPointer}
        className="relative select-none rounded-lg border border-slate-800/90 bg-[#080B10] px-0 py-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
      >
        {/* Timecode Ruler */}
        <div className="relative mb-0.5 h-3 border-b border-slate-800/70">
          {ticks.map((sec) => {
            const left = (sec / durationSec) * 100;
            const alignClass = sec === 0 ? 'translate-x-1' : sec >= durationSec - 5 ? '-translate-x-full' : '-translate-x-1/2';
            return (
              <span
                key={sec}
                style={{ left: `${left}%` }}
                className={`absolute top-0 ${alignClass} font-mono-tabular text-[9px] text-slate-500 whitespace-nowrap leading-none`}
              >
                {formatTimecode(sec).slice(0, 5)}
              </span>
            );
          })}
        </div>

        {/* Chapter Track */}
        <div className="relative mb-0.5 flex h-4 overflow-hidden px-0.5">
          {chapters.map((ch) => {
            const left = (ch.startSec / durationSec) * 100;
            const width = ((ch.endSec - ch.startSec) / durationSec) * 100;
            const isActive = currentSec >= ch.startSec && currentSec < ch.endSec;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSeekFrame(secondsToFrames(ch.startSec, fps));
                }}
                style={{
                  left: `${left}%`,
                  width: `${width}%`,
                  borderBottomColor: ch.accentColor,
                }}
                className={`absolute top-0 h-full overflow-hidden border-r border-slate-900 border-b-2 px-1.5 text-left text-[9.5px] font-medium transition-colors whitespace-nowrap truncate ${
                  isActive ? 'bg-slate-800 text-white' : 'bg-slate-900/70 text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
                }`}
                title={`${ch.number}. ${ch.title}`}
              >
                {ch.number} {ch.title}
              </button>
            );
          })}
        </div>

        {/* Visual Mode Cuts Track */}
        <div className="relative mb-0.5 h-3">
          {scenes.map((scene) => {
            const left = (scene.startSec / durationSec) * 100;
            const width = Math.max(0.35, ((scene.endSec - scene.startSec) / durationSec) * 100);
            const active = currentSec >= scene.startSec && currentSec < scene.endSec;
            const isUi = scene.mode === 'computer-ui';
            return (
              <div
                key={scene.id}
                style={{
                  left: `${left}%`,
                  width: `${width}%`,
                  backgroundColor: isUi
                    ? active
                      ? '#10B981'
                      : 'rgba(16,185,129,0.45)'
                    : active
                    ? '#38BDF8'
                    : 'rgba(56,189,248,0.28)',
                }}
                className="absolute top-0 h-full border-r border-[#080B10] transition-opacity"
                title={`${scene.id}: ${scene.headline} (${scene.transition})`}
              />
            );
          })}
        </div>

        {/* Real Extracted Voice-Over Waveform Track + SFX Cues */}
        <div className="relative flex h-7 items-center gap-px overflow-hidden px-0.5">
          {waveformPeaks.map((amp, i) => {
            const pct = (i / Math.max(1, waveformPeaks.length)) * 100;
            const played = pct <= playheadPct;
            return (
              <div
                key={i}
                style={{ height: `${Math.max(12, Math.round(amp * 100))}%` }}
                className={`flex-1 rounded-[1px] ${
                  played ? 'bg-sky-400/80' : 'bg-slate-600/45'
                }`}
              />
            );
          })}
          {/* SFX Cue dots */}
          {scenes.flatMap((scene) =>
            scene.sfx.map((cue, idx) => {
              const t = scene.startSec + cue.offsetSec;
              const left = Math.min(99.8, (t / durationSec) * 100);
              return (
                <div
                  key={`${scene.id}-${idx}`}
                  style={{ left: `${left}%` }}
                  className="pointer-events-none absolute bottom-0.5 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-amber-400/90"
                  title={`${cue.id} @ ${formatTimecode(t)}`}
                />
              );
            })
          )}
        </div>

        {/* Playhead Marker */}
        <div
          style={{ left: `${playheadPct}%` }}
          className="pointer-events-none absolute bottom-0 top-0 z-10 w-[2px] -translate-x-1/2 bg-white shadow-[0_0_8px_rgba(255,255,255,0.65)]"
        >
          <div className="absolute -top-0.5 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-sm bg-white" />
        </div>
      </div>
    </section>
  );
};
