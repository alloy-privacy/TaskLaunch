'use client';

import React, { useRef, useState } from 'react';
import { Play, Square, Volume2, ImageIcon, Layers, Music, Film } from 'lucide-react';
import type { AssetManifest } from '@/lib/timeline-schema';
import { formatBytes } from '@/lib/timeline-utils';

interface AssetsVaultProps {
  manifest: AssetManifest | null;
}

type AssetTab = 'all' | 'videos' | 'images' | 'logos' | 'sfx';

export const AssetsVault: React.FC<AssetsVaultProps> = ({ manifest }) => {
  const [filter, setFilter] = useState<AssetTab>('all');
  const [playingId, setPlayingId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const togglePlaySfx = (id: string, localPath: string) => {
    if (playingId === id) {
      audioRef.current?.pause();
      setPlayingId(null);
      return;
    }
    if (!audioRef.current) {
      audioRef.current = new Audio();
      audioRef.current.onended = () => setPlayingId(null);
    }
    audioRef.current.src = localPath;
    audioRef.current.volume = 0.7;
    audioRef.current.play().catch(() => setPlayingId(null));
    setPlayingId(id);
  };

  if (!manifest) {
    return (
      <div className="mx-auto max-w-5xl px-6 py-16 text-center text-slate-400">
        Loading verified local asset manifest...
      </div>
    );
  }

  const videos = manifest.videos || [];
  const tabs: Array<{ id: AssetTab; label: string; count: number }> = [
    {
      id: 'all',
      label: 'All Assets',
      count: videos.length + manifest.images.length + manifest.logos.length + manifest.sfx.length,
    },
    { id: 'videos', label: 'HD B-Roll', count: videos.length },
    { id: 'images', label: 'Photos', count: manifest.images.length },
    { id: 'logos', label: 'Brand SVGs', count: manifest.logos.length },
    { id: 'sfx', label: 'Real SFX', count: manifest.sfx.length },
  ];

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6">
      <div className="mb-8 flex flex-col justify-between gap-4 border-b border-slate-800/80 pb-6 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Local Verified Asset Vault
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            Zero external hotlinks · HD B-roll loops · Resolution-gated photography (≥1280px) · Real studio &amp; typing SFX.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-800 bg-[#0D121B] p-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                filter === tab.id
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab.label} ({tab.count})
            </button>
          ))}
        </div>
      </div>

      {/* Real HD Video B-Roll Section */}
      {(filter === 'all' || filter === 'videos') && videos.length > 0 && (
        <section className="mb-10">
          <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-200">
            <Film size={16} className="text-sky-400" />
            <h2>Verified HD Video B-Roll Clips (H.264 Muted Loops)</h2>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {videos.map((vid) => (
              <article
                key={vid.id}
                className="overflow-hidden rounded-xl border border-slate-800/90 bg-[#0C1119]"
              >
                <div className="relative aspect-video w-full overflow-hidden bg-black">
                  <video
                    src={vid.localPath}
                    muted
                    loop
                    playsInline
                    autoPlay
                    preload="metadata"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
                  <div className="min-w-0">
                    <div className="truncate font-mono-tabular text-xs font-medium text-slate-100">
                      {vid.id}
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-400">
                      <span>{vid.source}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">{vid.durationSec}s</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">{formatBytes(vid.bytes)}</span>
                    </div>
                  </div>
                  <span className="font-mono-tabular text-[11px] font-medium text-sky-400 shrink-0">
                    {vid.width}×{vid.height}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Real Studio SFX Section */}
      {(filter === 'all' || filter === 'sfx') && (
        <section className="mb-10">
          <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-200">
            <Music size={16} className="text-amber-400" />
            <h2>Real Editing &amp; Mechanical Typing Sound Effects</h2>
          </div>
          <div className="overflow-x-auto rounded-xl border border-slate-800/90 bg-[#0C1119]">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-slate-800 text-xs text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-medium">Cue</th>
                  <th className="px-4 py-3 font-medium">Local Path</th>
                  <th className="px-4 py-3 font-medium">Source</th>
                  <th className="px-4 py-3 text-right font-medium">Duration</th>
                  <th className="px-4 py-3 text-right font-medium">Size</th>
                  <th className="px-4 py-3 text-right font-medium">Audition</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {manifest.sfx.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-800/30">
                    <td className="px-4 py-2.5 font-medium text-slate-100">{s.label}</td>
                    <td className="px-4 py-2.5 font-mono-tabular text-xs text-slate-400">{s.localPath}</td>
                    <td className="px-4 py-2.5 text-slate-400">{s.source}</td>
                    <td className="px-4 py-2.5 text-right font-mono-tabular text-slate-300">{s.durationSec.toFixed(2)}s</td>
                    <td className="px-4 py-2.5 text-right font-mono-tabular text-slate-400">{formatBytes(s.bytes)}</td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => togglePlaySfx(s.id, s.localPath)}
                        aria-label={`${playingId === s.id ? 'Stop' : 'Play'} ${s.label}`}
                        className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800/80 px-3 py-1 text-xs font-medium text-slate-100 transition-colors hover:border-amber-400/60 hover:text-amber-200 whitespace-nowrap"
                      >
                        {playingId === s.id ? <Square size={12} /> : <Play size={12} />}
                        {playingId === s.id ? 'Stop' : 'Play'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2.5 flex items-center gap-1.5 text-xs text-slate-500">
            <Volume2 size={13} />
            Mixed in Remotion at 0.13–0.25 ducked gain beneath the master voice-over track.
          </p>
        </section>
      )}

      {/* Official Brand Vector SVGs */}
      {(filter === 'all' || filter === 'logos') && (
        <section className="mb-10">
          <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-200">
            <Layers size={16} className="text-sky-400" />
            <h2>Official Brand Vector Logos</h2>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-7">
            {manifest.logos.map((logo) => (
              <div
                key={logo.slug}
                className="flex flex-col items-center justify-between gap-3 rounded-xl border border-slate-800/90 bg-[#0C1119] p-5"
              >
                <div className="flex h-14 w-14 items-center justify-center">
                  <img
                    src={logo.localPath}
                    alt={`${logo.name} official logo`}
                    className="h-11 w-11 object-contain"
                  />
                </div>
                <div className="text-center">
                  <div className="text-sm font-medium text-slate-100">{logo.name}</div>
                  <div className="mt-0.5 text-xs text-slate-500">{logo.source}</div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* High-Res Verified Photos */}
      {(filter === 'all' || filter === 'images') && (
        <section>
          <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-200">
            <ImageIcon size={16} className="text-emerald-400" />
            <h2>Resolution-Gated Photography (≥1280px)</h2>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {manifest.images.map((img) => (
              <article
                key={img.id}
                className="overflow-hidden rounded-xl border border-slate-800/90 bg-[#0C1119]"
              >
                <div className="relative aspect-video w-full overflow-hidden bg-slate-950">
                  <img
                    src={img.localPath}
                    alt={img.id}
                    className="h-full w-full object-cover transition-transform duration-300 hover:scale-[1.03]"
                  />
                </div>
                <div className="flex items-center justify-between gap-2 px-4 py-3">
                  <div className="min-w-0">
                    <div className="truncate font-mono-tabular text-xs font-medium text-slate-100">
                      {img.id}
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-400">
                      <span>{img.source}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">{formatBytes(img.bytes)}</span>
                    </div>
                  </div>
                  <span className="font-mono-tabular text-xs font-medium text-emerald-400 shrink-0">
                    {img.width}×{img.height}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
