import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

// Load .env.local
const envPath = path.resolve(process.cwd(), '.env.local');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq > 0) {
      const k = trimmed.slice(0, eq).trim();
      const v = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
      if (!process.env[k]) process.env[k] = v;
    }
  }
}

const VIDEOS_DIR = path.resolve(process.cwd(), 'public/assets/videos');
const SFX_DIR = path.resolve(process.cwd(), 'public/sfx');
const MANIFEST_PATH = path.resolve(process.cwd(), 'data/asset-manifest.json');

fs.mkdirSync(VIDEOS_DIR, { recursive: true });
fs.mkdirSync(SFX_DIR, { recursive: true });

interface VideoTarget {
  id: string;
  query: string;
  fallbackQuery: string;
  category: string;
  trimSec: number;
}

const VIDEO_TARGETS: VideoTarget[] = [
  { id: 'broll-datacenter', query: 'server room data center lights', fallbackQuery: 'server lights dark', category: 'ai', trimSec: 6 },
  { id: 'broll-coding', query: 'software developer coding dark screen', fallbackQuery: 'programming computer screen', category: 'ai', trimSec: 6 },
  { id: 'broll-robotics', query: 'industrial robot arm factory automation', fallbackQuery: 'robot arm technology', category: 'robotics', trimSec: 6 },
  { id: 'broll-warehouse', query: 'modern warehouse logistics automation', fallbackQuery: 'warehouse aerial', category: 'robotics', trimSec: 6 },
  { id: 'broll-chip', query: 'microchip circuit board technology macro', fallbackQuery: 'circuit board technology', category: 'hardware', trimSec: 6 },
  { id: 'broll-quantum', query: 'laser optics science laboratory physics', fallbackQuery: 'science lab technology', category: 'quantum', trimSec: 6 },
  { id: 'broll-network', query: 'fiber optic cables digital lights', fallbackQuery: 'digital technology abstract', category: 'security', trimSec: 6 },
  { id: 'broll-earth', query: 'earth from space rotating night lights', fallbackQuery: 'space earth planet', category: 'outro', trimSec: 6 },
];

interface SfxTarget {
  id: string;
  label: string;
  directPages: string[];
  maxSec: number;
}

const TYPING_SFX_TARGETS: SfxTarget[] = [
  {
    id: 'keyboard-type',
    label: 'Mechanical Keyboard Typing',
    directPages: [
      'https://mixkit.co/free-sound-effects/typing/',
      'https://mixkit.co/free-sound-effects/keyboard/',
    ],
    maxSec: 2.8,
  },
  {
    id: 'keyboard-single',
    label: 'Single Keystroke Tap',
    directPages: [
      'https://mixkit.co/free-sound-effects/keyboard/',
      'https://mixkit.co/free-sound-effects/typewriter/',
    ],
    maxSec: 0.45,
  },
];

