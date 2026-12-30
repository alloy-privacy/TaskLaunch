import React from 'react';
import { interpolate, useCurrentFrame } from 'remotion';

interface TypedTextProps {
  text: string;
  startFrame?: number;
  durationFrames?: number;
  enabled?: boolean;
  showCursor?: boolean;
  cursorColor?: string;
  style?: React.CSSProperties;
}

export const TypedText: React.FC<TypedTextProps> = ({
  text,
  startFrame = 0,
  durationFrames = 36,
  enabled = true,
  showCursor = true,
  cursorColor = '#38BDF8',
  style,
}) => {
  const frame = useCurrentFrame();

  if (!enabled || !text) {
    return <span style={style}>{text}</span>;
  }

  // Keep a crisp whole-word minimum visible at frame 0 so poster frames never slice mid-word
  const targetFloor = Math.min(text.length, Math.max(10, Math.ceil(text.length * 0.28)));
  const nextSpace = text.indexOf(' ', targetFloor);
  const minVisible = nextSpace > 0 ? nextSpace : text.length;
  const charsShown = Math.floor(
    interpolate(
      frame,
      [startFrame, startFrame + Math.max(8, durationFrames)],
      [minVisible, text.length],
      {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      }
    )
  );

  const visibleText = text.slice(0, charsShown);
  const done = charsShown >= text.length;
  const cursorVisible = showCursor && (!done || Math.floor(frame / 10) % 2 === 0);

  return (
    <span style={style}>
      {visibleText}
      {cursorVisible && (
        <span
          style={{
            display: 'inline-block',
            width: '0.1em',
            minWidth: 3,
            height: '0.88em',
            marginLeft: '0.08em',
            verticalAlign: '-0.1em',
            backgroundColor: cursorColor,
            borderRadius: 1,
            opacity: done ? 0.6 : 0.95,
          }}
        />
      )}
    </span>
  );
};
