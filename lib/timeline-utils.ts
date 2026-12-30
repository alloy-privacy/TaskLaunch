import type { DocumentaryChapter, DocumentaryProject, SceneSegment } from './timeline-schema';

export function secondsToFrames(seconds: number, fps: number): number {
  return Math.max(0, Math.round(seconds * fps));
}

export function framesToSeconds(frames: number, fps: number): number {
  return frames / fps;
}

export function formatTimecode(seconds: number, includeFrames = false, fps = 30): string {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  if (!includeFrames) {
    const tenths = Math.floor((safe - Math.floor(safe)) * 10);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
  }
  const remFrames = Math.floor((safe - Math.floor(safe)) * fps);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}:${String(remFrames).padStart(2, '0')}`;
}

export function getSceneAtTime(scenes: SceneSegment[], sec: number): SceneSegment | null {
  if (scenes.length === 0) return null;
  for (let i = 0; i < scenes.length; i++) {
    const s = scenes[i];
    if (sec >= s.startSec && sec < s.endSec) return s;
  }
  if (sec < scenes[0].startSec) return scenes[0];
  return scenes[scenes.length - 1];
}

export function getChapterAtTime(chapters: DocumentaryChapter[], sec: number): DocumentaryChapter | null {
  if (chapters.length === 0) return null;
  for (const ch of chapters) {
    if (sec >= ch.startSec && sec < ch.endSec) return ch;
  }
  if (sec < chapters[0].startSec) return chapters[0];
  return chapters[chapters.length - 1];
}

/**
 * Evaluates a cubic Bezier curve for natural human mouse cursor movement.
 */
export function cubicBezier(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const u = Math.max(0, Math.min(1, t));
  const inv = 1 - u;
  return inv * inv * inv * p0 + 3 * inv * inv * u * p1 + 3 * inv * u * u * p2 + u * u * u * p3;
}

export function validateTimelineIntegrity(project: DocumentaryProject): {
  valid: boolean;
  errors: string[];
  stats: {
    sceneCount: number;
    avgSceneSec: number;
    maxSceneSec: number;
    minSceneSec: number;
    consecutiveDuplicateTransitions: number;
    externalUrlsFound: number;
    sfxOutOfRange: number;
  };
} {
  const errors: string[] = [];
  let consecutiveDuplicateTransitions = 0;
  let externalUrlsFound = 0;
  let sfxOutOfRange = 0;

  const expectedFrames = Math.ceil(project.durationSec * project.fps);
  if (project.durationInFrames !== expectedFrames) {
    errors.push(`durationInFrames (${project.durationInFrames}) does not match audio (${expectedFrames})`);
  }

  let prevEnd = 0;
  let totalDur = 0;
  let maxSceneSec = 0;
  let minSceneSec = Infinity;

  for (let i = 0; i < project.scenes.length; i++) {
    const s = project.scenes[i];
    const dur = s.endSec - s.startSec;
    if (dur <= 0) errors.push(`Scene ${s.id} has non-positive duration ${dur}`);
    if (Math.abs(s.startSec - prevEnd) > 0.05) {
      errors.push(`Gap/overlap before scene ${s.id}: prevEnd=${prevEnd}, start=${s.startSec}`);
    }
    prevEnd = s.endSec;
    totalDur += dur;
    maxSceneSec = Math.max(maxSceneSec, dur);
    minSceneSec = Math.min(minSceneSec, dur);

    if (i > 0 && project.scenes[i - 1].transition === s.transition) {
      consecutiveDuplicateTransitions++;
      errors.push(`Repeated transition "${s.transition}" at scene ${s.id}`);
    }

    for (const maybeUrl of [s.image, s.secondaryImage, s.logo, ...(s.secondaryLogos || [])]) {
      if (maybeUrl && /^https?:\/\//i.test(maybeUrl)) {
        externalUrlsFound++;
        errors.push(`External hotlinked URL forbidden in scene ${s.id}: ${maybeUrl}`);
      }
    }

    for (const cue of s.sfx) {
      if (cue.volume < 0.1 || cue.volume > 0.35) {
        sfxOutOfRange++;
        errors.push(`SFX "${cue.id}" volume ${cue.volume} out of ducked range [0.10, 0.35] in ${s.id}`);
      }
    }
  }

  if (Math.abs(prevEnd - project.durationSec) > 0.15) {
    errors.push(`Final scene ends at ${prevEnd}s, expected ${project.durationSec}s`);
  }

  return {
    valid: errors.length === 0,
    errors,
    stats: {
      sceneCount: project.scenes.length,
      avgSceneSec: project.scenes.length ? Number((totalDur / project.scenes.length).toFixed(2)) : 0,
      maxSceneSec: Number(maxSceneSec.toFixed(2)),
      minSceneSec: project.scenes.length ? Number(minSceneSec.toFixed(2)) : 0,
      consecutiveDuplicateTransitions,
      externalUrlsFound,
      sfxOutOfRange,
    },
  };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
