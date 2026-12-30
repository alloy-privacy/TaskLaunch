import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DOCUMENTARY_PROJECT } from './documentary-timeline';
import {
  cubicBezier,
  formatTimecode,
  getChapterAtTime,
  getSceneAtTime,
  secondsToFrames,
  validateTimelineIntegrity,
} from './timeline-utils';

test('timeline matches exact voiceover audio duration and frame count', () => {
  assert.equal(DOCUMENTARY_PROJECT.fps, 30);
  assert.equal(DOCUMENTARY_PROJECT.durationInFrames, Math.ceil(DOCUMENTARY_PROJECT.durationSec * 30));
  assert.equal(DOCUMENTARY_PROJECT.durationInFrames, 8771);
});

test('timeline passes anti-monotony, zero-hotlink, and SFX ducking validation', () => {
  const result = validateTimelineIntegrity(DOCUMENTARY_PROJECT);
  assert.equal(result.stats.consecutiveDuplicateTransitions, 0);
  assert.equal(result.stats.externalUrlsFound, 0);
  assert.equal(result.stats.sfxOutOfRange, 0);
  assert.equal(result.valid, true, `Validation errors: ${result.errors.join('; ')}`);
});

test('timeline achieves fast editorial pacing and includes B-roll, charts, diagrams, code demos, and typing SFX', () => {
  assert.ok(DOCUMENTARY_PROJECT.scenes.length >= 65, `Expected >= 65 brisk cuts, got ${DOCUMENTARY_PROJECT.scenes.length}`);
  const avgSec = DOCUMENTARY_PROJECT.durationSec / DOCUMENTARY_PROJECT.scenes.length;
  assert.ok(avgSec <= 4.6, `Expected average cut <= 4.6s, got ${avgSec.toFixed(2)}s`);

  const layouts = new Set(DOCUMENTARY_PROJECT.scenes.map((s) => s.layout));
  assert.equal(layouts.has('line-chart'), true);
  assert.equal(layouts.has('architecture-diagram'), true);
  assert.equal(layouts.has('code-editor'), true);

  const hasVideo = DOCUMENTARY_PROJECT.scenes.some((s) => Boolean(s.video));
  assert.equal(hasVideo, true, 'Expected at least one HD B-roll video scene');

  const hasTypingSfx = DOCUMENTARY_PROJECT.scenes.some((s) =>
    s.sfx.some((cue) => cue.id === 'keyboard-type' || cue.id === 'keyboard-single')
  );
  assert.equal(hasTypingSfx, true, 'Expected mechanical keyboard typing SFX cues');
});

test('every referenced local asset (image, video, logo, sfx, voiceover) exists on disk', () => {
  const pubDir = path.resolve(process.cwd(), 'public');
  const voPath = path.join(pubDir, DOCUMENTARY_PROJECT.audioSrc.replace(/^\//, ''));
  assert.equal(fs.existsSync(voPath), true, `Missing voiceover: ${voPath}`);

  for (const scene of DOCUMENTARY_PROJECT.scenes) {
    if (scene.image) {
      const p = path.join(pubDir, scene.image.replace(/^\//, ''));
      assert.equal(fs.existsSync(p), true, `Missing image for ${scene.id}: ${p}`);
    }
    if (scene.video) {
      const p = path.join(pubDir, scene.video.replace(/^\//, ''));
      assert.equal(fs.existsSync(p), true, `Missing video B-roll for ${scene.id}: ${p}`);
    }
    if (scene.logo) {
      const p = path.join(pubDir, scene.logo.replace(/^\//, ''));
      assert.equal(fs.existsSync(p), true, `Missing logo for ${scene.id}: ${p}`);
    }
    for (const cue of scene.sfx) {
      const p = path.join(pubDir, 'sfx', `${cue.id}.mp3`);
      assert.equal(fs.existsSync(p), true, `Missing SFX for ${scene.id}: ${p}`);
    }
  }
});

test('pure timeline lookup, formatting, and Bezier cursor math', () => {
  assert.equal(secondsToFrames(10, 30), 300);
  assert.equal(formatTimecode(65.4), '01:05.4');
  assert.equal(formatTimecode(65.5, true, 30), '01:05:15');
  assert.equal(cubicBezier(0, 25, 75, 100, 0), 0);
  assert.equal(cubicBezier(0, 25, 75, 100, 1), 100);
  const scene = getSceneAtTime(DOCUMENTARY_PROJECT.scenes, 88);
  assert.equal(scene?.id, 'ai-15');
  assert.equal(scene?.mode, 'computer-ui');
  assert.equal(scene?.layout, 'code-editor');
  const ch = getChapterAtTime(DOCUMENTARY_PROJECT.chapters, 220);
  assert.equal(ch?.id, 'quantum');
});
