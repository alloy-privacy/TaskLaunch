import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Easing,
  interpolate,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type { DocumentaryProject, SceneSegment } from '../lib/timeline-schema';
import { getChapterAtTime, secondsToFrames } from '../lib/timeline-utils';
import { EditorialScene } from './EditorialScene';
import { BrowserMockupScene } from './BrowserMockupScene';
import { TypedText } from './TypedText';

export interface DocumentaryCompositionProps {
  project: DocumentaryProject;
  sfxGain?: number;
  showSubtitles?: boolean;
  typingEnabled?: boolean;
  muted?: boolean;
}

const TransitionWrapper: React.FC<{
  scene: SceneSegment;
  durationInFrames: number;
  children: React.ReactNode;
}> = ({ scene, durationInFrames, children }) => {
  const frame = useCurrentFrame();
  const inFrames = Math.min(9, Math.floor(durationInFrames * 0.25));
  const t = interpolate(frame, [0, Math.max(1, inFrames)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  let transform = 'none';
  let opacity = 1;
  let clipPath: string | undefined;

  switch (scene.transition) {
    case 'whip-zoom-in':
      transform = `scale(${1.12 - 0.12 * t})`;
      opacity = 0.85 + 0.15 * t;
      break;
    case 'horizontal-slide':
      transform = `translate3d(${(1 - t) * 110}px, 0, 0)`;
      opacity = 0.85 + 0.15 * t;
      break;
    case 'perspective-tilt':
      transform = `perspective(1400px) rotateY(${(1 - t) * 10}deg) scale(${0.97 + 0.03 * t})`;
      opacity = 0.88 + 0.12 * t;
      break;
    case 'vertical-wipe':
      clipPath = `inset(${(1 - t) * 100}% 0 0 0)`;
      break;
    case 'match-cut-morph':
      transform = `scale(${0.95 + 0.05 * t})`;
      opacity = 0.85 + 0.15 * t;
      break;
    case 'hard-impact-cut':
    default:
      transform = `scale(${1.04 - 0.04 * t})`;
      opacity = 0.92 + 0.08 * t;
      break;
  }

  return (
    <AbsoluteFill style={{ transform, opacity, clipPath, willChange: 'transform, opacity' }}>
      {children}
    </AbsoluteFill>
  );
};

export const DocumentaryComposition: React.FC<DocumentaryCompositionProps> = ({
  project,
  sfxGain = 1,
  showSubtitles = true,
  typingEnabled = true,
  muted = false,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const currentSec = frame / fps;
  const activeChapter = getChapterAtTime(project.chapters, currentSec);
  const progressPct = Math.min(100, (frame / Math.max(1, durationInFrames)) * 100);
  const voClean = project.audioSrc.startsWith('/') ? project.audioSrc.slice(1) : project.audioSrc;

  return (
    <AbsoluteFill style={{ backgroundColor: '#05070B', overflow: 'hidden' }}>
      {/* Frame-accurate Voice-Over Master Track */}
      <Audio src={staticFile(voClean)} volume={muted ? 0 : 1} />

      {/* Dual-Mode Scene Sequences + Real Studio Editing SFX */}
      {project.scenes.map((scene) => {
        const from = secondsToFrames(scene.startSec, fps);
        const end = secondsToFrames(scene.endSec, fps);
        const dur = Math.max(1, end - from);

        return (
          <Sequence key={scene.id} from={from} durationInFrames={dur} name={scene.id}>
            <TransitionWrapper scene={scene} durationInFrames={dur}>
              {scene.mode === 'computer-ui' ? (
                <BrowserMockupScene
                  scene={scene}
                  durationInFrames={dur}
                  typingEnabled={typingEnabled}
                />
              ) : (
                <EditorialScene
                  scene={scene}
                  durationInFrames={dur}
                  typingEnabled={typingEnabled}
                />
              )}
            </TransitionWrapper>

            {/* Typed lower-third caption synced to narration cue */}
            {showSubtitles && scene.narrationCue && (
              <div
                style={{
                  position: 'absolute',
                  bottom: 38,
                  left: 0,
                  right: 0,
                  display: 'flex',
                  justifyContent: 'center',
                  pointerEvents: 'none',
                  zIndex: 40,
                }}
              >
                <div
                  style={{
                    maxWidth: 1220,
                    padding: '10px 26px',
                    borderRadius: 10,
                    backgroundColor: 'rgba(5,7,11,0.78)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    color: '#F1F5F9',
                    fontSize: 22,
                    fontWeight: 500,
                    letterSpacing: '0.005em',
                    textAlign: 'center',
                    fontFamily: 'var(--font-body), "Noto Sans Ethiopic", sans-serif',
                  }}
                >
                  <TypedText
                    text={scene.narrationCue}
                    enabled={typingEnabled}
                    startFrame={0}
                    durationFrames={Math.min(54, Math.floor(dur * 0.72))}
                    cursorColor={scene.accentColor}
                    showCursor={typingEnabled}
                  />
                </div>
              </div>
            )}

            {/* Real Ducked Studio SFX Cues (Zero Synthesized Beeps) */}
            {!muted &&
              sfxGain > 0 &&
              scene.sfx.map((cue, idx) => {
                if (!typingEnabled && (cue.id === 'keyboard-type' || cue.id === 'keyboard-single')) {
                  return null;
                }
                const sfxOffset = secondsToFrames(cue.offsetSec, fps);
                const maxLen = Math.max(12, dur - sfxOffset + 15);
                return (
                  <Sequence
                    key={`${scene.id}-sfx-${idx}-${cue.id}`}
                    from={sfxOffset}
                    durationInFrames={maxLen}
                    layout="none"
                  >
                    <Audio
                      src={staticFile(`sfx/${cue.id}.mp3`)}
                      volume={Math.min(0.45, cue.volume * sfxGain)}
                    />
                  </Sequence>
                );
              })}
          </Sequence>
        );
      })}

      {/* Broadcast Top Hairline Progress Bar + Quiet Chapter Marker */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 4,
          backgroundColor: 'rgba(255,255,255,0.08)',
          zIndex: 60,
        }}
      >
        <div
          style={{
            height: '100%',
            width: `${progressPct}%`,
            backgroundColor: activeChapter?.accentColor || '#38BDF8',
          }}
        />
      </div>

      {activeChapter && (
        <div
          style={{
            position: 'absolute',
            top: 26,
            left: 42,
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            zIndex: 60,
            pointerEvents: 'none',
            fontFamily: 'var(--font-mono), monospace',
            fontSize: 16,
            color: 'rgba(241,245,249,0.75)',
            letterSpacing: '0.08em',
          }}
        >
          <span style={{ color: activeChapter.accentColor, fontWeight: 700 }}>{activeChapter.number}</span>
          <span style={{ opacity: 0.45 }}>/</span>
          <span style={{ textTransform: 'uppercase' }}>{activeChapter.title}</span>
        </div>
      )}
    </AbsoluteFill>
  );
};
