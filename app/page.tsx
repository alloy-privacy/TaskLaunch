import fs from 'node:fs';
import path from 'node:path';
import { VideoStudioApp } from '@/components/VideoStudioApp';
import type { AssetManifest } from '@/lib/timeline-schema';

export default async function HomePage() {
  const manifestPath = path.resolve(process.cwd(), 'data/asset-manifest.json');
  const workflowPath = path.resolve(process.cwd(), '.github/workflows/render-video.yml');

  const manifest: AssetManifest | null = fs.existsSync(manifestPath)
    ? JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
    : null;

  const workflowYaml = fs.existsSync(workflowPath)
    ? fs.readFileSync(workflowPath, 'utf8')
    : '';

  const configuredProviders = {
    unsplash: Boolean(process.env.UNSPLASH_ACCESS_KEY),
    pexels: Boolean(process.env.PEXELS_API_KEY),
    pixabay: Boolean(process.env.PIXABAY_API_KEY),
    serper: Boolean(process.env.SERPER_API_KEY),
    epidemicSound: Boolean(process.env.EPIDEMIC_SOUND_API_KEY),
    gemini: Boolean(process.env.GEMINI_API_KEY),
  };

  return (
    <VideoStudioApp
      initialManifest={manifest}
      initialWorkflowYaml={workflowYaml}
      initialProviders={configuredProviders}
    />
  );
}
