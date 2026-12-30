import React from 'react';
import { Composition } from 'remotion';
import { DocumentaryComposition } from './DocumentaryComposition';
import { DOCUMENTARY_PROJECT } from '../lib/documentary-timeline';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="TechDocumentary2026"
        component={DocumentaryComposition as unknown as React.FC<Record<string, unknown>>}
        durationInFrames={DOCUMENTARY_PROJECT.durationInFrames}
        fps={DOCUMENTARY_PROJECT.fps}
        width={DOCUMENTARY_PROJECT.width}
        height={DOCUMENTARY_PROJECT.height}
        defaultProps={{
          project: DOCUMENTARY_PROJECT,
          sfxGain: 1,
          showSubtitles: true,
          muted: false,
        }}
      />
    </>
  );
};
