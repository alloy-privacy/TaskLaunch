'use client';

import React, { useState } from 'react';
import { Check, Copy, FileAudio, Github, Loader2, Terminal, UploadCloud } from 'lucide-react';

interface ExportPipelineProps {
  workflowYaml: string;
  configuredProviders: Record<string, boolean>;
}

interface AnalyzeResult {
  fileName: string;
  sizeBytes: number;
  transcript: string;
  storyboard: {
    title?: string;
    summary?: string;
    beats?: Array<{
      mode: string;
      eyebrow: string;
      headline: string;
      suggestedAssetQuery: string;
      sfx: string;
    }>;
  };
}

export const ExportPipeline: React.FC<ExportPipelineProps> = ({
  workflowYaml,
  configuredProviders,
}) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [topic, setTopic] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalyzeResult | null>(null);

  const copyText = (key: string, text: string) => {
    navigator.clipboard?.writeText(text).then(() => {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    });
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError('Select an MP3 or WAV voice-over file first.');
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append('audio', file);
      formData.append('topic', topic);

      const res = await fetch('/api/pipeline/analyze', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Analysis failed');
      }
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to analyze voice-over');
    } finally {
      setLoading(false);
    }
  };

  const cliCommand = 'npm run prepare-video && npm run render-video';

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6">
      <div className="mb-8 border-b border-slate-800/80 pb-6">
        <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
          Offline Render &amp; Export Pipeline
        </h1>
        <p className="mt-1.5 text-sm text-slate-400">
          Drop your next narration MP3 into <code className="font-mono-tabular text-sky-300">public/audio/voiceover.mp3</code> or push directly to GitHub Actions to render 1080p H.264 MP4 from pre-verified local assets.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        {/* Left: Local Pre-Build & GitHub Actions */}
        <div className="space-y-6">
          <section className="rounded-xl border border-slate-800/90 bg-[#0C1119] p-6">
            <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-white">
              <Terminal size={16} className="text-sky-400" />
              <h2>One-Command Local Pre-Build</h2>
            </div>
            <p className="mb-4 text-sm leading-relaxed text-slate-400">
              Measures exact MP3 duration via <code className="font-mono-tabular text-slate-200">ffprobe</code>, downloads and resolution-gates imagery, fetches real SFX and official SVG logos, and validates zero consecutive duplicate transitions.
            </p>
            <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-800 bg-[#070A10] px-4 py-3">
              <code className="truncate font-mono-tabular text-xs text-sky-300">{cliCommand}</code>
              <button
                type="button"
                onClick={() => copyText('cli', cliCommand)}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-700 shrink-0"
              >
                {copiedKey === 'cli' ? <Check size={12} /> : <Copy size={12} />}
                {copiedKey === 'cli' ? 'Copied' : 'Copy'}
              </button>
            </div>
          </section>

          <section className="rounded-xl border border-slate-800/90 bg-[#0C1119] p-6">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <Github size={16} className="text-slate-200" />
                <h2>.github/workflows/render-video.yml</h2>
              </div>
              <button
                type="button"
                onClick={() => copyText('yml', workflowYaml)}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-700 shrink-0"
              >
                {copiedKey === 'yml' ? <Check size={12} /> : <Copy size={12} />}
                {copiedKey === 'yml' ? 'Copied' : 'Copy YAML'}
              </button>
            </div>
            <pre className="max-h-[380px] overflow-auto rounded-lg border border-slate-800 bg-[#070A10] p-4 font-mono-tabular text-[11px] leading-relaxed text-slate-300">
              {workflowYaml || '# Workflow YAML loading...'}
            </pre>
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-400">
              {Object.entries(configuredProviders).map(([provider, ok]) => (
                <span key={provider}>
                  {provider}:{' '}
                  <span className={ok ? 'text-emerald-400' : 'text-slate-500'}>
                    {ok ? 'Configured' : 'Missing'}
                  </span>
                </span>
              ))}
            </div>
          </section>
        </div>

        {/* Right: Analyze a New Voice-Over MP3 */}
        <section className="rounded-xl border border-slate-800/90 bg-[#0C1119] p-6">
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-white">
            <FileAudio size={16} className="text-emerald-400" />
            <h2>Draft Storyboard From New Voice-Over</h2>
          </div>
          <p className="mb-5 text-sm text-slate-400">
            Upload a voice-over MP3 (under 15 MB) to transcribe it on the server and generate a dual-mode editorial and browser-UI beat sheet.
          </p>

          <form onSubmit={handleAnalyze} className="space-y-4">
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 bg-[#080B10] px-4 py-8 text-center transition-colors hover:border-sky-500/70">
              <UploadCloud size={24} className="mb-2 text-slate-400" />
              <span className="text-sm font-medium text-slate-200">
                {file ? file.name : 'Select MP3 or WAV audio file'}
              </span>
              <span className="mt-1 text-xs text-slate-500">
                {file ? `${(file.size / 1024 / 1024).toFixed(2)} MB` : 'Max 15 MB for browser analysis'}
              </span>
              <input
                type="file"
                accept="audio/mpeg,audio/mp3,audio/wav,audio/*"
                className="sr-only"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
            </label>

            <div>
              <label htmlFor="topic-input" className="mb-1.5 block text-xs font-medium text-slate-300">
                Optional topic hint
              </label>
              <input
                id="topic-input"
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. Semiconductor lithography breakthroughs in 2026"
                className="w-full rounded-lg border border-slate-700 bg-[#080B10] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
              />
            </div>

            {error && (
              <div className="rounded-lg border border-red-500/40 bg-red-950/40 px-4 py-2.5 text-xs text-red-200">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? <Loader2 size={16} className="animate-spin" /> : null}
              {loading ? 'Transcribing & Planning Beats...' : 'Analyze Voice-Over'}
            </button>
          </form>

          {result && (
            <div className="mt-6 space-y-4 border-t border-slate-800 pt-5">
              <div>
                <h3 className="font-display text-base font-bold text-white">
                  {result.storyboard.title || 'Generated Beat Sheet'}
                </h3>
                {result.storyboard.summary && (
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    {result.storyboard.summary}
                  </p>
                )}
              </div>
              <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
                {(result.storyboard.beats || []).map((beat, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-slate-800 bg-[#080B10] px-3.5 py-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2 text-slate-400">
                      <span className="font-mono-tabular text-sky-300">{beat.mode}</span>
                      <span>SFX: {beat.sfx}</span>
                    </div>
                    <div className="mt-1 font-medium text-slate-100">{beat.headline}</div>
                    <div className="mt-0.5 text-slate-500">Asset query: {beat.suggestedAssetQuery}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
