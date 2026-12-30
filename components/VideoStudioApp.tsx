'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Player, type PlayerRef } from '@remotion/player';
import {
  ChevronLeft,
  ChevronRight,
  Film,
  Keyboard,
  Monitor,
  Pause,
  PencilLine,
  Play,
  SkipBack,
  SkipForward,
  Subtitles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { DocumentaryComposition } from '@/video/DocumentaryComposition';
import { DOCUMENTARY_PROJECT } from '@/lib/documentary-timeline';
import type { AssetManifest, DocumentaryProject, SceneSegment } from '@/lib/timeline-schema';
import { formatTimecode, getChapterAtTime, getSceneAtTime, secondsToFrames } from '@/lib/timeline-utils';
import { TimelineScrubber } from './TimelineScrubber';
import { AssetsVault } from './AssetsVault';
import { ExportPipeline } from './ExportPipeline';
import { SceneEditorPanel } from './SceneEditorPanel';

type StudioView = 'preview' | 'assets' | 'export';
type InspectorTab = 'inspect' | 'edit';

interface VideoStudioAppProps {
  initialManifest: AssetManifest | null;
  initialWorkflowYaml: string;
  initialProviders: Record<string, boolean>;
}

const SPEEDS = [0.5, 1, 1.5, 2];
const STORAGE_PROJECTS_KEY = 'kinetix-docustudio-custom-projects-v1';
const STORAGE_EDITS_KEY = 'kinetix-docustudio-flagship-edits-v1';

export const VideoStudioApp: React.FC<VideoStudioAppProps> = ({
  initialManifest,
  initialWorkflowYaml,
  initialProviders,
}) => {
  const playerRef = useRef<PlayerRef | null>(null);
  const [view, setView] = useState<StudioView>('preview');
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('inspect');
  const [currentFrame, setCurrentFrame] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [showSubtitles, setShowSubtitles] = useState(true);
  const [typingEnabled, setTypingEnabled] = useState(true);
  const [sfxGain, setSfxGain] = useState(1);
  const [speedIdx, setSpeedIdx] = useState(1);
  const playbackRate = SPEEDS[speedIdx];

  const [customProjects, setCustomProjects] = useState<DocumentaryProject[]>([]);
  const [activeProject, setActiveProject] = useState<DocumentaryProject>(DOCUMENTARY_PROJECT);

  // Hydrate persisted scene edits & uploaded custom projects from localStorage after mount
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const savedListRaw = window.localStorage.getItem(STORAGE_PROJECTS_KEY);
        if (savedListRaw) {
          const parsed = JSON.parse(savedListRaw) as DocumentaryProject[];
          if (Array.isArray(parsed)) setCustomProjects(parsed);
        }
        const flagshipEditsRaw = window.localStorage.getItem(STORAGE_EDITS_KEY);
        if (flagshipEditsRaw) {
          const edits = JSON.parse(flagshipEditsRaw) as Record<string, Partial<SceneSegment>>;
          setActiveProject((prev) =>
            prev.id === DOCUMENTARY_PROJECT.id
              ? {
                  ...prev,
                  scenes: prev.scenes.map((s) => (edits[s.id] ? { ...s, ...edits[s.id] } : s)),
                }
              : prev
          );
        }
      } catch {
        // ignore corrupted local storage
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const currentSec = currentFrame / activeProject.fps;
  const activeScene = useMemo(
    () => getSceneAtTime(activeProject.scenes, currentSec),
    [activeProject.scenes, currentSec]
  );
  const activeChapter = useMemo(
    () => getChapterAtTime(activeProject.chapters, currentSec),
    [activeProject.chapters, currentSec]
  );

  const waveformPeaks = useMemo(() => {
    if (activeProject.waveformPeaks?.length) return activeProject.waveformPeaks;
    if (
      activeProject.id === DOCUMENTARY_PROJECT.id &&
      initialManifest?.voiceover.waveformPeaks?.length
    ) {
      return initialManifest.voiceover.waveformPeaks;
    }
    return Array.from({ length: 240 }, (_, i) =>
      Number((0.25 + 0.55 * Math.abs(Math.sin(i * 0.25))).toFixed(3))
    );
  }, [activeProject, initialManifest]);

  const savedProjects = useMemo(
    () => [DOCUMENTARY_PROJECT, ...customProjects],
    [customProjects]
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
  }, [view, activeProject.id]);

  const seekToFrame = useCallback(
    (frame: number) => {
      const clamped = Math.max(0, Math.min(activeProject.durationInFrames - 1, Math.round(frame)));
      setCurrentFrame(clamped);
      playerRef.current?.seekTo(clamped);
    },
    [activeProject.durationInFrames]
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
        seekToFrame(currentFrame - activeProject.fps * 5);
      } else if (e.key === 'l' || e.key === 'L') {
        seekToFrame(currentFrame + activeProject.fps * 5);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [view, togglePlay, seekToFrame, currentFrame, activeProject.fps]);

  const handleUpdateScene = useCallback((sceneId: string, patch: Partial<SceneSegment>) => {
    setActiveProject((prev) => {
      const next: DocumentaryProject = {
        ...prev,
        scenes: prev.scenes.map((s) => (s.id === sceneId ? { ...s, ...patch } : s)),
      };
      try {
        if (prev.id === DOCUMENTARY_PROJECT.id) {
          const existing = JSON.parse(window.localStorage.getItem(STORAGE_EDITS_KEY) || '{}');
          existing[sceneId] = { ...(existing[sceneId] || {}), ...patch };
          window.localStorage.setItem(STORAGE_EDITS_KEY, JSON.stringify(existing));
        } else {
          setCustomProjects((list) => {
            const updatedList = list.map((item) => (item.id === prev.id ? next : item));
            window.localStorage.setItem(STORAGE_PROJECTS_KEY, JSON.stringify(updatedList));
            return updatedList;
          });
        }
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  }, []);

  const handleResetScene = useCallback((sceneId: string) => {
    const defaultScene = DOCUMENTARY_PROJECT.scenes.find((s) => s.id === sceneId);
    if (!defaultScene) return;
    setActiveProject((prev) => ({
      ...prev,
      scenes: prev.scenes.map((s) => (s.id === sceneId ? { ...defaultScene } : s)),
    }));
    try {
      const existing = JSON.parse(window.localStorage.getItem(STORAGE_EDITS_KEY) || '{}');
      delete existing[sceneId];
      window.localStorage.setItem(STORAGE_EDITS_KEY, JSON.stringify(existing));
    } catch {
      // ignore
    }
  }, []);

  const handleExportJson = useCallback(() => {
    const blob = new Blob([JSON.stringify(activeProject, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeProject.id || 'documentary-timeline'}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }, [activeProject]);

  const handleProjectCreated = useCallback((proj: DocumentaryProject) => {
    setCustomProjects((prev) => {
      const next = [proj, ...prev].slice(0, 6);
      try {
        window.localStorage.setItem(STORAGE_PROJECTS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
    setActiveProject(proj);
    setCurrentFrame(0);
    setIsPlaying(false);
    setView('preview');
  }, []);

  const handleSelectProject = useCallback((proj: DocumentaryProject) => {
    setActiveProject(proj);
    setCurrentFrame(0);
    setIsPlaying(false);
    setView('preview');
  }, []);

  const handleResetToFlagship = useCallback(() => {
    setActiveProject(DOCUMENTARY_PROJECT);
    setCurrentFrame(0);
    setIsPlaying(false);
    setView('preview');
  }, []);

  const inputProps = useMemo(
    () => ({
      project: activeProject,
      sfxGain,
      showSubtitles,
      typingEnabled,
      muted,
    }),
    [activeProject, sfxGain, showSubtitles, typingEnabled, muted]
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#090C12] text-slate-100">
      {/* Clean 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-slate-800/80 bg-[#090C12]/95 px-4 py-2.5 backdrop-blur sm:px-6">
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
              className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 sm:px-4 ${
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
          className="hidden rounded-lg bg-sky-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400 whitespace-nowrap shrink-0 sm:inline-flex"
        >
          Export MP4
        </button>
      </header>

      {/* Main Workspace */}
      <main id="studio" className="flex flex-1 flex-col">
        {view === 'preview' && (
          <div className="flex flex-1 flex-col justify-between lg:h-[calc(100vh-53px)] lg:overflow-hidden">
            {/* Upper Split: Remotion Stage + Scene Inspector / Live Editor */}
            <div className="grid min-h-0 flex-1 grid-cols-1 gap-0 lg:grid-cols-[1fr_340px]">
              {/* Left: 16:9 Live Preview Stage + Transport */}
              <div className="flex min-h-0 flex-col justify-center bg-[#070A10] px-4 py-2 sm:px-6">
                <div className="mx-auto flex w-full max-w-[880px] flex-col">
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="truncate font-medium text-slate-200">{activeProject.title}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular whitespace-nowrap">1920×1080</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular whitespace-nowrap">{activeProject.fps} fps</span>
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
                      key={activeProject.id || 'default'}
                      ref={playerRef}
                      component={DocumentaryComposition}
                      inputProps={inputProps}
                      durationInFrames={activeProject.durationInFrames}
                      compositionWidth={activeProject.width}
                      compositionHeight={activeProject.height}
                      fps={activeProject.fps}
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
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800/80 bg-[#0C1119] px-3.5 py-1.5">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => seekToFrame(currentFrame - activeProject.fps * 5)}
                        aria-label="Jump back 5 seconds"
                        className="rounded-md p-1.5 text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
                      >
                        <SkipBack size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => seekToFrame(currentFrame - 1)}
                        aria-label="Previous frame"
                        className="rounded-md p-1.5 text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
                      >
                        <ChevronLeft size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={togglePlay}
                        aria-label={isPlaying ? 'Pause preview' : 'Play preview'}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500 text-slate-950 transition-colors hover:bg-sky-400"
                      >
                        {isPlaying ? <Pause size={15} /> : <Play size={15} className="translate-x-[1px]" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => seekToFrame(currentFrame + 1)}
                        aria-label="Next frame"
                        className="rounded-md p-1.5 text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
                      >
                        <ChevronRight size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => seekToFrame(currentFrame + activeProject.fps * 5)}
                        aria-label="Jump forward 5 seconds"
                        className="rounded-md p-1.5 text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
                      >
                        <SkipForward size={14} />
                      </button>

                      <div className="ml-2 font-mono-tabular text-xs text-slate-200 whitespace-nowrap">
                        <span>{formatTimecode(currentSec, true, activeProject.fps)}</span>
                        <span className="mx-1.5 text-slate-600">/</span>
                        <span className="text-slate-400">{formatTimecode(activeProject.durationSec, true, activeProject.fps)}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSpeedIdx((i) => (i + 1) % SPEEDS.length)}
                        className="rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono-tabular text-xs text-slate-200 hover:border-slate-500 whitespace-nowrap"
                        aria-label="Cycle playback speed"
                      >
                        {playbackRate}x
                      </button>

                      <button
                        type="button"
                        onClick={() => setTypingEnabled((t) => !t)}
                        aria-label={typingEnabled ? 'Disable typing animation and SFX' : 'Enable typing animation and SFX'}
                        title="Toggle typing text animation & keyboard SFX"
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                          typingEnabled ? 'bg-slate-800 text-amber-300' : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <Keyboard size={14} />
                        <span className="hidden sm:inline">Typing</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowSubtitles((s) => !s)}
                        aria-label={showSubtitles ? 'Hide subtitles' : 'Show subtitles'}
                        className={`rounded-md p-1.5 transition-colors ${
                          showSubtitles ? 'bg-slate-800 text-sky-300' : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <Subtitles size={15} />
                      </button>

                      <div className="hidden items-center gap-1.5 sm:flex">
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
                          className="h-1.5 w-16 accent-amber-400"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => setMuted((m) => !m)}
                        aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                        className="rounded-md p-1.5 text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
                      >
                        {muted ? <VolumeX size={15} className="text-red-400" /> : <Volume2 size={15} />}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right: Scene Inspector / Live Editor & Chapter Navigation */}
              <aside className="flex min-h-0 flex-col overflow-hidden border-t border-slate-800/80 bg-[#0B0F17] lg:border-l lg:border-t-0">
                {/* Compact Inspect / Edit Tabs */}
                <div className="flex items-center justify-between border-b border-slate-800/80 px-3.5 py-2 shrink-0">
                  <div className="flex items-center gap-1 rounded-md border border-slate-800 bg-[#080B10] p-0.5">
                    <button
                      type="button"
                      onClick={() => setInspectorTab('inspect')}
                      className={`rounded px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        inspectorTab === 'inspect' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Inspect
                    </button>
                    <button
                      type="button"
                      onClick={() => setInspectorTab('edit')}
                      className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        inspectorTab === 'edit' ? 'bg-slate-800 text-sky-300' : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <PencilLine size={11} />
                      Edit
                    </button>
                  </div>
                  {activeScene && (
                    <span className="font-mono-tabular text-[11px] text-slate-400">
                      {String(activeScene.index + 1).padStart(2, '0')} / {activeProject.scenes.length}
                    </span>
                  )}
                </div>

                {/* Scrollable Body */}
                <div className="flex-1 overflow-y-auto p-3.5">
                  {activeScene && inspectorTab === 'edit' ? (
                    <SceneEditorPanel
                      scene={activeScene}
                      manifest={initialManifest}
                      onUpdateScene={handleUpdateScene}
                      onResetScene={handleResetScene}
                      onExportJson={handleExportJson}
                    />
                  ) : (
                    <>
                      {activeScene && (
                        <div className="border-b border-slate-800/80 pb-3.5">
                          <div className="flex items-center justify-between text-xs text-slate-400">
                            <span className={activeScene.mode === 'computer-ui' ? 'text-emerald-400' : 'text-sky-400'}>
                              {activeScene.mode === 'computer-ui' ? 'Browser / IDE UI' : 'Editorial Motion'}
                            </span>
                            {activeScene.video && (
                              <span className="inline-flex items-center gap-1 text-[11px] text-sky-300">
                                <Film size={11} />
                                HD B-Roll
                              </span>
                            )}
                          </div>

                          <h2 className="mt-1.5 font-display text-base font-bold leading-snug text-white">
                            {activeScene.headline}
                          </h2>
                          <p className="mt-1 text-xs leading-relaxed text-slate-400">
                            “{activeScene.narrationCue}”
                          </p>

                          <div className="mt-3 space-y-1.5 border-t border-slate-800/70 pt-2.5 text-xs">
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
                            <div className="flex justify-between gap-2">
                              <span className="text-slate-500 shrink-0">SFX cues</span>
                              <span className="truncate font-mono-tabular text-amber-300">
                                {activeScene.sfx.map((c) => c.id).join(', ') || 'None'}
                              </span>
                            </div>
                          </div>

                          {activeScene.image && (
                            <div className="mt-3 overflow-hidden rounded-lg border border-slate-800 bg-black">
                              <img
                                src={activeScene.image}
                                alt={activeScene.headline}
                                className="h-24 w-full object-cover opacity-90"
                              />
                            </div>
                          )}
                          {activeScene.mode === 'computer-ui' && !activeScene.image && (
                            <div className="mt-3 flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-950/20 px-3 py-2 text-xs text-emerald-200">
                              <Monitor size={14} />
                              <span className="truncate font-mono-tabular">{activeScene.browserUrl || activeScene.codeSnippet?.fileName}</span>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Chapter Jump List */}
                      <div className="pt-3.5">
                        <div className="mb-2 text-xs font-semibold text-slate-300">Chapters</div>
                        <div className="space-y-1">
                          {activeProject.chapters.map((ch) => {
                            const active = activeChapter?.id === ch.id;
                            return (
                              <button
                                key={ch.id}
                                type="button"
                                onClick={() => seekToFrame(secondsToFrames(ch.startSec, activeProject.fps))}
                                className={`flex w-full items-start justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left transition-colors ${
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
                                </div>
                                <span className="font-mono-tabular text-[11px] text-slate-500 shrink-0">
                                  {formatTimecode(ch.startSec).slice(0, 5)}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </aside>
            </div>

            {/* Bottom Interactive Multi-Track Timeline */}
            <TimelineScrubber
              durationSec={activeProject.durationSec}
              fps={activeProject.fps}
              currentFrame={currentFrame}
              chapters={activeProject.chapters}
              scenes={activeProject.scenes}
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
            activeProject={activeProject}
            savedProjects={savedProjects}
            onProjectCreated={handleProjectCreated}
            onSelectProject={handleSelectProject}
            onResetToFlagship={handleResetToFlagship}
          />
        )}
      </main>
    </div>
  );
};
