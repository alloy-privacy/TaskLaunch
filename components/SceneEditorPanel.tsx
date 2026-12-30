'use client';

import React from 'react';
import { Download, Plus, RotateCcw, Trash2 } from 'lucide-react';
import type {
  AssetManifest,
  SceneLayout,
  SceneSegment,
  SfxCueId,
  TransitionStyle,
  VisualMode,
} from '@/lib/timeline-schema';

interface SceneEditorPanelProps {
  scene: SceneSegment;
  manifest: AssetManifest | null;
  onUpdateScene: (sceneId: string, patch: Partial<SceneSegment>) => void;
  onResetScene: (sceneId: string) => void;
  onExportJson: () => void;
}

const LAYOUT_OPTIONS: SceneLayout[] = [
  'title-slam',
  'editorial-photo',
  'split-compare',
  'metric-callout',
  'bar-chart',
  'line-chart',
  'architecture-diagram',
  'roadmap-grid',
  'brand-spotlight',
  'browser-benchmark',
  'browser-workflow',
  'code-editor',
  'tablet-multitask',
  'quantum-architecture',
  'quote-thesis',
  'timeline-stack',
];

const TRANSITION_OPTIONS: TransitionStyle[] = [
  'hard-impact-cut',
  'whip-zoom-in',
  'horizontal-slide',
  'perspective-tilt',
  'match-cut-morph',
  'vertical-wipe',
];

const SFX_OPTIONS: SfxCueId[] = [
  'whoosh-cinematic',
  'whoosh-fast',
  'bass-drop',
  'ui-click',
  'mouse-click',
  'camera-shutter',
  'riser-tension',
  'data-tick',
  'keyboard-type',
  'keyboard-single',
];

