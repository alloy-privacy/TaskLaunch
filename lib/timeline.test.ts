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

test('every referenced local asset (image, logo, sfx, voiceover) exists on disk', () => {
  const pubDir = path.resolve(process.cwd(), 'public');
  const voPath = path.join(pubDir, DOCUMENTARY_PROJECT.audioSrc.replace(/^\//, ''));
  assert.equal(fs.existsSync(voPath), true, `Missing voiceover: ${voPath}`);

  for (const scene of DOCUMENTARY_PROJECT.scenes) {
    if (scene.image) {
      const p = path.join(pubDir, scene.image.replace(/^\//, ''));
      assert.equal(fs.existsSync(p), true, `Missing image for ${scene.id}: ${p}`);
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
  const scene = getSceneAtTime(DOCUMENTARY_PROJECT.scenes, 78);
  assert.equal(scene?.id, 'ai-09');
  assert.equal(scene?.mode, 'computer-ui');
  const ch = getChapterAtTime(DOCUMENTARY_PROJECT.chapters, 220);
  assert.equal(ch?.id, 'quantum');
});
