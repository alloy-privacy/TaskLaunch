import React from 'react';
import { Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import type { SceneSegment } from '../lib/timeline-schema';
import { BrandLogo } from './BrandLogo';

interface EditorialSceneProps {
  scene: SceneSegment;
  durationInFrames: number;
}

function resolveLocal(p?: string): string | null {
  if (!p) return null;
  return staticFile(p.startsWith('/') ? p.slice(1) : p);
}

export const EditorialScene: React.FC<EditorialSceneProps> = ({ scene, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const progress = Math.min(1, Math.max(0, frame / Math.max(1, durationInFrames - 1)));

  const enter = spring({
    frame,
    fps,
    config: { damping: 17, stiffness: 130, mass: 0.85 },
  });
  const enterVis = 0.88 + enter * 0.12;

  const delayed = spring({
    frame: Math.max(0, frame - 6),
    fps,
    config: { damping: 19, stiffness: 120 },
  });
  const delayedVis = 0.78 + delayed * 0.22;

  const imgSrc = resolveLocal(scene.image);
  // Dynamic alternating Ken Burns drift based on scene index
  const kbZoomStart = scene.index % 2 === 0 ? 1.04 : 1.13;
  const kbZoomEnd = scene.index % 2 === 0 ? 1.13 : 1.04;
  const kbScale = interpolate(progress, [0, 1], [kbZoomStart, kbZoomEnd], {
    easing: Easing.bezier(0.25, 0.46, 0.45, 0.94),
  });
  const kbPanX = interpolate(
    progress,
    [0, 1],
    scene.index % 3 === 0 ? [-14, 14] : scene.index % 3 === 1 ? [14, -10] : [0, -14]
  );

  // Background image layer with measured editorial scrim
  const renderBackdrop = (opacity = 0.48, blurPx = 0) => (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', backgroundColor: '#070A10' }}>
      {imgSrc && (
        <Img
          src={imgSrc}
          alt={scene.headline}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            opacity,
            filter: blurPx > 0 ? `blur(${blurPx}px) saturate(0.9)` : 'saturate(0.92) contrast(1.06)',
            transform: `scale(${kbScale}) translate3d(${kbPanX}px, 0, 0)`,
          }}
        />
      )}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(180deg, rgba(6,9,15,0.68) 0%, rgba(6,9,15,0.42) 45%, rgba(6,9,15,0.92) 100%)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(ellipse at 18% 50%, rgba(6,9,15,0.72) 0%, rgba(6,9,15,0.18) 60%, rgba(6,9,15,0.65) 100%)',
        }}
      />
    </div>
  );

  // ---------- TITLE SLAM ----------
  if (scene.layout === 'title-slam') {
    return (
      <div style={{ width: '100%', height: '100%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 120px' }}>
        {renderBackdrop(0.55, 0)}
        <div style={{ position: 'relative', zIndex: 2, textAlign: 'center', maxWidth: 1320 }}>
          <div
            style={{
              fontSize: 22,
              fontWeight: 600,
              letterSpacing: '0.22em',
              textTransform: 'uppercase',
              color: scene.accentColor,
              marginBottom: 22,
              opacity: enterVis,
              transform: `translateY(${(1 - enter) * 18}px)`,
              fontFamily: 'var(--font-mono), monospace',
            }}
          >
            {scene.eyebrow}
          </div>
          <div
            style={{
              fontSize: scene.headline.length <= 6 ? 210 : 122,
              fontWeight: 800,
              color: '#FFFFFF',
              letterSpacing: '-0.04em',
              lineHeight: 0.94,
              textShadow: '0 24px 64px rgba(0,0,0,0.65)',
              transform: `scale(${0.92 + enter * 0.08})`,
              opacity: enterVis,
              fontFamily: 'var(--font-display), "Noto Sans Ethiopic", sans-serif',
            }}
          >
            {scene.headline}
          </div>
          {scene.subheadline && (
            <div
              style={{
                marginTop: 28,
                fontSize: 34,
                fontWeight: 400,
                color: '#E2E8F0',
                letterSpacing: '-0.01em',
                opacity: delayedVis,
                transform: `translateY(${(1 - delayed) * 20}px)`,
                fontFamily: 'var(--font-body), "Noto Sans Ethiopic", sans-serif',
              }}
            >
              {scene.subheadline}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ---------- BRAND SPOTLIGHT ----------
  if (scene.layout === 'brand-spotlight') {
    return (
      <div style={{ width: '100%', height: '100%', position: 'relative', display: 'flex', alignItems: 'center', padding: '0 120px' }}>
        {renderBackdrop(0.45, 2)}
        <div style={{ position: 'relative', zIndex: 2, display: 'grid', gridTemplateColumns: 'auto 1fr', gap: 64, alignItems: 'center', maxWidth: 1480, width: '100%' }}>
          {scene.logo && (
            <div
              style={{
                width: 210,
                height: 210,
                borderRadius: 32,
                backgroundColor: 'rgba(10,14,22,0.78)',
                border: `1px solid ${scene.accentColor}55`,
                boxShadow: '0 28px 80px rgba(0,0,0,0.55)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transform: `scale(${0.82 + enter * 0.18})`,
                opacity: enterVis,
              }}
            >
              <BrandLogo src={scene.logo} alt={scene.headline} size={108} />
            </div>
          )}
          <div>
            <div
              style={{
                fontSize: 20,
                fontWeight: 600,
                letterSpacing: '0.16em',
                textTransform: 'uppercase',
                color: scene.accentColor,
                marginBottom: 16,
                fontFamily: 'var(--font-mono), monospace',
                opacity: enterVis,
              }}
            >
              {scene.eyebrow}
            </div>
            <div
              style={{
                fontSize: 88,
                fontWeight: 800,
                color: '#FFFFFF',
                letterSpacing: '-0.03em',
                lineHeight: 1.02,
                marginBottom: 22,
                opacity: enterVis,
                transform: `translateX(${(1 - enter) * 32}px)`,
                fontFamily: 'var(--font-display), "Noto Sans Ethiopic", sans-serif',
              }}
            >
              {scene.headline}
            </div>
            {scene.subheadline && (
              <div
                style={{
                  fontSize: 32,
                  color: '#CBD5E1',
                  lineHeight: 1.4,
                  maxWidth: 820,
                  opacity: delayedVis,
                  transform: `translateY(${(1 - delayed) * 16}px)`,
                  fontFamily: 'var(--font-body), "Noto Sans Ethiopic", sans-serif',
                }}
              >
                {scene.subheadline}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ---------- METRIC CALLOUT ----------
  if (scene.layout === 'metric-callout') {
    const targetVal = scene.metricValue ?? 0;
    const isDecimal = !Number.isInteger(targetVal);
    const countProgress = interpolate(frame, [2, Math.min(48, Math.floor(durationInFrames * 0.65))], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.bezier(0.16, 1, 0.3, 1),
    });
    const currentNum = targetVal * countProgress;
    const formatted = isDecimal
      ? currentNum.toFixed(1)
      : targetVal >= 1000
      ? Math.round(currentNum).toLocaleString('en-US')
      : String(Math.round(currentNum));

    return (
      <div style={{ width: '100%', height: '100%', position: 'relative', display: 'flex', alignItems: 'center', padding: '0 128px' }}>
        {renderBackdrop(0.36, 4)}
        <div style={{ position: 'relative', zIndex: 2, width: '100%', maxWidth: 1500, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 60 }}>
          <div>
            <div style={{ fontSize: 20, fontWeight: 600, letterSpacing: '0.16em', textTransform: 'uppercase', color: scene.accentColor, marginBottom: 18, fontFamily: 'var(--font-mono), monospace' }}>
              {scene.eyebrow}
            </div>
            <div
              style={{
                fontSize: 180,
                fontWeight: 800,
                color: '#FFFFFF',
                lineHeight: 0.9,
                letterSpacing: '-0.04em',
                fontFamily: 'var(--font-mono), monospace',
                fontVariantNumeric: 'tabular-nums',
                opacity: enterVis,
                transform: `translateY(${(1 - enter) * 28}px)`,
              }}
            >
              {scene.metricPrefix || ''}{formatted}
              <span style={{ color: scene.accentColor }}>{scene.metricSuffix || ''}</span>
            </div>
            <div style={{ marginTop: 28, fontSize: 42, fontWeight: 700, color: '#F1F5F9', fontFamily: 'var(--font-display), "Noto Sans Ethiopic", sans-serif' }}>
              {scene.metricLabel || scene.headline}
            </div>
            {scene.metricContext && (
              <div style={{ marginTop: 12, fontSize: 26, color: '#94A3B8', maxWidth: 840 }}>
                {scene.metricContext}
              </div>
            )}
          </div>
          {scene.logo && (
            <div style={{ padding: 26, borderRadius: 24, backgroundColor: 'rgba(10,14,22,0.8)', border: '1px solid rgba(255,255,255,0.14)' }}>
              <BrandLogo src={scene.logo} alt={scene.headline} size={72} />
            </div>
          )}
        </div>
      </div>
    );
  }

  // ---------- BAR CHART ----------
  if (scene.layout === 'bar-chart' && scene.chartData) {
    return (
      <div style={{ width: '100%', height: '100%', position: 'relative', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 128px' }}>
        {renderBackdrop(0.28, 6)}
        <div style={{ position: 'relative', zIndex: 2, maxWidth: 1460, width: '100%' }}>
          <div style={{ fontSize: 20, fontWeight: 600, letterSpacing: '0.16em', textTransform: 'uppercase', color: scene.accentColor, marginBottom: 14, fontFamily: 'var(--font-mono), monospace' }}>
            {scene.eyebrow}
          </div>
          <div style={{ fontSize: 72, fontWeight: 800, color: '#FFFFFF', letterSpacing: '-0.03em', marginBottom: 14, fontFamily: 'var(--font-display), sans-serif' }}>
            {scene.headline}
          </div>
          {scene.subheadline && (
            <div style={{ fontSize: 26, color: '#94A3B8', marginBottom: 52 }}>{scene.subheadline}</div>
          )}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 34 }}>
            {scene.chartData.map((bar, idx) => {
              const s = spring({
                frame: Math.max(0, frame - 6 - idx * 8),
                fps,
                config: { damping: 16, stiffness: 88 },
              });
              const pct = ((bar.value / (bar.maxValue || 100)) * 100) * s;
              return (
                <div key={bar.label}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12, alignItems: 'baseline' }}>
                    <span style={{ fontSize: 30, fontWeight: bar.highlight ? 700 : 500, color: bar.highlight ? '#FFFFFF' : '#CBD5E1' }}>
                      {bar.label}
                    </span>
                    <span style={{ fontSize: 36, fontWeight: 700, color: bar.color, fontFamily: 'var(--font-mono), monospace', fontVariantNumeric: 'tabular-nums' }}>
                      {bar.displayValue}
                    </span>
                  </div>
                  <div style={{ height: 48, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
                    <div style={{ width: `${pct}%`, height: '100%', backgroundColor: bar.color, borderRadius: 12 }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // ---------- SPLIT COMPARE ----------
  if (scene.layout === 'split-compare' && scene.split) {
    return (
      <div style={{ width: '100%', height: '100%', position: 'relative', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 112px' }}>
        {renderBackdrop(0.24, 6)}
        <div style={{ position: 'relative', zIndex: 2, width: '100%', maxWidth: 1600, margin: '0 auto' }}>
          <div style={{ fontSize: 20, fontWeight: 600, letterSpacing: '0.16em', textTransform: 'uppercase', color: scene.accentColor, marginBottom: 12, fontFamily: 'var(--font-mono), monospace' }}>
            {scene.eyebrow}
          </div>
          <div style={{ fontSize: 68, fontWeight: 800, color: '#FFFFFF', letterSpacing: '-0.03em', marginBottom: 46, fontFamily: 'var(--font-display), sans-serif' }}>
            {scene.headline}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 36 }}>
            {scene.split.map((side, idx) => {
              const s = spring({
                frame: Math.max(0, frame - idx * 10),
                fps,
                config: { damping: 18, stiffness: 115 },
              });
              return (
                <div
                  key={side.title}
                  style={{
                    padding: '44px 48px',
                    borderRadius: 24,
                    backgroundColor: idx === 1 ? 'rgba(15,23,42,0.88)' : 'rgba(15,23,42,0.62)',
                    border: `1px solid ${side.accent}${idx === 1 ? '77' : '33'}`,
                    transform: `translateY(${(1 - s) * 32}px)`,
                    opacity: 0.85 + s * 0.15,
                  }}
                >
                  <div style={{ fontSize: 17, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: side.accent, marginBottom: 14, fontFamily: 'var(--font-mono), monospace' }}>
                    {side.eyebrow}
                  </div>
                  <div style={{ fontSize: 44, fontWeight: 700, color: '#F8FAFC', marginBottom: 28, fontFamily: 'var(--font-display), sans-serif' }}>
                    {side.title}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                    {side.points.map((pt) => (
                      <div key={pt} style={{ fontSize: 26, color: '#CBD5E1', lineHeight: 1.4, display: 'flex', alignItems: 'center', gap: 14 }}>
                        <span style={{ width: 9, height: 9, borderRadius: '50%', backgroundColor: side.accent, flexShrink: 0 }} />
                        <span>{pt}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // ---------- ROADMAP GRID (4 Shifts) ----------
  if (scene.layout === 'roadmap-grid' && scene.items) {
    return (
      <div style={{ width: '100%', height: '100%', position: 'relative', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 112px' }}>
        {renderBackdrop(0.28, 6)}
        <div style={{ position: 'relative', zIndex: 2, width: '100%', maxWidth: 1620, margin: '0 auto' }}>
          <div style={{ fontSize: 20, fontWeight: 600, letterSpacing: '0.16em', textTransform: 'uppercase', color: scene.accentColor, marginBottom: 12, fontFamily: 'var(--font-mono), monospace' }}>
            {scene.eyebrow}
          </div>
          <div style={{ fontSize: 68, fontWeight: 800, color: '#FFFFFF', letterSpacing: '-0.03em', marginBottom: 46, fontFamily: 'var(--font-display), sans-serif' }}>
            {scene.headline}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 26 }}>
            {scene.items.map((item, idx) => {
              const s = spring({
                frame: Math.max(0, frame - idx * 6),
                fps,
                config: { damping: 16, stiffness: 110 },
              });
              return (
                <div
                  key={item.tag}
                  style={{
                    padding: '38px 32px',
                    borderRadius: 22,
                    backgroundColor: 'rgba(11,16,27,0.86)',
                    border: `1px solid ${(item.accent || scene.accentColor)}44`,
                    transform: `translateY(${(1 - s) * 34}px)`,
                    opacity: 0.85 + s * 0.15,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 18,
                  }}
                >
                  <div style={{ fontSize: 48, fontWeight: 800, color: item.accent || scene.accentColor, fontFamily: 'var(--font-mono), monospace', fontVariantNumeric: 'tabular-nums' }}>
                    {item.tag}
                  </div>
                  <div style={{ fontSize: 32, fontWeight: 700, color: '#F8FAFC', lineHeight: 1.15 }}>{item.title}</div>
                  <div style={{ fontSize: 21, color: '#94A3B8', lineHeight: 1.45 }}>{item.detail}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // ---------- TIMELINE STACK / QUANTUM ARCHITECTURE ----------
  if ((scene.layout === 'timeline-stack' || scene.layout === 'quantum-architecture') && scene.items) {
    return (
      <div style={{ width: '100%', height: '100%', position: 'relative', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 128px' }}>
        {renderBackdrop(0.32, 4)}
        <div style={{ position: 'relative', zIndex: 2, maxWidth: 1460, width: '100%' }}>
          <div style={{ fontSize: 20, fontWeight: 600, letterSpacing: '0.16em', textTransform: 'uppercase', color: scene.accentColor, marginBottom: 14, fontFamily: 'var(--font-mono), monospace' }}>
            {scene.eyebrow}
          </div>
          <div style={{ fontSize: 74, fontWeight: 800, color: '#FFFFFF', letterSpacing: '-0.03em', marginBottom: 48, fontFamily: 'var(--font-display), sans-serif' }}>
            {scene.headline}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
            {scene.items.map((item, idx) => {
              const s = spring({
                frame: Math.max(0, frame - idx * 12),
                fps,
                config: { damping: 16, stiffness: 110 },
              });
              return (
                <div
                  key={item.tag}
                  style={{
                    padding: '38px 44px',
                    borderRadius: 22,
                    backgroundColor: 'rgba(11,16,27,0.88)',
                    border: `1px solid ${(item.accent || scene.accentColor)}55`,
                    display: 'grid',
                    gridTemplateColumns: '210px 1fr',
                    alignItems: 'center',
                    gap: 32,
                    transform: `translateX(${(1 - s) * 36}px)`,
                    opacity: s,
                  }}
                >
                  <div style={{ fontSize: 28, fontWeight: 700, color: item.accent || scene.accentColor, fontFamily: 'var(--font-mono), monospace' }}>
                    {item.tag}
                  </div>
                  <div>
                    <div style={{ fontSize: 40, fontWeight: 700, color: '#FFFFFF', marginBottom: 8 }}>{item.title}</div>
                    <div style={{ fontSize: 24, color: '#94A3B8' }}>{item.detail}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // ---------- QUOTE / THESIS CARD ----------
  if (scene.layout === 'quote-thesis') {
    return (
      <div style={{ width: '100%', height: '100%', position: 'relative', display: 'flex', alignItems: 'center', padding: '0 140px' }}>
        {renderBackdrop(0.32, 3)}
        <div style={{ position: 'relative', zIndex: 2, maxWidth: 1360 }}>
          <div style={{ fontSize: 20, fontWeight: 600, letterSpacing: '0.16em', textTransform: 'uppercase', color: scene.accentColor, marginBottom: 20, fontFamily: 'var(--font-mono), monospace' }}>
            {scene.eyebrow}
          </div>
          <div style={{ fontSize: 56, fontWeight: 700, color: '#F8FAFC', letterSpacing: '-0.025em', lineHeight: 1.28, opacity: enter, transform: `translateY(${(1 - enter) * 24}px)`, fontFamily: 'var(--font-display), "Noto Sans Ethiopic", sans-serif' }}>
            “{scene.body || scene.subheadline || scene.headline}”
          </div>
          <div style={{ marginTop: 32, fontSize: 24, fontWeight: 600, color: scene.accentColor, opacity: delayed }}>
            {scene.headline}
          </div>
        </div>
      </div>
    );
  }

  // ---------- DEFAULT: EDITORIAL PHOTO ----------
  return (
    <div style={{ width: '100%', height: '100%', position: 'relative', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', padding: '96px 128px' }}>
      {renderBackdrop(0.68, 0)}
      <div style={{ position: 'relative', zIndex: 2, maxWidth: 1220 }}>
        <div
          style={{
            fontSize: 20,
            fontWeight: 600,
            letterSpacing: '0.18em',
            textTransform: 'uppercase',
            color: scene.accentColor,
            marginBottom: 16,
            fontFamily: 'var(--font-mono), monospace',
            opacity: enter,
          }}
        >
          {scene.eyebrow}
        </div>
        <div
          style={{
            fontSize: 82,
            fontWeight: 800,
            color: '#FFFFFF',
            letterSpacing: '-0.03em',
            lineHeight: 1.03,
            textShadow: '0 16px 48px rgba(0,0,0,0.6)',
            opacity: enter,
            transform: `translateY(${(1 - enter) * 26}px)`,
            fontFamily: 'var(--font-display), "Noto Sans Ethiopic", sans-serif',
          }}
        >
          {scene.headline}
        </div>
        {scene.subheadline && (
          <div
            style={{
              marginTop: 22,
              fontSize: 32,
              color: '#E2E8F0',
              lineHeight: 1.38,
              maxWidth: 980,
              opacity: delayed,
              transform: `translateY(${(1 - delayed) * 18}px)`,
              fontFamily: 'var(--font-body), "Noto Sans Ethiopic", sans-serif',
            }}
          >
            {scene.subheadline}
          </div>
        )}
      </div>
    </div>
  );
};
