import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import { NextRequest, NextResponse } from 'next/server';
import { audioAi, ai } from '@/lib/gemini';
import type {
  AssetManifest,
  DocumentaryChapter,
  DocumentaryProject,
  SceneLayout,
  SceneSegment,
  SfxCueId,
  TransitionStyle,
} from '@/lib/timeline-schema';

const execFileAsync = promisify(execFile);

const MAX_UPLOAD_BYTES = 25 * 1024 * 1024; // 25 MB
const FPS = 30;

const ALLOWED_EXTS = new Set(['.mp3', '.wav', '.m4a', '.ogg', '.webm']);
const TRANSITIONS: TransitionStyle[] = [
  'hard-impact-cut',
  'whip-zoom-in',
  'horizontal-slide',
  'perspective-tilt',
  'match-cut-morph',
  'vertical-wipe',
];

const ALLOWED_LAYOUTS: SceneLayout[] = [
  'title-slam',
  'editorial-photo',
  'split-compare',
  'metric-callout',
  'bar-chart',
  'line-chart',
  'architecture-diagram',
  'brand-spotlight',
  'browser-benchmark',
  'browser-workflow',
  'code-editor',
  'quote-thesis',
];

const ALLOWED_SFX: SfxCueId[] = [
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

function sanitizeSlug(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'voiceover';
}

async function probeDurationSec(filePath: string): Promise<number> {
  try {
    const { stdout } = await execFileAsync('ffprobe', [
      '-v',
      'error',
      '-show_entries',
      'format=duration',
      '-of',
      'default=noprint_wrappers=1:nokey=1',
      filePath,
    ]);
    const parsed = parseFloat(stdout.trim());
    if (Number.isFinite(parsed) && parsed > 0.5) return parsed;
  } catch {
    // fallback handled below
  }
  return 30;
}

async function extractWaveformPeaks(filePath: string, buckets = 260): Promise<number[]> {
  try {
    const { stdout } = await execFileAsync(
      'ffmpeg',
      ['-i', filePath, '-ac', '1', '-ar', '4000', '-f', 'f32le', '-v', 'error', 'pipe:1'],
      { encoding: 'buffer', maxBuffer: 24 * 1024 * 1024 }
    );
    const buf = stdout as unknown as Buffer;
    const totalSamples = Math.floor(buf.length / 4);
    if (totalSamples < buckets) {
      return Array.from({ length: buckets }, (_, i) => Number((0.25 + 0.5 * Math.abs(Math.sin(i * 0.25))).toFixed(3)));
    }
    const perBucket = Math.floor(totalSamples / buckets);
    const raw: number[] = [];
    for (let b = 0; b < buckets; b++) {
      let max = 0;
      const start = b * perBucket;
      for (let s = 0; s < perBucket; s += 8) {
        const idx = (start + s) * 4;
        if (idx + 4 <= buf.length) {
          const v = Math.abs(buf.readFloatLE(idx));
          if (v > max) max = v;
        }
      }
      raw.push(max);
    }
    const peak = Math.max(...raw, 0.001);
    return raw.map((v) => Number(Math.max(0.08, v / peak).toFixed(3)));
  } catch {
    return Array.from({ length: buckets }, (_, i) => Number((0.22 + 0.58 * Math.abs(Math.sin(i * 0.23))).toFixed(3)));
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        { error: 'GEMINI_API_KEY is not configured in the server environment.' },
        { status: 503 }
      );
    }

    const formData = await req.formData();
    const audioFile = formData.get('audio');
    const topicHint = String(formData.get('topic') || '').slice(0, 300);

    if (!audioFile || !(audioFile instanceof File)) {
      return NextResponse.json({ error: 'Please upload a valid MP3, WAV, or M4A audio file.' }, { status: 400 });
    }
    if (audioFile.size <= 0 || audioFile.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json({ error: 'Audio file must be between 1 byte and 25 MB.' }, { status: 400 });
    }

    // Save uploaded audio locally under public/audio/uploads/ with safe filename
    const rawExt = path.extname(audioFile.name).toLowerCase();
    const ext = ALLOWED_EXTS.has(rawExt) ? rawExt : '.mp3';
    const baseName = sanitizeSlug(path.basename(audioFile.name, rawExt));
    const fileName = `${Date.now()}-${baseName}${ext}`;
    const uploadsDir = path.resolve(process.cwd(), 'public/audio/uploads');
    fs.mkdirSync(uploadsDir, { recursive: true });
    const absPath = path.join(uploadsDir, fileName);

    const arrayBuf = await audioFile.arrayBuffer();
    const buffer = Buffer.from(arrayBuf);
    fs.writeFileSync(absPath, buffer);

    const audioSrc = `/audio/uploads/${fileName}`;

    // Measure exact duration & real waveform via ffprobe / ffmpeg
    const [durationSec, waveformPeaks] = await Promise.all([
      probeDurationSec(absPath),
      extractWaveformPeaks(absPath, 260),
    ]);
    const durationInFrames = Math.ceil(durationSec * FPS);

    // Load local verified asset manifest so the generated project ONLY references offline local assets
    const manifestPath = path.resolve(process.cwd(), 'data/asset-manifest.json');
    const manifest: AssetManifest | null = fs.existsSync(manifestPath)
      ? JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
      : null;

    const imagePaths = (manifest?.images || []).map((i) => i.localPath);
    const videoPaths = (manifest?.videos || []).map((v) => v.localPath);
    const logoPaths = (manifest?.logos || []).map((l) => l.localPath);

    // Step 1: Transcribe uploaded audio using gemini-3.5-transcribe (v1beta)
    const mimeType = audioFile.type && audioFile.type.startsWith('audio/') ? audioFile.type : 'audio/mpeg';
    const transcriptRes = await audioAi.interactions.create({
      model: 'gemini-3.5-transcribe',
      input: [
        { type: 'audio', data: buffer.toString('base64'), mime_type: mimeType },
        {
          type: 'text',
          text: 'Transcribe this documentary voice-over accurately with natural sentence punctuation.',
        },
      ],
      store: false,
    });

    const transcript = transcriptRes.output_text?.trim() || '';
    if (!transcript) {
      return NextResponse.json({ error: 'Empty transcription returned from audio model.' }, { status: 502 });
    }

    // Step 2: Generate a complete dual-mode DocumentaryProject timeline locked to exact audio length
    const targetSceneCount = Math.max(4, Math.min(48, Math.round(durationSec / 3.4)));
    const planPrompt = `You are a Remotion Documentary Director.
Build a complete fast-paced dual-mode video storyboard JSON for a ${durationSec.toFixed(2)}-second voice-over${topicHint ? ` (Topic hint: ${topicHint})` : ''}.

Rules:
- Generate approximately ${targetSceneCount} sequential scenes covering 0s to ${durationSec.toFixed(2)}s with NO gaps.
- Editorial scenes ("editorial") should cut briskly (2.0-3.5s). Complex charts, diagrams, and computer-ui demos ("computer-ui") can hold 5-8s.
- Alternate between "editorial" and "computer-ui" layouts when mentioning websites, benchmarks, software, or code.
- Allowed layouts: ${ALLOWED_LAYOUTS.join(', ')}.
- Allowed SFX ids: ${ALLOWED_SFX.join(', ')} (use keyboard-type or keyboard-single when typingText is true).
- Choose imagePath ONLY from: ${JSON.stringify(imagePaths.slice(0, 18))}
- Optionally choose videoPath ONLY from: ${JSON.stringify(videoPaths.slice(0, 8))}
- Optionally choose logoPath ONLY from: ${JSON.stringify(logoPaths.slice(0, 7))}
- Never output any http/https URLs.

Transcript:
${transcript.slice(0, 12000)}`;

    const planRes = await ai.interactions.create({
      model: 'gemini-helium',
      input: planPrompt,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            subtitle: { type: 'string' },
            chapters: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  subtitle: { type: 'string' },
                  accentColor: { type: 'string' },
                },
                required: ['title', 'subtitle', 'accentColor'],
              },
            },
            scenes: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  mode: { type: 'string' },
                  layout: { type: 'string' },
                  eyebrow: { type: 'string' },
                  headline: { type: 'string' },
                  subheadline: { type: 'string' },
                  narrationCue: { type: 'string' },
                  accentColor: { type: 'string' },
                  typingText: { type: 'boolean' },
                  weightSec: { type: 'number' },
                  imagePath: { type: 'string' },
                  videoPath: { type: 'string' },
                  logoPath: { type: 'string' },
                  browserUrl: { type: 'string' },
                  sfxId: { type: 'string' },
                },
                required: ['mode', 'layout', 'eyebrow', 'headline', 'narrationCue', 'accentColor', 'weightSec'],
              },
            },
          },
          required: ['title', 'subtitle', 'chapters', 'scenes'],
        },
      },
      store: false,
    });

    const parsed = JSON.parse(planRes.output_text?.trim() || '{}') as {
      title?: string;
      subtitle?: string;
      chapters?: Array<{ title: string; subtitle: string; accentColor: string }>;
      scenes?: Array<{
        mode: string;
        layout: string;
        eyebrow: string;
        headline: string;
        subheadline?: string;
        narrationCue: string;
        accentColor: string;
        typingText?: boolean;
        weightSec: number;
        imagePath?: string;
        videoPath?: string;
        logoPath?: string;
        browserUrl?: string;
        sfxId?: string;
      }>;
    };

    const rawScenes = Array.isArray(parsed.scenes) && parsed.scenes.length > 0 ? parsed.scenes : [
      {
        mode: 'editorial',
        layout: 'title-slam',
        eyebrow: 'Uploaded Voice-Over',
        headline: parsed.title || baseName,
        subheadline: parsed.subtitle || 'Generated live timeline',
        narrationCue: transcript.slice(0, 120),
        accentColor: '#38BDF8',
        typingText: true,
        weightSec: durationSec,
        imagePath: imagePaths[0],
        sfxId: 'bass-drop',
      },
    ];

    // Normalize contiguous scene timings to match exact ffprobe durationSec
    const totalWeight = rawScenes.reduce((acc, s) => acc + Math.max(1.5, Number(s.weightSec) || 3), 0);
    const rawChapters =
      Array.isArray(parsed.chapters) && parsed.chapters.length > 0
        ? parsed.chapters.slice(0, 6)
        : [{ title: parsed.title || 'Main Feature', subtitle: 'Generated chapter', accentColor: '#38BDF8' }];

    const chapterCount = Math.min(rawChapters.length, rawScenes.length);
    const chapters: DocumentaryChapter[] = Array.from({ length: chapterCount }, (_, idx) => {
      const chStart = Number(((idx / chapterCount) * durationSec).toFixed(3));
      const chEnd = idx === chapterCount - 1 ? durationSec : Number((((idx + 1) / chapterCount) * durationSec).toFixed(3));
      return {
        id: `ch-${idx + 1}`,
        number: String(idx + 1).padStart(2, '0'),
        title: rawChapters[idx]?.title || `Chapter ${idx + 1}`,
        subtitle: rawChapters[idx]?.subtitle || '',
        startSec: chStart,
        endSec: chEnd,
        accentColor: /^#[0-9a-fA-F]{6}$/.test(rawChapters[idx]?.accentColor || '')
          ? rawChapters[idx].accentColor
          : '#38BDF8',
      };
    });

    const imageSet = new Set(imagePaths);
    const videoSet = new Set(videoPaths);
    const logoSet = new Set(logoPaths);
    const sfxSet = new Set<string>(ALLOWED_SFX);

    let cursor = 0;
    const scenes: SceneSegment[] = rawScenes.map((rs, idx) => {
      const share = (Math.max(1.5, Number(rs.weightSec) || 3) / totalWeight) * durationSec;
      const startSec = Number(cursor.toFixed(3));
      const endSec = idx === rawScenes.length - 1 ? durationSec : Number((cursor + share).toFixed(3));
      cursor = endSec;

      const mode = rs.mode === 'computer-ui' ? 'computer-ui' : 'editorial';
      const layout = ALLOWED_LAYOUTS.includes(rs.layout as SceneLayout)
        ? (rs.layout as SceneLayout)
        : mode === 'computer-ui'
        ? 'browser-workflow'
        : 'editorial-photo';

      const sfxId: SfxCueId =
        rs.sfxId && sfxSet.has(rs.sfxId) ? (rs.sfxId as SfxCueId) : idx === 0 ? 'bass-drop' : 'whoosh-fast';

      const chapterIdx = Math.min(
        chapters.length - 1,
        Math.floor((startSec / Math.max(0.01, durationSec)) * chapters.length)
      );

      const safeImage = rs.imagePath && imageSet.has(rs.imagePath) ? rs.imagePath : imagePaths[idx % Math.max(1, imagePaths.length)];
      const safeVideo = rs.videoPath && videoSet.has(rs.videoPath) ? rs.videoPath : undefined;
      const safeLogo = rs.logoPath && logoSet.has(rs.logoPath) ? rs.logoPath : undefined;

      const sfxList: SceneSegment['sfx'] = [{ id: sfxId, offsetSec: 0.04, volume: 0.2 }];
      if (rs.typingText && sfxId !== 'keyboard-type' && sfxId !== 'keyboard-single') {
        sfxList.push({ id: 'keyboard-type', offsetSec: 0.14, volume: 0.15 });
      }

      return {
        id: `up-${String(idx + 1).padStart(2, '0')}`,
        chapterId: chapters[chapterIdx]?.id || 'ch-1',
        index: idx,
        startSec,
        endSec,
        mode,
        layout,
        transition: TRANSITIONS[idx % TRANSITIONS.length],
        eyebrow: rs.eyebrow || `Scene ${idx + 1}`,
        headline: rs.headline || parsed.title || 'Documentary Cut',
        subheadline: rs.subheadline,
        narrationCue: rs.narrationCue || '',
        typingText: Boolean(rs.typingText),
        image: safeImage,
        video: safeVideo,
        logo: safeLogo,
        accentColor: /^#[0-9a-fA-F]{6}$/.test(rs.accentColor || '') ? rs.accentColor : '#38BDF8',
        browserUrl: mode === 'computer-ui' ? rs.browserUrl || 'app.internal/demo' : undefined,
        browserTitle: mode === 'computer-ui' ? rs.headline : undefined,
        items:
          layout === 'browser-workflow'
            ? [
                { tag: 'STEP 01', title: rs.headline, detail: rs.subheadline || 'Verified action', accent: '#10B981' },
                { tag: 'STEP 02', title: 'Automated validation', detail: 'Zero regressions detected', accent: '#38BDF8' },
              ]
            : undefined,
        sfx: sfxList,
      };
    });

    const project: DocumentaryProject = {
      id: `upload-${Date.now()}`,
      title: parsed.title || `Uploaded: ${baseName}`,
      subtitle: parsed.subtitle || 'Generated from uploaded voice-over',
      fps: FPS,
      width: 1920,
      height: 1080,
      durationSec,
      durationInFrames,
      audioSrc,
      waveformPeaks,
      chapters,
      scenes,
    };

    return NextResponse.json({
      fileName,
      sizeBytes: audioFile.size,
      audioUrl: audioSrc,
      transcript,
      project,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Audio analysis failed' },
      { status: 500 }
    );
  }
}
