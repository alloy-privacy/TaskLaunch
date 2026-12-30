import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { DOCUMENTARY_PROJECT } from '../lib/documentary-timeline';
import { validateTimelineIntegrity } from '../lib/timeline-utils';

function main() {
  console.log('=== Kinetix DocuStudio — Local Pre-Build Pipeline ===');

  const primaryVoiceover = path.resolve(process.cwd(), 'public/assets/aistudio/voiceover_e3c0d16d.mp3');
  const dropInVoiceover = path.resolve(process.cwd(), 'public/audio/voiceover.mp3');
  const activeVoiceover = fs.existsSync(dropInVoiceover) ? dropInVoiceover : primaryVoiceover;

  if (!fs.existsSync(activeVoiceover)) {
    throw new Error(`No voiceover MP3 found. Drop your file at public/audio/voiceover.mp3`);
  }

  console.log(`Active voiceover: ${path.relative(process.cwd(), activeVoiceover)}`);
  console.log('Step 1/3: Running asset ingestion & >=1280px resolution gatekeeper...');
  execFileSync('npx', ['tsx', 'scripts/ingest-assets.ts'], { stdio: 'inherit' });

  console.log('Step 2/3: Validating frame accuracy, transitions, zero hotlinks, and SFX ducking...');
  const report = validateTimelineIntegrity(DOCUMENTARY_PROJECT);
  console.log('Validation stats:', report.stats);
  if (!report.valid) {
    console.error('Timeline integrity errors:', report.errors);
    process.exit(1);
  }

  console.log('Step 3/3: Running timeline & disk-asset test suite...');
  execFileSync('npx', ['tsx', '--test', 'lib/timeline.test.ts'], { stdio: 'inherit' });

  console.log('\nPipeline ready! Preview in Studio or run `npm run render-video` / push to GitHub Actions.');
}

main();