async function fetchWithTimeout(url: string, opts: RequestInit = {}, timeoutMs = 20000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...opts,
      signal: controller.signal,
      headers: {
        'User-Agent': 'KinetixDocuStudio/1.0 (https://example.local)',
        ...(opts.headers || {}),
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

function getVideoInfo(filePath: string): { width: number; height: number; durationSec: number } | null {
  try {
    const out = execFileSync(
      'ffprobe',
      [
        '-v', 'error',
        '-select_streams', 'v:0',
        '-show_entries', 'stream=width,height:format=duration',
        '-of', 'json',
        filePath,
      ],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }
    );
    const parsed = JSON.parse(out);
    const s = parsed?.streams?.[0];
    const d = parseFloat(parsed?.format?.duration || '0');
    if (s?.width && s?.height && d > 0.5) {
      return { width: Number(s.width), height: Number(s.height), durationSec: Number(d.toFixed(2)) };
    }
  } catch {
    return null;
  }
  return null;
}

function getAudioDuration(filePath: string): number | null {
  try {
    const out = execFileSync(
      'ffprobe',
      ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', filePath],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }
    );
    const d = parseFloat(out.trim());
    return Number.isFinite(d) && d > 0 ? d : null;
  } catch {
    return null;
  }
}

async function searchPexelsVideos(query: string): Promise<Array<{ url: string; source: string; credit: string }>> {
  const key = process.env.PEXELS_API_KEY;
  if (!key) return [];
  try {
    const res = await fetchWithTimeout(
      `https://api.pexels.com/videos/search?query=${encodeURIComponent(query)}&per_page=8&orientation=landscape`,
      { headers: { Authorization: key } }
    );
    if (!res.ok) return [];
    const data = await res.json();
    const out: Array<{ url: string; source: string; credit: string }> = [];
    for (const v of data.videos || []) {
      const files = (v.video_files || [])
        .filter((f: any) => f.file_type === 'video/mp4' && (f.width || 0) >= 1280 && (f.width || 0) <= 2048)
        .sort((a: any, b: any) => (a.width || 0) - (b.width || 0));
      const pick = files[0];
      if (pick?.link) {
        out.push({
          url: pick.link,
          source: 'Pexels Video',
          credit: v.user?.name || 'Pexels Creator',
        });
      }
    }
    return out;
  } catch {
    return [];
  }
}

async function searchPixabayVideos(query: string): Promise<Array<{ url: string; source: string; credit: string }>> {
  const key = process.env.PIXABAY_API_KEY;
  if (!key) return [];
  try {
    const res = await fetchWithTimeout(
      `https://pixabay.com/api/videos/?key=${encodeURIComponent(key)}&q=${encodeURIComponent(query)}&video_type=film&per_page=8`
    );
    if (!res.ok) return [];
    const data = await res.json();
    const out: Array<{ url: string; source: string; credit: string }> = [];
    for (const h of data.hits || []) {
      const pick = h.videos?.medium?.width >= 1280 ? h.videos.medium : h.videos?.large;
      if (pick?.url && (pick.width || 0) >= 1280) {
        out.push({
          url: pick.url,
          source: 'Pixabay Video',
          credit: h.user || 'Pixabay Creator',
        });
      }
    }
    return out;
  } catch {
    return [];
  }
}

async function downloadVideoTarget(target: VideoTarget) {
  const finalMp4 = path.join(VIDEOS_DIR, `${target.id}.mp4`);
  if (fs.existsSync(finalMp4) && fs.statSync(finalMp4).size > 80000) {
    const info = getVideoInfo(finalMp4);
    if (info && info.width >= 1280) {
      return {
        id: target.id,
        localPath: `/assets/videos/${target.id}.mp4`,
        width: info.width,
        height: info.height,
        durationSec: info.durationSec,
        bytes: fs.statSync(finalMp4).size,
        source: 'Pexels Video',
        category: target.category,
        verified: true,
      };
    }
  }

  const candidates = [
    ...(await searchPexelsVideos(target.query)),
    ...(await searchPixabayVideos(target.query)),
  ];
  if (candidates.length < 2) {
    candidates.push(...(await searchPexelsVideos(target.fallbackQuery)));
    candidates.push(...(await searchPixabayVideos(target.fallbackQuery)));
  }

  for (const cand of candidates) {
    const tmpPath = path.join(VIDEOS_DIR, `${target.id}.raw.mp4`);
    try {
      const res = await fetchWithTimeout(cand.url, {}, 35000);
      if (!res.ok) continue;
      const arr = await res.arrayBuffer();
      const buf = Buffer.from(arr);
      if (buf.length < 150000) continue;
      fs.writeFileSync(tmpPath, buf);

      const rawInfo = getVideoInfo(tmpPath);
      if (!rawInfo || rawInfo.width < 1280) {
        fs.unlinkSync(tmpPath);
        continue;
      }

      // Transcode to crisp, lightweight, muted 1280x720 30fps H.264 loop (faststart for instant playback!)
      execFileSync('ffmpeg', [
        '-y',
        '-i', tmpPath,
        '-t', String(target.trimSec),
        '-an',
        '-vf', 'scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,fps=30',
        '-c:v', 'libx264',
        '-preset', 'fast',
        '-crf', '26',
        '-pix_fmt', 'yuv420p',
        '-movflags', '+faststart',
        finalMp4,
      ], { stdio: 'ignore' });
      fs.unlinkSync(tmpPath);

      const finalInfo = getVideoInfo(finalMp4);
      if (!finalInfo) continue;
      const bytes = fs.statSync(finalMp4).size;
      console.log(`  [VIDEO OK] ${target.id}.mp4 (${finalInfo.width}x${finalInfo.height}, ${finalInfo.durationSec}s, ${(bytes / 1024 / 1024).toFixed(2)} MB) via ${cand.source}`);
      return {
        id: target.id,
        localPath: `/assets/videos/${target.id}.mp4`,
        width: finalInfo.width,
        height: finalInfo.height,
        durationSec: finalInfo.durationSec,
        bytes,
        source: cand.source,
        credit: cand.credit,
        category: target.category,
        verified: true,
      };
    } catch {
      if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
      continue;
    }
  }
  console.warn(`  [VIDEO MISS] ${target.id}`);
  return null;
}

async function downloadTypingSfx(target: SfxTarget, skipUrls: Set<string>) {
  const outMp3 = path.join(SFX_DIR, `${target.id}.mp3`);
  if (fs.existsSync(outMp3) && fs.statSync(outMp3).size > 2000) {
    const dur = getAudioDuration(outMp3);
    if (dur) {
      return {
        id: target.id,
        label: target.label,
        localPath: `/sfx/${target.id}.mp3`,
        durationSec: Number(dur.toFixed(2)),
        bytes: fs.statSync(outMp3).size,
        source: 'Mixkit SFX Archive',
        credit: target.label,
        verified: true,
      };
    }
  }

  for (const pageUrl of target.directPages) {
    try {
      const res = await fetchWithTimeout(pageUrl, {}, 12000);
      if (!res.ok) continue;
      const html = await res.text();
      const matches = [...new Set(html.match(/https:\/\/assets\.mixkit\.co\/active_storage\/sfx\/[0-9]+\/[0-9]+-preview\.mp3/g) || [])];
      for (const m of matches) {
        if (skipUrls.has(m)) continue;
        try {
          const audioRes = await fetchWithTimeout(m, {}, 12000);
          if (!audioRes.ok) continue;
          const buf = Buffer.from(await audioRes.arrayBuffer());
          if (buf.length < 1500) continue;
          const tmp = path.join(SFX_DIR, `${target.id}.tmp`);
          fs.writeFileSync(tmp, buf);
          const dur = getAudioDuration(tmp);
          if (!dur || dur < (target.id === 'keyboard-type' ? 0.8 : 0.1)) {
            fs.unlinkSync(tmp);
            continue;
          }
          execFileSync('ffmpeg', [
            '-y', '-i', tmp,
            '-t', String(Math.min(dur, target.maxSec)),
            '-af', `afade=t=out:st=${Math.max(0.05, Math.min(dur, target.maxSec) - 0.1)}:d=0.1`,
            '-ar', '44100', '-ac', '2', '-b:a', '128k',
            outMp3,
          ], { stdio: 'ignore' });
          fs.unlinkSync(tmp);
          skipUrls.add(m);
          const finalDur = getAudioDuration(outMp3) || dur;
          console.log(`  [SFX OK] ${target.id}.mp3 (${finalDur.toFixed(2)}s) via Mixkit SFX Archive`);
          return {
            id: target.id,
            label: target.label,
            localPath: `/sfx/${target.id}.mp3`,
            durationSec: Number(finalDur.toFixed(2)),
            bytes: fs.statSync(outMp3).size,
            source: 'Mixkit SFX Archive',
            credit: `Mixkit ${target.id}`,
            verified: true,
          };
        } catch {
          continue;
        }
      }
    } catch {
      continue;
    }
  }
  console.warn(`  [SFX MISS] ${target.id}`);
  return null;
}

async function main() {
  console.log('1) Downloading Real Pexels & Pixabay HD Video B-Roll...');
  const videos: any[] = [];
  for (const t of VIDEO_TARGETS) {
    const res = await downloadVideoTarget(t);
    if (res) videos.push(res);
  }

  console.log('2) Downloading Real Mechanical Keyboard Typing SFX...');
  const skipUrls = new Set<string>();
  const typingSfx: any[] = [];
  for (const t of TYPING_SFX_TARGETS) {
    const res = await downloadTypingSfx(t, skipUrls);
    if (res) typingSfx.push(res);
  }

  const manifest = fs.existsSync(MANIFEST_PATH)
    ? JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'))
    : { images: [], logos: [], sfx: [], videos: [] };

  manifest.videos = videos;
  const existingSfxIds = new Set((manifest.sfx || []).map((s: any) => s.id));
  for (const s of typingSfx) {
    if (!existingSfxIds.has(s.id)) manifest.sfx.push(s);
  }
  manifest.generatedAt = new Date().toISOString();

  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2), 'utf8');
  console.log(`\nDONE! Verified ${videos.length}/${VIDEO_TARGETS.length} HD B-roll videos & ${typingSfx.length}/${TYPING_SFX_TARGETS.length} keyboard typing SFX.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