export const SceneEditorPanel: React.FC<SceneEditorPanelProps> = ({
  scene,
  manifest,
  onUpdateScene,
  onResetScene,
  onExportJson,
}) => {
  const images = manifest?.images || [];
  const videos = manifest?.videos || [];
  const logos = manifest?.logos || [];

  const updateSfxAt = (idx: number, patch: { id?: SfxCueId; volume?: number; offsetSec?: number }) => {
    const next = scene.sfx.map((cue, i) => (i === idx ? { ...cue, ...patch } : cue));
    onUpdateScene(scene.id, { sfx: next });
  };

  const removeSfxAt = (idx: number) => {
    onUpdateScene(scene.id, { sfx: scene.sfx.filter((_, i) => i !== idx) });
  };

  const addSfx = () => {
    onUpdateScene(scene.id, {
      sfx: [...scene.sfx, { id: 'whoosh-fast', offsetSec: 0.05, volume: 0.16 }],
    });
  };

  return (
    <div className="space-y-3 text-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono-tabular text-[11px] text-slate-400">Editing {scene.id}</span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onResetScene(scene.id)}
            title="Reset scene to default"
            className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-300 hover:border-slate-500 hover:text-white"
          >
            <RotateCcw size={11} />
            Reset
          </button>
          <button
            type="button"
            onClick={onExportJson}
            title="Download updated timeline JSON"
            className="inline-flex items-center gap-1 rounded border border-sky-500/40 bg-sky-500/10 px-2 py-1 text-[11px] text-sky-300 hover:bg-sky-500/20"
          >
            <Download size={11} />
            JSON
          </button>
        </div>
      </div>

      {/* Headline */}
      <div>
        <label htmlFor="edit-headline" className="mb-1 block text-[11px] text-slate-400">
          Headline
        </label>
        <input
          id="edit-headline"
          type="text"
          value={scene.headline}
          onChange={(e) => onUpdateScene(scene.id, { headline: e.target.value })}
          className="w-full rounded-md border border-slate-700 bg-[#070A10] px-2.5 py-1.5 text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
        />
      </div>

      {/* Eyebrow */}
      <div>
        <label htmlFor="edit-eyebrow" className="mb-1 block text-[11px] text-slate-400">
          Eyebrow label
        </label>
        <input
          id="edit-eyebrow"
          type="text"
          value={scene.eyebrow}
          onChange={(e) => onUpdateScene(scene.id, { eyebrow: e.target.value })}
          className="w-full rounded-md border border-slate-700 bg-[#070A10] px-2.5 py-1.5 text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
        />
      </div>

      {/* Narration Caption */}
      <div>
        <label htmlFor="edit-caption" className="mb-1 block text-[11px] text-slate-400">
          Subtitle / Narration cue
        </label>
        <textarea
          id="edit-caption"
          rows={2}
          value={scene.narrationCue}
          onChange={(e) => onUpdateScene(scene.id, { narrationCue: e.target.value })}
          className="w-full resize-none rounded-md border border-slate-700 bg-[#070A10] px-2.5 py-1.5 text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
        />
      </div>

      {/* Mode + Typing Toggle */}
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label htmlFor="edit-mode" className="mb-1 block text-[11px] text-slate-400">
            Visual Mode
          </label>
          <select
            id="edit-mode"
            value={scene.mode}
            onChange={(e) => onUpdateScene(scene.id, { mode: e.target.value as VisualMode })}
            className="w-full rounded-md border border-slate-700 bg-[#070A10] px-2 py-1.5 text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
          >
            <option value="editorial">Editorial Motion</option>
            <option value="computer-ui">Browser / OS UI</option>
          </select>
        </div>
        <div className="flex items-end pb-1">
          <label className="flex cursor-pointer items-center gap-2 text-[11px] text-slate-200">
            <input
              type="checkbox"
              checked={Boolean(scene.typingText)}
              onChange={(e) => onUpdateScene(scene.id, { typingText: e.target.checked })}
              className="h-3.5 w-3.5 accent-sky-500"
            />
            Typing reveal
          </label>
        </div>
      </div>

      {/* Layout + Transition */}
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label htmlFor="edit-layout" className="mb-1 block text-[11px] text-slate-400">
            Layout
          </label>
          <select
            id="edit-layout"
            value={scene.layout}
            onChange={(e) => onUpdateScene(scene.id, { layout: e.target.value as SceneLayout })}
            className="w-full rounded-md border border-slate-700 bg-[#070A10] px-2 py-1.5 text-[11px] text-slate-100 focus:border-sky-500 focus:outline-none"
          >
            {LAYOUT_OPTIONS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="edit-transition" className="mb-1 block text-[11px] text-slate-400">
            Transition
          </label>
          <select
            id="edit-transition"
            value={scene.transition}
            onChange={(e) => onUpdateScene(scene.id, { transition: e.target.value as TransitionStyle })}
            className="w-full rounded-md border border-slate-700 bg-[#070A10] px-2 py-1.5 text-[11px] text-slate-100 focus:border-sky-500 focus:outline-none"
          >
            {TRANSITION_OPTIONS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Photo & HD B-Roll Video Pickers */}
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label htmlFor="edit-image" className="mb-1 block text-[11px] text-slate-400">
            Photo Backdrop
          </label>
          <select
            id="edit-image"
            value={scene.image || ''}
            onChange={(e) => onUpdateScene(scene.id, { image: e.target.value || undefined })}
            className="w-full rounded-md border border-slate-700 bg-[#070A10] px-2 py-1.5 text-[11px] text-slate-100 focus:border-sky-500 focus:outline-none"
          >
            <option value="">None</option>
            {images.map((img) => (
              <option key={img.id} value={img.localPath}>
                {img.id}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="edit-video" className="mb-1 block text-[11px] text-slate-400">
            HD B-Roll Video
          </label>
          <select
            id="edit-video"
            value={scene.video || ''}
            onChange={(e) => onUpdateScene(scene.id, { video: e.target.value || undefined })}
            className="w-full rounded-md border border-slate-700 bg-[#070A10] px-2 py-1.5 text-[11px] text-slate-100 focus:border-sky-500 focus:outline-none"
          >
            <option value="">None (use photo)</option>
            {videos.map((v) => (
              <option key={v.id} value={v.localPath}>
                {v.id}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Official Brand Logo */}
      <div>
        <label htmlFor="edit-logo" className="mb-1 block text-[11px] text-slate-400">
          Official Brand Logo
        </label>
        <select
          id="edit-logo"
          value={scene.logo || ''}
          onChange={(e) => onUpdateScene(scene.id, { logo: e.target.value || undefined })}
          className="w-full rounded-md border border-slate-700 bg-[#070A10] px-2 py-1.5 text-[11px] text-slate-100 focus:border-sky-500 focus:outline-none"
        >
          <option value="">None</option>
          {logos.map((l) => (
            <option key={l.slug} value={l.localPath}>
              {l.name}
            </option>
          ))}
        </select>
      </div>

      {/* Ducked SFX Cues */}
      <div className="border-t border-slate-800/80 pt-2.5">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[11px] font-medium text-slate-300">SFX Cues (Ducked 0.10–0.35)</span>
          <button
            type="button"
            onClick={addSfx}
            className="inline-flex items-center gap-1 rounded border border-slate-700 px-1.5 py-0.5 text-[10px] text-amber-300 hover:border-amber-400/50"
          >
            <Plus size={10} />
            Add
          </button>
        </div>
        <div className="space-y-2">
          {scene.sfx.map((cue, idx) => (
            <div key={idx} className="rounded-md border border-slate-800 bg-[#070A10] p-2 space-y-1.5">
              <div className="flex items-center gap-1.5">
                <select
                  aria-label={`SFX cue ${idx + 1}`}
                  value={cue.id}
                  onChange={(e) => updateSfxAt(idx, { id: e.target.value as SfxCueId })}
                  className="min-w-0 flex-1 rounded border border-slate-700 bg-[#0C1119] px-1.5 py-1 text-[11px] text-slate-100"
                >
                  {SFX_OPTIONS.map((id) => (
                    <option key={id} value={id}>
                      {id}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => removeSfxAt(idx)}
                  aria-label={`Remove SFX ${cue.id}`}
                  className="rounded p-1 text-slate-500 hover:bg-slate-800 hover:text-red-400"
                >
                  <Trash2 size={12} />
                </button>
              </div>
              <div className="flex items-center gap-2 text-[10px] text-slate-400">
                <span>Gain</span>
                <input
                  type="range"
                  min={0.1}
                  max={0.35}
                  step={0.01}
                  value={cue.volume}
                  onChange={(e) => updateSfxAt(idx, { volume: parseFloat(e.target.value) })}
                  className="h-1 flex-1 accent-amber-400"
                />
                <span className="font-mono-tabular w-8 text-right text-amber-300">
                  {cue.volume.toFixed(2)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
