'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Player, type PlayerRef } from '@remotion/player';
import {
  ChevronLeft,
  ChevronRight,
  Monitor,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Subtitles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { DocumentaryComposition } from '@/video/DocumentaryComposition';
import { DOCUMENTARY_PROJECT } from '@/lib/documentary-timeline';
import type { AssetManifest } from '@/lib/timeline-schema';
import { formatTimecode, getChapterAtTime, getSceneAtTime, secondsToFrames } from '@/lib/timeline-utils';
import { TimelineScrubber } from './TimelineScrubber';
import { AssetsVault } from './AssetsVault';
import { ExportPipeline } from './ExportPipeline';

type StudioView = 'preview' | 'assets' | 'export';

interface VideoStudioAppProps {
  initialManifest: AssetManifest | null;
  initialWorkflowYaml: string;
  initialProviders: Record<string, boolean>;
}

const SPEEDS = [0.5, 1, 1.5, 2];

export const VideoStudioApp: React.FC<VideoStudioAppProps> = ({
  initialManifest,
  initialWorkflowYaml,
  initialProviders,
}) => {
  const playerRef = useRef<PlayerRef | null>(null);
  const [view, setView] = useState<StudioView>('preview');
  const [currentFrame, setCurrentFrame] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [showSubtitles, setShowSubtitles] = useState(true);
  const [sfxGain, setSfxGain] = useState(1);
  const [speedIdx, setSpeedIdx] = useState(1);
  const playbackRate = SPEEDS[speedIdx];

  const project = DOCUMENTARY_PROJECT;
  const currentSec = currentFrame / project.fps;
  const activeScene = useMemo(() => getSceneAtTime(project.scenes, currentSec), [project.scenes, currentSec]);
  const activeChapter = useMemo(() => getChapterAtTime(project.chapters, currentSec), [project.chapters, currentSec]);

  const waveformPeaks = useMemo(
    () =>
      initialManifest?.voiceover.waveformPeaks?.length
        ? initialManifest.voiceover.waveformPeaks
        : Array.from({ length: 240 }, (_, i) => Number((0.25 + 0.55 * Math.abs(Math.sin(i * 0.25))).toFixed(3))),
    [initialManifest]
  );

  // Sync Remotion Player events -> React timeline playhead
  useEffect(() => {
    const p = playerRef.current;
    if (!p) return;
    const onFrame = (e: { detail: { frame: number } }) => setCurrentFrame(e.detail.frame);
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onEnded = () => setIsPlaying(false);

    p.addEventListener('frameupdate', onFrame);
    p.addEventListener('play', onPlay);
    p.addEventListener('pause', onPause);
    p.addEventListener('ended', onEnded);
    return () => {
      p.removeEventListener('frameupdate', onFrame);
      p.removeEventListener('play', onPlay);
      p.removeEventListener('pause', onPause);
      p.removeEventListener('ended', onEnded);
    };
  }, [view]);

  const seekToFrame = useCallback(
    (frame: number) => {
      const clamped = Math.max(0, Math.min(project.durationInFrames - 1, Math.round(frame)));
      setCurrentFrame(clamped);
      playerRef.current?.seekTo(clamped);
    },
    [project.durationInFrames]
  );

  const togglePlay = useCallback(() => {
    const p = playerRef.current;
    if (!p) return;
    if (p.isPlaying()) p.pause();
    else p.play();
  }, []);

  // Space bar play/pause + arrow frame stepping in preview view
  useEffect(() => {
    if (view !== 'preview') return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'j' || e.key === 'J') {
        seekToFrame(currentFrame - project.fps * 5);
      } else if (e.key === 'l' || e.key === 'L') {
        seekToFrame(currentFrame + project.fps * 5);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [view, togglePlay, seekToFrame, currentFrame, project.fps]);

  const inputProps = useMemo(
    () => ({
      project,
      sfxGain,
      showSubtitles,
      muted,
    }),
    [project, sfxGain, showSubtitles, muted]
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#090C12] text-slate-100">
      {/* Clean 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-slate-800/80 bg-[#090C12]/95 px-4 py-3 backdrop-blur sm:px-6">
        <a
          href="#studio"
          onClick={(e) => {
            e.preventDefault();
            setView('preview');
          }}
          className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0 sm:text-lg"
        >
          Kinetix DocuStudio
        </a>

        <nav aria-label="Studio workspace views" className="flex items-center gap-1 rounded-lg border border-slate-800 bg-[#0D121B] p-1">
          {(
            [
              { id: 'preview', label: 'Preview' },
              { id: 'assets', label: 'Assets' },
              { id: 'export', label: 'Export' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setView(item.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 sm:px-4 ${
                view === item.id ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <button
          type="button"
          onClick={() => setView('export')}
          className="hidden rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400 whitespace-nowrap shrink-0 sm:inline-flex"
        >
          Export MP4
        </button>
      </header>

      {/* Main Workspace */}
      <main id="studio" className="flex flex-1 flex-col">
        {view === 'preview' && (
          <div className="flex flex-1 flex-col justify-between lg:h-[calc(100vh-57px)] lg:overflow-hidden">
            {/* Upper Split: Remotion Stage + Scene Inspector */}
            <div className="grid min-h-0 flex-1 grid-cols-1 gap-0 lg:grid-cols-[1fr_330px]">
              {/* Left: 16:9 Live Preview Stage + Transport */}
              <div className="flex min-h-0 flex-col justify-center bg-[#070A10] px-4 py-3 sm:px-6">
                <div className="mx-auto flex w-full max-w-[960px] flex-col">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="truncate font-medium text-slate-200">{project.title}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular whitespace-nowrap">1920×1080</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular whitespace-nowrap">{project.fps} fps</span>
                    </div>
                    <div className="font-mono-tabular whitespace-nowrap text-slate-300">
                      {activeChapter ? `${activeChapter.number} ${activeChapter.title}` : ''}
                    </div>
                  </div>

                  {/* Embedded Remotion Live Preview Player */}
                  <div
                    data-testid="remotion-stage"
                    className="relative aspect-video w-full overflow-hidden rounded-xl border border-slate-800/90 bg-black shadow-2xl"
                  >
                    <Player
                      ref={playerRef}
                      component={DocumentaryComposition}
                      inputProps={inputProps}
                      durationInFrames={project.durationInFrames}
                      compositionWidth={project.width}
                      compositionHeight={project.height}
                      fps={project.fps}
                      playbackRate={playbackRate}
                      acknowledgeRemotionLicense
                      clickToPlay
                      style={{
                        width: '100%',
                        height: '100%',
                      }}
                    />
                  </div>

                  {/* Precision Transport Bar */}
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800/80 bg-[#0C1119] px-4 py-2">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => seekToFrame(currentFrame - project.fps * 5)}
                        aria-label="Jump back 5 seconds"
                        className="rounded-md p-2 text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
                      >
                        <SkipBack size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => seekToFrame(currentFrame - 1)}
                        aria-label="Previous frame"
                        className="rounded-md p-2 text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
                      >
                        <ChevronLeft size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={togglePlay}
                        aria-label={isPlaying ? 'Pause preview' : 'Play preview'}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-sky-500 text-slate-950 transition-colors hover:bg-sky-400"
                      >
                        {isPlaying ? <Pause size={16} /> : <Play size={16} className="translate-x-[1px]" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => seekToFrame(currentFrame + 1)}
                        aria-label="Next frame"
                        className="rounded-md p-2 text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
                      >
                        <ChevronRight size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => seekToFrame(currentFrame + project.fps * 5)}
                        aria-label="Jump forward 5 seconds"
                        className="rounded-md p-2 text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
                      >
                        <SkipForward size={15} />
                      </button>

                      <div className="ml-2 font-mono-tabular text-xs text-slate-200 whitespace-nowrap">
                        <span>{formatTimecode(currentSec, true, project.fps)}</span>
                        <span className="mx-1.5 text-slate-600">/</span>
                        <span className="text-slate-400">{formatTimecode(project.durationSec, true, project.fps)}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setSpeedIdx((i) => (i + 1) % SPEEDS.length)}
                        className="rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 font-mono-tabular text-xs text-slate-200 hover:border-slate-500 whitespace-nowrap"
                        aria-label="Cycle playback speed"
                      >
                        {playbackRate}x
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowSubtitles((s) => !s)}
                        aria-label={showSubtitles ? 'Hide subtitles' : 'Show subtitles'}
                        className={`rounded-md p-2 transition-colors ${
                          showSubtitles ? 'bg-slate-800 text-sky-300' : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <Subtitles size={16} />
                      </button>

                      <div className="hidden items-center gap-2 sm:flex">
                        <label htmlFor="sfx-gain" className="text-[11px] text-slate-400 whitespace-nowrap">
                          SFX
                        </label>
                        <input
                          id="sfx-gain"
                          type="range"
                          min={0}
                          max={1.5}
                          step={0.1}
                          value={sfxGain}
                          onChange={(e) => setSfxGain(parseFloat(e.target.value))}
                          className="h-1.5 w-20 accent-amber-400"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => setMuted((m) => !m)}
                        aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                        className="rounded-md p-2 text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
                      >
                        {muted ? <VolumeX size={16} className="text-red-400" /> : <Volume2 size={16} />}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right: Scene Inspector & Chapter Navigation */}
              <aside className="flex min-h-0 flex-col overflow-hidden border-t border-slate-800/80 bg-[#0B0F17] lg:border-l lg:border-t-0">
                {activeScene && (
                  <div className="border-b border-slate-800/80 p-4 shrink-0">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span className="font-mono-tabular uppercase tracking-wide text-slate-300">
                        Scene {String(activeScene.index + 1).padStart(2, '0')} / {project.scenes.length}
                      </span>
                      <span className={activeScene.mode === 'computer-ui' ? 'text-emerald-400' : 'text-sky-400'}>
                        {activeScene.mode === 'computer-ui' ? 'Browser UI' : 'Editorial Motion'}
                      </span>
                    </div>

                    <h2 className="mt-2 font-display text-lg font-bold leading-snug text-white">
                      {activeScene.headline}
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">
                      “{activeScene.narrationCue}”
                    </p>

                    <div className="mt-4 space-y-2 border-t border-slate-800/70 pt-3 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Timecode</span>
                        <span className="font-mono-tabular text-slate-300">
                          {formatTimecode(activeScene.startSec)} – {formatTimecode(activeScene.endSec)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Transition</span>
                        <span className="font-mono-tabular text-slate-300">{activeScene.transition}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Layout</span>
                        <span className="font-mono-tabular text-slate-300">{activeScene.layout}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">SFX cues</span>
                        <span className="font-mono-tabular text-amber-300">
                          {activeScene.sfx.map((c) => c.id).join(', ') || 'None'}
                        </span>
                      </div>
                    </div>

                    {activeScene.image && (
                      <div className="mt-4 overflow-hidden rounded-lg border border-slate-800 bg-black">
                        <img
                          src={activeScene.image}
                          alt={activeScene.headline}
                          className="h-28 w-full object-cover opacity-90"
                        />
                      </div>
                    )}
                    {activeScene.mode === 'computer-ui' && !activeScene.image && (
                      <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-950/20 px-3 py-2.5 text-xs text-emerald-200">
                        <Monitor size={15} />
                        <span className="truncate font-mono-tabular">{activeScene.browserUrl}</span>
                      </div>
                    )}
                  </div>
                )}

                {/* Chapter Jump List */}
                <div className="flex-1 overflow-y-auto p-5">
                  <div className="mb-3 text-xs font-semibold text-slate-300">Chapters</div>
                  <div className="space-y-1.5">
                    {project.chapters.map((ch) => {
                      const active = activeChapter?.id === ch.id;
                      return (
                        <button
                          key={ch.id}
                          type="button"
                          onClick={() => seekToFrame(secondsToFrames(ch.startSec, project.fps))}
                          className={`flex w-full items-start justify-between gap-2 rounded-lg px-3 py-2 text-left transition-colors ${
                            active
                              ? 'bg-slate-800/90 text-white'
                              : 'text-slate-400 hover:bg-slate-800/40 hover:text-slate-200'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 text-xs font-medium">
                              <span
                                className="font-mono-tabular"
                                style={{ color: ch.accentColor }}
                              >
                                {ch.number}
                              </span>
                              <span className="truncate">{ch.title}</span>
                            </div>
                            <div className="mt-0.5 truncate text-[11px] text-slate-500">
                              {ch.subtitle}
                            </div>
                          </div>
                          <span className="font-mono-tabular text-[11px] text-slate-500 shrink-0">
                            {formatTimecode(ch.startSec).slice(0, 5)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </aside>
            </div>

            {/* Bottom Interactive Multi-Track Timeline */}
            <TimelineScrubber
              durationSec={project.durationSec}
              fps={project.fps}
              currentFrame={currentFrame}
              chapters={project.chapters}
              scenes={project.scenes}
              waveformPeaks={waveformPeaks}
              onSeekFrame={seekToFrame}
            />
          </div>
        )}

        {view === 'assets' && <AssetsVault manifest={initialManifest} />}

        {view === 'export' && (
          <ExportPipeline
            workflowYaml={initialWorkflowYaml}
            configuredProviders={initialProviders}
          />
        )}
      </main>
    </div>
  );
};
