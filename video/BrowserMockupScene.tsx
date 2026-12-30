import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { ArrowLeft, ArrowRight, Lock, MousePointer2, RotateCw, ShieldCheck, CheckCircle2, Sparkles, Terminal, Layers, Play, FileCode2 } from 'lucide-react';
import type { SceneSegment } from '../lib/timeline-schema';
import { cubicBezier } from '../lib/timeline-utils';
import { BrandLogo } from './BrandLogo';
import { TypedText } from './TypedText';

interface BrowserMockupSceneProps {
  scene: SceneSegment;
  durationInFrames: number;
  typingEnabled?: boolean;
}

export const BrowserMockupScene: React.FC<BrowserMockupSceneProps> = ({
  scene,
  durationInFrames,
  typingEnabled = true,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const progress = Math.min(1, Math.max(0, frame / Math.max(1, durationInFrames - 1)));

  const enterSpring = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 120, mass: 0.9 },
  });

  const rotX = interpolate(progress, [0, 0.5, 1], [5, 1.2, 0], { easing: Easing.bezier(0.16, 1, 0.3, 1) });
  const rotY = interpolate(progress, [0, 0.5, 1], [-6, -1.5, 2], { easing: Easing.bezier(0.16, 1, 0.3, 1) });
  const camScale = interpolate(progress, [0, 0.45, 1], [0.95, 1.02, 1.06], { easing: Easing.bezier(0.16, 1, 0.3, 1) });

  // Evaluate Bezier-curved human cursor path
  const waypoints = scene.cursorPath && scene.cursorPath.length >= 2
    ? scene.cursorPath
    : [
        { atProgress: 0.05, x: 20, y: 78 },
        { atProgress: 0.5, x: 52, y: 42, click: true },
        { atProgress: 0.9, x: 74, y: 30 },
      ];

  let segIdx = 0;
  for (let i = 0; i < waypoints.length - 1; i++) {
    if (progress >= waypoints[i].atProgress) segIdx = i;
  }
  const from = waypoints[segIdx];
  const to = waypoints[Math.min(waypoints.length - 1, segIdx + 1)];
  const span = Math.max(0.01, to.atProgress - from.atProgress);
  const localT = Math.max(0, Math.min(1, (progress - from.atProgress) / span));
  const easedT = Easing.bezier(0.22, 1, 0.36, 1)(localT);

  const cx = cubicBezier(
    from.x,
    from.x + (to.x - from.x) * 0.28 + (segIdx % 2 === 0 ? -6 : 6),
    from.x + (to.x - from.x) * 0.72 + (segIdx % 2 === 0 ? 5 : -5),
    to.x,
    easedT
  );
  const cy = cubicBezier(
    from.y,
    from.y + (to.y - from.y) * 0.15 - 6,
    from.y + (to.y - from.y) * 0.85 + 4,
    to.y,
    easedT
  );

  let activeRipple: { x: number; y: number; t: number } | null = null;
  for (const wp of waypoints) {
    if (wp.click) {
      const clickFrame = wp.atProgress * durationInFrames;
      const delta = frame - clickFrame;
      if (delta >= 0 && delta <= 20) {
        activeRipple = { x: wp.x, y: wp.y, t: delta / 20 };
      }
    }
  }

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        background: 'radial-gradient(ellipse at 30% 20%, #162033 0%, #090D16 62%, #05070B 100%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: scene.layout === 'code-editor' ? '40px 64px' : '56px 92px',
        perspective: 1800,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'linear-gradient(rgba(148,163,184,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.06) 1px, transparent 1px)',
          backgroundSize: '72px 72px',
          opacity: 0.55,
        }}
      />

      <div
        style={{
          position: 'absolute',
          width: 780,
          height: 520,
          borderRadius: '50%',
          background: scene.accentColor,
          opacity: 0.08,
          filter: 'blur(120px)',
          top: '15%',
          right: '10%',
        }}
      />

      {/* Context eyebrow */}
      <div
        style={{
          position: 'relative',
          zIndex: 3,
          width: '100%',
          maxWidth: scene.layout === 'code-editor' ? 1680 : 1480,
          marginBottom: 20,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          opacity: 0.9 + enterSpring * 0.1,
          transform: `translateY(${(1 - enterSpring) * 14}px)`,
        }}
      >
        <div>
          <div
            style={{
              fontSize: 18,
              fontWeight: 600,
              letterSpacing: '0.14em',
              textTransform: 'uppercase',
              color: scene.accentColor,
              marginBottom: 4,
              fontFamily: 'var(--font-mono), monospace',
            }}
          >
            {scene.eyebrow}
          </div>
          <div
            style={{
              fontSize: 42,
              fontWeight: 700,
              color: '#F8FAFC',
              letterSpacing: '-0.025em',
              lineHeight: 1.05,
              fontFamily: 'var(--font-display), "Noto Sans Ethiopic", sans-serif',
            }}
          >
            {scene.headline}
          </div>
        </div>
        {scene.logo && (
          <div
            style={{
              padding: 14,
              borderRadius: 16,
              backgroundColor: 'rgba(255,255,255,0.05)',
              border: '1px solid rgba(255,255,255,0.1)',
            }}
          >
            <BrandLogo src={scene.logo} alt={scene.headline} size={42} />
          </div>
        )}
      </div>

      {/* macOS-style window frame */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          width: '100%',
          maxWidth: scene.layout === 'code-editor' ? 1680 : 1480,
          height: scene.layout === 'code-editor' ? 760 : 690,
          borderRadius: 22,
          backgroundColor: '#0D1320',
          border: '1px solid rgba(148,163,184,0.22)',
          boxShadow: '0 40px 100px rgba(0,0,0,0.65), 0 0 0 1px rgba(255,255,255,0.05) inset',
          overflow: 'hidden',
          transform: `scale(${camScale * (0.95 + enterSpring * 0.05)}) rotateX(${rotX}deg) rotateY(${rotY}deg)`,
          transformStyle: 'preserve-3d',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Window Top Chrome */}
        <div
          style={{
            height: 56,
            backgroundColor: '#131C2E',
            borderBottom: '1px solid rgba(148,163,184,0.15)',
            display: 'flex',
            alignItems: 'center',
            padding: '0 22px',
            gap: 20,
          }}
        >
          <div style={{ display: 'flex', gap: 10 }}>
            <div style={{ width: 13, height: 13, borderRadius: '50%', backgroundColor: '#FF5F57' }} />
            <div style={{ width: 13, height: 13, borderRadius: '50%', backgroundColor: '#FEBC2E' }} />
            <div style={{ width: 13, height: 13, borderRadius: '50%', backgroundColor: '#28C840' }} />
          </div>
          {scene.layout === 'code-editor' ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#E2E8F0', fontSize: 16, fontFamily: 'var(--font-mono), monospace', flex: 1 }}>
              <FileCode2 size={17} color={scene.accentColor} />
              <span>{scene.codeSnippet?.fileName || 'agent-worker.ts'}</span>
              <span style={{ color: '#64748B', fontSize: 14 }}>— Autonomous IDE</span>
            </div>
          ) : (
            <>
              <div style={{ display: 'flex', gap: 12, color: '#64748B' }}>
                <ArrowLeft size={18} />
                <ArrowRight size={18} />
                <RotateCw size={16} />
              </div>
              <div
                style={{
                  flex: 1,
                  height: 34,
                  borderRadius: 9,
                  backgroundColor: '#0B101B',
                  border: '1px solid rgba(148,163,184,0.14)',
                  display: 'flex',
                  alignItems: 'center',
                  padding: '0 14px',
                  gap: 10,
                  color: '#CBD5E1',
                  fontSize: 16,
                  fontFamily: 'var(--font-mono), monospace',
                }}
              >
                <Lock size={14} color="#10B981" />
                <TypedText
                  text={scene.browserUrl || 'app.local/workspace'}
                  enabled={typingEnabled}
                  durationFrames={28}
                  cursorColor="#10B981"
                />
              </div>
            </>
          )}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#94A3B8', fontSize: 15 }}>
            {scene.layout === 'code-editor' ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 14px', borderRadius: 8, backgroundColor: `${scene.accentColor}22`, border: `1px solid ${scene.accentColor}66`, color: scene.accentColor, fontWeight: 600 }}>
                <Play size={14} />
                <span>Run Tests</span>
              </div>
            ) : (
              <>
                <ShieldCheck size={16} color={scene.accentColor} />
                <span style={{ fontFamily: 'var(--font-mono), monospace' }}>LIVE SESSION</span>
              </>
            )}
          </div>
        </div>

        {/* Viewport Body */}
        <div
          style={{
            flex: 1,
            padding: scene.layout === 'code-editor' ? '0' : '38px 46px',
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            gap: 26,
            background: 'linear-gradient(180deg, #0D1320 0%, #090E18 100%)',
          }}
        >
          {/* Layout Variant 0: Full-Screen Interactive OS / IDE Code Editor */}
          {scene.layout === 'code-editor' && (() => {
            const snippet = scene.codeSnippet || {
              fileName: 'autonomous-agent.ts',
              language: 'TypeScript',
              lines: [
                'import { AgentRuntime, BrowserTool } from "@workspace/runtime";',
                '',
                'export async function executeTask(goal: string) {',
                '  const agent = new AgentRuntime({ contextWindow: 1_000_000 });',
                '  const session = await BrowserTool.open("workspace.internal");',
                '  const plan = await agent.reasonWithRecurrentDepth(goal);',
                '  const result = await session.runMultiStepWorkflow(plan);',
                '  return await agent.verifyAndCommit(result);',
                '}',
              ],
              terminalTitle: 'Terminal — zsh',
              terminalLines: [
                '$ tsx scripts/run-agent.ts --verify',
                '✓ Parsed 48,200 spreadsheet records',
                '✓ Patched API auth middleware (2 files)',
                '✓ All 24 integration tests passed (1.4s)',
                '→ Ready for staging deployment',
              ],
            };
            const fullCode = snippet.lines.join('\n');
            const totalChars = fullCode.length;
            const revealedChars = typingEnabled
              ? Math.floor(interpolate(frame, [0, Math.floor(durationInFrames * 0.68)], [Math.min(48, totalChars), totalChars], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
              : totalChars;

            const termLinesShown = Math.floor(
              interpolate(frame, [Math.floor(durationInFrames * 0.3), Math.floor(durationInFrames * 0.9)], [1, snippet.terminalLines.length], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              })
            );

            let consumed = 0;
            return (
              <div style={{ display: 'grid', gridTemplateColumns: '1.35fr 0.65fr', flex: 1, height: '100%' }}>
                {/* Code Editor Pane */}
                <div style={{ padding: '28px 34px', backgroundColor: '#0A0F1A', borderRight: '1px solid rgba(148,163,184,0.14)', fontFamily: 'var(--font-mono), monospace', fontSize: 21, lineHeight: 1.72, overflow: 'hidden' }}>
                  {snippet.lines.map((line, i) => {
                    const lineStart = consumed;
                    consumed += line.length + 1;
                    const showCount = Math.max(0, Math.min(line.length, revealedChars - lineStart));
                    const shown = line.slice(0, showCount);
                    const isActiveLine = revealedChars >= lineStart && revealedChars <= consumed;

                    // Crisp syntax tinting
                    const isComment = line.trim().startsWith('//');
                    const isImport = line.trim().startsWith('import ') || line.trim().startsWith('export ');
                    return (
                      <div
                        key={i}
                        style={{
                          display: 'flex',
                          gap: 24,
                          backgroundColor: isActiveLine ? 'rgba(56,189,248,0.08)' : 'transparent',
                          padding: '0 8px',
                          borderRadius: 6,
                        }}
                      >
                        <span style={{ color: '#475569', width: 28, textAlign: 'right', userSelect: 'none' }}>{i + 1}</span>
                        <span style={{ color: isComment ? '#64748B' : isImport ? '#38BDF8' : '#E2E8F0', whiteSpace: 'pre' }}>
                          {shown}
                          {isActiveLine && Math.floor(frame / 8) % 2 === 0 && (
                            <span style={{ display: 'inline-block', width: 10, height: 22, backgroundColor: scene.accentColor, verticalAlign: '-4px', marginLeft: 2 }} />
                          )}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Live Terminal Pane */}
                <div style={{ padding: '26px 28px', backgroundColor: '#06090F', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', fontFamily: 'var(--font-mono), monospace' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: scene.accentColor, fontSize: 16, fontWeight: 600, marginBottom: 22 }}>
                      <Terminal size={18} />
                      <span>{snippet.terminalTitle}</span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, fontSize: 18, lineHeight: 1.55 }}>
                      {snippet.terminalLines.slice(0, termLinesShown).map((tLine, idx) => (
                        <div
                          key={idx}
                          style={{
                            color: tLine.startsWith('✓') ? '#10B981' : tLine.startsWith('→') ? '#38BDF8' : tLine.startsWith('$') ? '#F8FAFC' : '#CBD5E1',
                          }}
                        >
                          {tLine}
                        </div>
                      ))}
                    </div>
                  </div>
                  <div style={{ borderTop: '1px solid rgba(148,163,184,0.14)', paddingTop: 18 }}>
                    <div style={{ fontSize: 14, color: '#64748B', marginBottom: 8 }}>Agent Task Progress</div>
                    <div style={{ height: 8, borderRadius: 99, backgroundColor: 'rgba(148,163,184,0.16)', overflow: 'hidden' }}>
                      <div style={{ width: `${Math.min(100, Math.round(progress * 112))}%`, height: '100%', backgroundColor: scene.accentColor }} />
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {scene.layout !== 'code-editor' && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div
                style={{
                  fontSize: 28,
                  fontWeight: 700,
                  color: '#F8FAFC',
                  fontFamily: 'var(--font-display), "Noto Sans Ethiopic", sans-serif',
                }}
              >
                {scene.browserTitle || scene.headline}
              </div>
              <div
                style={{
                  fontSize: 15,
                  color: '#94A3B8',
                  fontFamily: 'var(--font-mono), monospace',
                  border: '1px solid rgba(148,163,184,0.2)',
                  padding: '6px 14px',
                  borderRadius: 8,
                }}
              >
                Verified 2026 Run
              </div>
            </div>
          )}

          {/* Layout Variant 1: Benchmark Chart */}
          {scene.layout === 'browser-benchmark' && scene.chartData && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 26, marginTop: 12 }}>
              {scene.chartData.map((bar, i) => {
                const barDelay = 6 + i * 7;
                const barSpring = spring({
                  frame: Math.max(0, frame - barDelay),
                  fps,
                  config: { damping: 16, stiffness: 90 },
                });
                const pct = ((bar.value / (bar.maxValue || 100)) * 100) * Math.max(0.15, barSpring);
                return (
                  <div key={bar.label} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                      <span style={{ fontSize: 24, fontWeight: bar.highlight ? 700 : 500, color: bar.highlight ? '#FFFFFF' : '#CBD5E1' }}>
                        {bar.label}
                      </span>
                      <span style={{ fontSize: 28, fontWeight: 700, color: bar.highlight ? bar.color : '#94A3B8', fontFamily: 'var(--font-mono), monospace', fontVariantNumeric: 'tabular-nums' }}>
                        {bar.displayValue}
                      </span>
                    </div>
                    <div style={{ height: 36, borderRadius: 10, backgroundColor: 'rgba(148,163,184,0.1)', overflow: 'hidden' }}>
                      <div style={{ width: `${pct}%`, height: '100%', borderRadius: 10, backgroundColor: bar.color, boxShadow: bar.highlight ? `0 0 28px ${bar.color}55` : undefined }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Layout Variant 2: Multi-step Workflow Trace */}
          {scene.layout === 'browser-workflow' && scene.items && (
            <div style={{ display: 'grid', gridTemplateColumns: '1.15fr 0.85fr', gap: 32, flex: 1, alignItems: 'stretch' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                {scene.items.map((item, i) => {
                  const appear = spring({
                    frame: Math.max(0, frame - i * 16),
                    fps,
                    config: { damping: 18, stiffness: 120 },
                  });
                  const isActive = progress >= (i + 0.08) / scene.items!.length;
                  return (
                    <div
                      key={item.tag}
                      style={{
                        padding: '24px 28px',
                        borderRadius: 14,
                        backgroundColor: isActive ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.02)',
                        border: `1px solid ${isActive ? (item.accent || scene.accentColor) + '66' : 'rgba(148,163,184,0.14)'}`,
                        opacity: 0.8 + appear * 0.2,
                        transform: `translateX(${(1 - appear) * 24}px)`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 20,
                      }}
                    >
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <span style={{ fontSize: 14, fontWeight: 700, letterSpacing: '0.12em', color: item.accent || scene.accentColor, fontFamily: 'var(--font-mono), monospace' }}>
                          {item.tag}
                        </span>
                        <span style={{ fontSize: 24, fontWeight: 600, color: '#F8FAFC' }}>{item.title}</span>
                        <span style={{ fontSize: 18, color: '#94A3B8' }}>{item.detail}</span>
                      </div>
                      <CheckCircle2 size={28} color={isActive ? item.accent || '#10B981' : '#334155'} />
                    </div>
                  );
                })}
              </div>
              <div
                style={{
                  borderRadius: 16,
                  backgroundColor: '#070B12',
                  border: '1px solid rgba(148,163,184,0.14)',
                  padding: 28,
                  fontFamily: 'var(--font-mono), monospace',
                  fontSize: 17,
                  lineHeight: 1.75,
                  color: '#CBD5E1',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: scene.accentColor, fontWeight: 600 }}>
                  <Terminal size={18} />
                  <span>Execution Console</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div><span style={{ color: '#64748B' }}>01</span> Inspecting workspace state</div>
                  <div><span style={{ color: '#64748B' }}>02</span> Planning multi-step edits</div>
                  <div><span style={{ color: '#10B981' }}>03</span> Applying verified patch</div>
                  <div><span style={{ color: '#38BDF8' }}>04</span> Running validation suite</div>
                  <div><span style={{ color: '#A78BFA' }}>05</span> Updating deployment config</div>
                </div>
                <div style={{ height: 8, borderRadius: 99, backgroundColor: 'rgba(148,163,184,0.15)', overflow: 'hidden' }}>
                  <div style={{ width: `${Math.min(100, progress * 115)}%`, height: '100%', backgroundColor: scene.accentColor }} />
                </div>
              </div>
            </div>
          )}

          {/* Layout Variant 3: Foldable Split-Pane Multitasking */}
          {scene.layout === 'tablet-multitask' && scene.items && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 28, flex: 1 }}>
              {scene.items.map((pane, idx) => {
                const unfold = spring({
                  frame: Math.max(0, frame - idx * 8),
                  fps,
                  config: { damping: 16, stiffness: 100 },
                });
                return (
                  <div
                    key={pane.tag}
                    style={{
                      borderRadius: 18,
                      backgroundColor: '#111927',
                      border: '1px solid rgba(226,232,240,0.18)',
                      padding: 36,
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      transform: `scaleX(${0.88 + unfold * 0.12})`,
                      opacity: 0.85 + unfold * 0.15,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ fontSize: 15, fontWeight: 700, letterSpacing: '0.12em', color: pane.accent || '#38BDF8', fontFamily: 'var(--font-mono), monospace' }}>
                        {pane.tag}
                      </span>
                      {idx === 0 ? <Layers size={22} color="#94A3B8" /> : <Sparkles size={22} color="#10B981" />}
                    </div>
                    <div>
                      <div style={{ fontSize: 34, fontWeight: 700, color: '#F8FAFC', marginBottom: 14 }}>{pane.title}</div>
                      <div style={{ fontSize: 22, color: '#94A3B8', lineHeight: 1.5 }}>{pane.detail}</div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      <div style={{ height: 14, width: '92%', borderRadius: 6, backgroundColor: 'rgba(148,163,184,0.14)' }} />
                      <div style={{ height: 14, width: '76%', borderRadius: 6, backgroundColor: 'rgba(148,163,184,0.10)' }} />
                      <div style={{ height: 14, width: '84%', borderRadius: 6, backgroundColor: `${pane.accent || '#38BDF8'}44` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Click Ripple */}
          {activeRipple && (
            <div
              style={{
                position: 'absolute',
                left: `${activeRipple.x}%`,
                top: `${activeRipple.y}%`,
                width: 96,
                height: 96,
                marginLeft: -48,
                marginTop: -48,
                borderRadius: '50%',
                border: `3px solid ${scene.accentColor}`,
                opacity: 1 - activeRipple.t,
                transform: `scale(${0.25 + activeRipple.t * 1.15})`,
                pointerEvents: 'none',
                zIndex: 20,
              }}
            />
          )}

          {/* Bezier-Curved Cursor */}
          <div
            style={{
              position: 'absolute',
              left: `${cx}%`,
              top: `${cy}%`,
              transform: `translate(-4px, -4px) scale(${activeRipple && activeRipple.t < 0.25 ? 0.85 : 1})`,
              pointerEvents: 'none',
              zIndex: 25,
              filter: 'drop-shadow(0 8px 18px rgba(0,0,0,0.6))',
            }}
          >
            <MousePointer2 size={38} fill="#FFFFFF" color="#0F172A" strokeWidth={2} />
          </div>
        </div>
      </div>
    </div>
  );
};
