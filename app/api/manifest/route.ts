import fs from 'node:fs';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { DOCUMENTARY_PROJECT } from '@/lib/documentary-timeline';
import { validateTimelineIntegrity } from '@/lib/timeline-utils';

export async function GET() {
  try {
    const manifestPath = path.resolve(process.cwd(), 'data/asset-manifest.json');
    const workflowPath = path.resolve(process.cwd(), '.github/workflows/render-video.yml');

    const manifest = fs.existsSync(manifestPath)
      ? JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
      : null;

    const workflowYaml = fs.existsSync(workflowPath)
      ? fs.readFileSync(workflowPath, 'utf8')
      : '';

    const validation = validateTimelineIntegrity(DOCUMENTARY_PROJECT);

    return NextResponse.json({
      manifest,
      validation,
      workflowYaml,
      configuredProviders: {
        unsplash: Boolean(process.env.UNSPLASH_ACCESS_KEY),
        pexels: Boolean(process.env.PEXELS_API_KEY),
        pixabay: Boolean(process.env.PIXABAY_API_KEY),
        serper: Boolean(process.env.SERPER_API_KEY),
        epidemicSound: Boolean(process.env.EPIDEMIC_SOUND_API_KEY),
        gemini: Boolean(process.env.GEMINI_API_KEY),
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load studio manifest' },
      { status: 500 }
    );
  }
}
