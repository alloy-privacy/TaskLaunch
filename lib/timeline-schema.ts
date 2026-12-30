export type VisualMode = 'editorial' | 'computer-ui';

export type TransitionStyle =
  | 'whip-zoom-in'
  | 'horizontal-slide'
  | 'perspective-tilt'
  | 'hard-impact-cut'
  | 'match-cut-morph'
  | 'vertical-wipe';

export type SceneLayout =
  | 'title-slam'
  | 'editorial-photo'
  | 'split-compare'
  | 'metric-callout'
  | 'bar-chart'
  | 'line-chart'
  | 'architecture-diagram'
  | 'roadmap-grid'
  | 'brand-spotlight'
  | 'browser-benchmark'
  | 'browser-workflow'
  | 'code-editor'
  | 'tablet-multitask'
  | 'quantum-architecture'
  | 'quote-thesis'
  | 'timeline-stack';

export type SfxCueId =
  | 'whoosh-cinematic'
  | 'whoosh-fast'
  | 'bass-drop'
  | 'ui-click'
  | 'mouse-click'
  | 'camera-shutter'
  | 'riser-tension'
  | 'data-tick'
  | 'keyboard-type'
  | 'keyboard-single';

export interface SfxCue {
  id: SfxCueId;
  offsetSec: number; // relative to scene start
  volume: number; // strictly ducked between 0.10 and 0.35
}

export interface ChartDatum {
  label: string;
  value: number;
  maxValue?: number;
  displayValue: string;
  color: string;
  highlight?: boolean;
}

export interface LineChartPoint {
  label: string;
  value: number;
  displayValue?: string;
}

export interface DiagramNode {
  step: string;
  title: string;
  detail: string;
  accent?: string;
}

export interface CodeSnippetData {
  fileName: string;
  language: string;
  lines: string[];
  terminalTitle: string;
  terminalLines: string[];
}

export interface SplitSide {
  eyebrow: string;
  title: string;
  points: string[];
  accent: string;
  image?: string;
}

export interface CursorWaypoint {
  atProgress: number; // 0..1 within scene
  x: number; // 0..100 percent inside browser canvas
  y: number; // 0..100 percent inside browser canvas
  click?: boolean;
}

export interface SceneSegment {
  id: string;
  chapterId: string;
  index: number;
  startSec: number;
  endSec: number;
  mode: VisualMode;
  layout: SceneLayout;
  transition: TransitionStyle;
  eyebrow: string;
  headline: string;
  subheadline?: string;
  body?: string;
  narrationCue: string;
  typingText?: boolean;
  image?: string;
  video?: string; // local verified HD B-roll MP4
  secondaryImage?: string;
  logo?: string;
  secondaryLogos?: string[];
  accentColor: string;
  metricValue?: number;
  metricPrefix?: string;
  metricSuffix?: string;
  metricLabel?: string;
  metricContext?: string;
  chartData?: ChartDatum[];
  lineSeries?: LineChartPoint[];
  lineUnit?: string;
  diagramNodes?: DiagramNode[];
  codeSnippet?: CodeSnippetData;
  items?: Array<{ tag: string; title: string; detail: string; accent?: string }>;
  split?: [SplitSide, SplitSide];
  browserUrl?: string;
  browserTitle?: string;
  cursorPath?: CursorWaypoint[];
  sfx: SfxCue[];
}

export interface DocumentaryChapter {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  startSec: number;
  endSec: number;
  accentColor: string;
}

export interface DocumentaryProject {
  id?: string;
  title: string;
  subtitle: string;
  fps: number;
  width: number;
  height: number;
  durationSec: number;
  durationInFrames: number;
  audioSrc: string;
  waveformPeaks?: number[];
  chapters: DocumentaryChapter[];
  scenes: SceneSegment[];
}

export interface VerifiedImageAsset {
  id: string;
  localPath: string;
  width: number;
  height: number;
  bytes: number;
  source: string;
  credit: string;
  category: string;
  verified: boolean;
}

export interface VerifiedVideoAsset {
  id: string;
  localPath: string;
  width: number;
  height: number;
  durationSec: number;
  bytes: number;
  source: string;
  credit?: string;
  category: string;
  verified: boolean;
}

export interface VerifiedLogoAsset {
  slug: string;
  name: string;
  localPath: string;
  hex: string;
  source: string;
  verified: boolean;
}

export interface VerifiedSfxAsset {
  id: string;
  label: string;
  localPath: string;
  durationSec: number;
  bytes: number;
  source: string;
  credit: string;
  verified: boolean;
}

export interface AssetManifest {
  generatedAt: string;
  voiceover: {
    publicPath: string;
    durationSec: number;
    fps: number;
    durationInFrames: number;
    width: number;
    height: number;
    sizeBytes: number;
    waveformPeaks: number[];
  };
  images: VerifiedImageAsset[];
  videos?: VerifiedVideoAsset[];
  logos: VerifiedLogoAsset[];
  sfx: VerifiedSfxAsset[];
}
