import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

// Load .env.local manually for standalone CLI execution
const envPath = path.resolve(process.cwd(), '.env.local');
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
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

const IMAGES_DIR = path.resolve(process.cwd(), 'public/assets/images');
const LOGOS_DIR = path.resolve(process.cwd(), 'public/assets/logos');
const SFX_DIR = path.resolve(process.cwd(), 'public/sfx');
const DATA_DIR = path.resolve(process.cwd(), 'data');

for (const dir of [IMAGES_DIR, LOGOS_DIR, SFX_DIR, DATA_DIR]) {
  fs.mkdirSync(dir, { recursive: true });
}

interface ImageTarget {
  id: string;
  query: string;
  wikiQuery?: string;
  fallbackQuery: string;
  category: string;
}

const IMAGE_TARGETS: ImageTarget[] = [
  { id: 'hero-future-tech', query: 'modern technology architecture server hall dark cinematic lighting', fallbackQuery: 'data center dark lights', category: 'intro' },
  { id: 'ai-supercomputer', query: 'supercomputer gpu server rack cluster blue dark', wikiQuery: 'supercomputer server rack', fallbackQuery: 'server room racks', category: 'ai' },
  { id: 'gpu-wafer', query: 'microchip silicon wafer processor close up macro dark', wikiQuery: 'silicon wafer microprocessor', fallbackQuery: 'computer processor chip', category: 'ai' },
  { id: 'datacenter-hall', query: 'hyperscale data center aisle lights perspective', fallbackQuery: 'datacenter corridor', category: 'ai' },
  { id: 'developer-screen', query: 'software engineer coding dark monitor dual screen office', fallbackQuery: 'coding computer screen', category: 'ai' },
  { id: 'cybersecurity-ops', query: 'cybersecurity digital network matrix dark studio', fallbackQuery: 'network cables server security', category: 'ai' },
  { id: 'industrial-robot', query: 'industrial robotic arm automated factory manufacturing', wikiQuery: 'industrial robot manufacturing', fallbackQuery: 'factory robot arm', category: 'robotics' },
  { id: 'warehouse-logistics', query: 'automated warehouse logistics robotics aerial dark', fallbackQuery: 'modern warehouse interior', category: 'robotics' },
  { id: 'autonomous-sensor', query: 'lidar autonomous vehicle sensor robotics lab', fallbackQuery: 'robotics engineering lab', category: 'robotics' },
  { id: 'smartphone-minimal', query: 'modern smartphone sleek aluminum dark studio macro', fallbackQuery: 'modern smartphone dark', category: 'hardware' },
  { id: 'mobile-multitask', query: 'tablet smartphone desk workspace minimal dark lighting', fallbackQuery: 'minimal desk workspace tech', category: 'hardware' },
  { id: 'circuit-board', query: 'advanced circuit board processor macro photography dark', fallbackQuery: 'motherboard macro', category: 'hardware' },
  { id: 'quantum-chandelier', query: 'quantum computer dilution refrigerator gold cryogenic', wikiQuery: 'IBM quantum computer dilution refrigerator', fallbackQuery: 'quantum computer gold', category: 'quantum' },
  { id: 'quantum-cryostat', query: 'physics laboratory cryogenic quantum computing equipment', wikiQuery: 'Quantum computer', fallbackQuery: 'science laboratory laser', category: 'quantum' },
  { id: 'global-fiber', query: 'fiber optic cables glowing data transmission dark macro', fallbackQuery: 'fiber optic light', category: 'security' },
  { id: 'earth-network', query: 'earth from space night city lights connectivity nasa', wikiQuery: 'Earth night lights space', fallbackQuery: 'earth night lights space', category: 'outro' },
  { id: 'modern-workspace', query: 'creative technology studio desk monitors warm dark lighting', fallbackQuery: 'modern studio workspace', category: 'outro' },
  { id: 'engineer-portrait', query: 'technology founders engineers collaborating modern lab', fallbackQuery: 'engineers collaborating office', category: 'outro' },
];

interface LogoTarget {
  slug: string;
  simpleIconSlug: string;
  hex: string;
  name: string;
  wikiFallback?: string;
}

const LOGO_TARGETS: LogoTarget[] = [
  { slug: 'openai', simpleIconSlug: 'openai', hex: '#FFFFFF', name: 'OpenAI' },
  { slug: 'apple', simpleIconSlug: 'apple', hex: '#FFFFFF', name: 'Apple' },
  { slug: 'microsoft', simpleIconSlug: 'microsoft', hex: '#FFFFFF', name: 'Microsoft' },
  { slug: 'google', simpleIconSlug: 'google', hex: '#4285F4', name: 'Google' },
  { slug: 'nvidia', simpleIconSlug: 'nvidia', hex: '#76B900', name: 'NVIDIA' },
  { slug: 'github', simpleIconSlug: 'github', hex: '#FFFFFF', name: 'GitHub' },
  { slug: 'ibm', simpleIconSlug: 'ibm', hex: '#0F62FE', name: 'IBM', wikiFallback: 'IBM logo' },
];

interface SfxTarget {
  id: string;
  label: string;
  query: string;
  maxSec: number;
}

const SFX_TARGETS: SfxTarget[] = [
  { id: 'whoosh-cinematic', label: 'Cinematic Whoosh', query: 'whoosh transition', maxSec: 2.5 },
  { id: 'whoosh-fast', label: 'Fast Whip Whoosh', query: 'fast swoosh', maxSec: 1.8 },
  { id: 'bass-drop', label: 'Sub Bass Impact', query: 'sub bass boom impact', maxSec: 3.0 },
  { id: 'ui-click', label: 'Crisp UI Click', query: 'button click ui', maxSec: 0.9 },
  { id: 'mouse-click', label: 'Mechanical Mouse Click', query: 'mouse click', maxSec: 0.9 },
  { id: 'camera-shutter', label: 'Transition Shutter', query: 'camera shutter', maxSec: 1.2 },
  { id: 'riser-tension', label: 'Chapter Riser', query: 'riser sweep', maxSec: 3.5 },
  { id: 'data-tick', label: 'Data Counter Tick', query: 'digital tick beep subtle', maxSec: 1.2 },
];

function getImageDimensions(filePath: string): { width: number; height: number } | null {
  try {
    const out = execFileSync(
      'ffprobe',
      ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'json', filePath],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }
    );
    const parsed = JSON.parse(out);
    const stream = parsed?.streams?.[0];
    if (stream?.width && stream?.height) {
      return { width: Number(stream.width), height: Number(stream.height) };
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

async function fetchWithTimeout(url: string, opts: RequestInit = {}, timeoutMs = 15000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...opts,
      signal: controller.signal,
      headers: {
        'User-Agent': 'KinetixDocuStudio/1.0 (https://example.local; contact@example.local)',
        ...(opts.headers || {}),
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

function isValidImageBuffer(buf: Buffer, contentType: string): boolean {
  if (buf.length < 25000) return false;
  if (contentType.includes('text/html') || contentType.includes('application/json')) return false;
  const head = buf.slice(0, 12);
  // JPEG: FF D8 FF
  if (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) return true;
  // PNG: 89 50 4E 47
  if (head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47) return true;
  // WEBP: RIFF....WEBP
  if (head.slice(0, 4).toString('ascii') === 'RIFF' && head.slice(8, 12).toString('ascii') === 'WEBP') return true;
  return false;
}

async function searchPexels(query: string): Promise<Array<{ url: string; source: string; credit: string }>> {
  const key = process.env.PEXELS_API_KEY;
  if (!key) return [];
  try {
    const res = await fetchWithTimeout(
      `https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&per_page=8&orientation=landscape`,
      { headers: { Authorization: key } }
    );
    if (!res.ok) return [];
    const data = await res.json();
    return (data.photos || []).map((p: any) => ({
      url: p.src?.large2x || p.src?.original || p.src?.large,
      source: 'Pexels',
      credit: p.photographer || 'Pexels Contributor',
    })).filter((c: any) => Boolean(c.url));
  } catch {
    return [];
  }
}

async function searchUnsplash(query: string): Promise<Array<{ url: string; source: string; credit: string }>> {
  const key = process.env.UNSPLASH_ACCESS_KEY;
  if (!key) return [];
  try {
    const res = await fetchWithTimeout(
      `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&per_page=8&orientation=landscape`,
      { headers: { Authorization: `Client-ID ${key}` } }
    );
    if (!res.ok) return [];
    const data = await res.json();
    return (data.results || []).map((p: any) => ({
      url: `${p.urls?.raw}&w=1920&q=85&fm=jpg&fit=max`,
      source: 'Unsplash',
      credit: p.user?.name || 'Unsplash Photographer',
    })).filter((c: any) => Boolean(c.url));
  } catch {
    return [];
  }
}

async function searchPixabay(query: string): Promise<Array<{ url: string; source: string; credit: string }>> {
  const key = process.env.PIXABAY_API_KEY;
  if (!key) return [];
  try {
    const res = await fetchWithTimeout(
      `https://pixabay.com/api/?key=${encodeURIComponent(key)}&q=${encodeURIComponent(query)}&image_type=photo&orientation=horizontal&min_width=1280&per_page=8`
    );
    if (!res.ok) return [];
    const data = await res.json();
    return (data.hits || []).map((h: any) => ({
      url: h.largeImageURL || h.webformatURL,
      source: 'Pixabay',
      credit: h.user || 'Pixabay Artist',
    })).filter((c: any) => Boolean(c.url));
  } catch {
    return [];
  }
}

async function searchWikimedia(query: string): Promise<Array<{ url: string; source: string; credit: string }>> {
  try {
    const res = await fetchWithTimeout(
      `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(query)}&gsrlimit=8&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=1920&format=json`
    );
    if (!res.ok) return [];
    const data = await res.json();
    const pages = Object.values(data?.query?.pages || {}) as any[];
    return pages
      .map((p) => {
        const info = p.imageinfo?.[0];
        if (!info) return null;
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(info.mime)) return null;
        if ((info.width || 0) < 1280) return null;
        return {
          url: info.thumburl && info.width > 2400 ? info.thumburl : info.url,
          source: 'Wikimedia Commons',
          credit: (info.extmetadata?.Artist?.value || p.title || 'Wikimedia Commons').replace(/<[^>]+>/g, '').slice(0, 80),
        };
      })
      .filter((x): x is { url: string; source: string; credit: string } => Boolean(x));
  } catch {
    return [];
  }
}

async function searchSerperImages(query: string): Promise<Array<{ url: string; source: string; credit: string }>> {
  const key = process.env.SERPER_API_KEY;
  if (!key) return [];
  try {
    const res = await fetchWithTimeout('https://google.serper.dev/images', {
      method: 'POST',
      headers: {
        'X-API-KEY': key,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ q: query, num: 8 }),
    });
    if (!res.ok) return [];
    const data = await res.json();
    return (data.images || [])
      .filter((img: any) => (img.imageWidth || 0) >= 1280 && img.imageUrl && !String(img.imageUrl).endsWith('.svg'))
      .map((img: any) => ({
        url: img.imageUrl,
        source: 'Serper Web',
        credit: img.source || img.domain || 'Editorial Archive',
      }));
  } catch {
    return [];
  }
}

async function downloadAndVerifyImage(target: ImageTarget) {
  const existing = ['jpg', 'png', 'webp']
    .map((ext) => path.join(IMAGES_DIR, `${target.id}.${ext}`))
    .find((p) => fs.existsSync(p));
  if (existing) {
    const dims = getImageDimensions(existing);
    if (dims && dims.width >= 1280) {
      return {
        id: target.id,
        localPath: `/assets/images/${path.basename(existing)}`,
        width: dims.width,
        height: dims.height,
        bytes: fs.statSync(existing).size,
        source: 'Cached Local',
        credit: 'Verified Local Asset',
        category: target.category,
        verified: true,
      };
    }
  }

  const candidates: Array<{ url: string; source: string; credit: string }> = [];
  if (target.wikiQuery) {
    candidates.push(...(await searchWikimedia(target.wikiQuery)));
  }
  const [serper, unsplash, pexels, pixabay] = await Promise.all([
    target.wikiQuery ? searchSerperImages(target.query) : Promise.resolve([]),
    searchUnsplash(target.query),
    searchPexels(target.query),
    searchPixabay(target.query),
  ]);
  candidates.push(...serper, ...unsplash, ...pexels, ...pixabay);
  if (candidates.length < 3) {
    candidates.push(...(await searchPexels(target.fallbackQuery)));
    candidates.push(...(await searchUnsplash(target.fallbackQuery)));
  }

  for (const cand of candidates) {
    try {
      const res = await fetchWithTimeout(cand.url, {}, 12000);
      if (!res.ok) continue;
      const ct = res.headers.get('content-type') || '';
      const arr = await res.arrayBuffer();
      const buf = Buffer.from(arr);
      if (!isValidImageBuffer(buf, ct)) continue;

      const ext = ct.includes('png') ? 'png' : ct.includes('webp') ? 'webp' : 'jpg';
      const outPath = path.join(IMAGES_DIR, `${target.id}.${ext}`);
      fs.writeFileSync(outPath, buf);

      const dims = getImageDimensions(outPath);
      if (!dims || dims.width < 1280 || dims.height < 600) {
        fs.unlinkSync(outPath);
        continue;
      }

      // Convert oversized PNG/WEBP > 4MB to optimized high-quality JPEG via ffmpeg for smooth Player & fast GitHub push
      let finalPath = outPath;
      let finalExt = ext;
      if (buf.length > 1800000 || dims.width > 2200) {
        const jpgPath = path.join(IMAGES_DIR, `${target.id}.jpg`);
        try {
          execFileSync('ffmpeg', [
            '-y', '-i', outPath,
            '-vf', "scale='min(1920,iw)':-2",
            '-q:v', '3',
            jpgPath,
          ], { stdio: 'ignore' });
          if (outPath !== jpgPath && fs.existsSync(outPath)) fs.unlinkSync(outPath);
          finalPath = jpgPath;
          finalExt = 'jpg';
        } catch {
          // keep original if transcode fails
        }
      }
      const finalDims = getImageDimensions(finalPath) || dims;
      console.log(`  [IMG OK] ${target.id}.${finalExt} (${finalDims.width}x${finalDims.height}) via ${cand.source}`);
      return {
        id: target.id,
        localPath: `/assets/images/${target.id}.${finalExt}`,
        width: finalDims.width,
        height: finalDims.height,
        bytes: fs.statSync(finalPath).size,
        source: cand.source,
        credit: cand.credit,
        category: target.category,
        verified: true,
      };
    } catch {
      continue;
    }
  }
  console.warn(`  [IMG MISS] ${target.id}`);
  return null;
}

async function downloadLogo(target: LogoTarget) {
  const outPath = path.join(LOGOS_DIR, `${target.slug}.svg`);
  const urls = [
    `https://cdn.simpleicons.org/${target.simpleIconSlug}/${target.hex.replace('#', '')}`,
    `https://cdn.jsdelivr.net/npm/simple-icons@latest/icons/${target.simpleIconSlug}.svg`,
  ];
  for (const url of urls) {
    try {
      const res = await fetchWithTimeout(url, {}, 10000);
      if (!res.ok) continue;
      const svg = await res.text();
      if (!svg.includes('<svg') || svg.length < 100) continue;
      fs.writeFileSync(outPath, svg, 'utf8');
      console.log(`  [LOGO OK] ${target.slug}.svg (${svg.length} bytes)`);
      return {
        slug: target.slug,
        name: target.name,
        localPath: `/assets/logos/${target.slug}.svg`,
        hex: target.hex,
        source: 'Simple Icons',
        verified: true,
      };
    } catch {
      continue;
    }
  }

  // Wikimedia Commons SVG fallback (e.g., IBM / OpenAI if CDN misses)
  if (target.wikiFallback) {
    try {
      const res = await fetchWithTimeout(
        `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(target.wikiFallback + ' svg')}&gsrlimit=5&prop=imageinfo&iiprop=url|mime&format=json`
      );
      if (res.ok) {
        const data = await res.json();
        const pages = Object.values(data?.query?.pages || {}) as any[];
        for (const p of pages) {
          const info = p.imageinfo?.[0];
          if (info?.mime === 'image/svg+xml' && info.url) {
            const svgRes = await fetchWithTimeout(info.url, {}, 10000);
            if (!svgRes.ok) continue;
            const svg = await svgRes.text();
            if (svg.includes('<svg')) {
              fs.writeFileSync(outPath, svg, 'utf8');
              console.log(`  [LOGO OK] ${target.slug}.svg via Wikimedia Commons`);
              return {
                slug: target.slug,
                name: target.name,
                localPath: `/assets/logos/${target.slug}.svg`,
                hex: target.hex,
                source: 'Wikimedia Commons',
                verified: true,
              };
            }
          }
        }
      }
    } catch {
      // ignore
    }
  }

  console.warn(`  [LOGO MISS] ${target.slug}`);
  return null;
}

async function searchEpidemicSoundSfx(query: string): Promise<Array<{ url: string; source: string; credit: string }>> {
  const key = process.env.EPIDEMIC_SOUND_API_KEY;
  if (!key) return [];
  const endpoints = [
    `https://api.epidemicsound.com/v1/sound-effects/search?query=${encodeURIComponent(query)}&limit=5`,
    `https://api.epidemicsound.com/v0/sound-effects/search?term=${encodeURIComponent(query)}&limit=5`,
  ];
  for (const ep of endpoints) {
    try {
      const res = await fetchWithTimeout(ep, {
        headers: {
          Authorization: `Bearer ${key}`,
          Accept: 'application/json',
        },
      }, 10000);
      if (!res.ok) {
        console.log(`    (Epidemic ${res.status} on ${ep.split('?')[0]})`);
        continue;
      }
      const data = await res.json();
      const items = data.items || data.soundEffects || data.results || data.data || [];
      const found: Array<{ url: string; source: string; credit: string }> = [];
      for (const item of items) {
        const audioUrl =
          item.audioUrl ||
          item.previewUrl ||
          item.stems?.full?.lqMp3Url ||
          item.stems?.full?.url ||
          item.downloadUrl ||
          item.url;
        if (audioUrl && String(audioUrl).startsWith('http')) {
          found.push({
            url: audioUrl,
            source: 'Epidemic Sound',
            credit: item.title || 'Epidemic Sound SFX',
          });
        }
      }
      if (found.length) return found;
    } catch {
      continue;
    }
  }
  return [];
}

async function searchWikimediaSfx(query: string): Promise<Array<{ url: string; source: string; credit: string }>> {
  try {
    const res = await fetchWithTimeout(
      `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(query + ' audio')}&gsrlimit=6&prop=imageinfo&iiprop=url|mime|size&format=json`
    );
    if (!res.ok) return [];
    const data = await res.json();
    const pages = Object.values(data?.query?.pages || {}) as any[];
    return pages
      .map((p) => {
        const info = p.imageinfo?.[0];
        if (!info?.url) return null;
        if (!['audio/mpeg', 'audio/ogg', 'audio/wav', 'audio/x-wav', 'application/ogg'].includes(info.mime)) return null;
        return {
          url: info.url,
          source: 'Wikimedia Commons Audio',
          credit: p.title || 'Wikimedia Audio',
        };
      })
      .filter((x): x is { url: string; source: string; credit: string } => Boolean(x));
  } catch {
    return [];
  }
}

async function searchMixkitOrFreesoundPreviews(id: string): Promise<Array<{ url: string; source: string; credit: string }>> {
  // Reliable public royalty-free SFX libraries searchable via Serper (e.g., mixkit / freesound / pixabay audio)
  const key = process.env.SERPER_API_KEY;
  if (!key) return [];
  const qMap: Record<string, string> = {
    'whoosh-cinematic': 'site:mixkit.co/free-sound-effects/whoosh',
    'whoosh-fast': 'site:mixkit.co/free-sound-effects/swoosh',
    'bass-drop': 'site:mixkit.co/free-sound-effects/impact',
    'ui-click': 'site:mixkit.co/free-sound-effects/click',
    'mouse-click': 'site:mixkit.co/free-sound-effects/mouse',
    'camera-shutter': 'site:mixkit.co/free-sound-effects/camera',
    'riser-tension': 'site:mixkit.co/free-sound-effects/riser',
    'data-tick': 'site:mixkit.co/free-sound-effects/beep',
  };
  const directPages: Record<string, string> = {
    'whoosh-cinematic': 'https://mixkit.co/free-sound-effects/whoosh/',
    'ui-click': 'https://mixkit.co/free-sound-effects/click/',
    'mouse-click': 'https://mixkit.co/free-sound-effects/mouse/',
  };
  const results: Array<{ url: string; source: string; credit: string }> = [];
  if (directPages[id]) {
    try {
      const pageRes = await fetchWithTimeout(directPages[id], {}, 10000);
      if (pageRes.ok) {
        const html = await pageRes.text();
        const matches = [...new Set(html.match(/https:\/\/assets\.mixkit\.co\/active_storage\/sfx\/[0-9]+\/[0-9]+-preview\.mp3/g) || [])];
        for (const m of matches.slice(0, 5)) {
          results.push({ url: m, source: 'Mixkit SFX Archive', credit: `Mixkit ${id}` });
        }
        if (results.length > 0) return results;
      }
    } catch {
      // fall through to serper
    }
  }
  if (!key) return results;
  try {
    const res = await fetchWithTimeout('https://google.serper.dev/search', {
      method: 'POST',
      headers: { 'X-API-KEY': key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ q: qMap[id] || `site:mixkit.co ${id} sound effect`, num: 6 }),
    }, 10000);
    if (!res.ok) return results;
    const data = await res.json();
    for (const r of data.organic || []) {
      const link = String(r.link || '');
      if (link.includes('mixkit.co/free-sound-effects/')) {
        try {
          const pageRes = await fetchWithTimeout(link, {}, 8000);
          if (!pageRes.ok) continue;
          const html = await pageRes.text();
          const matches = html.match(/https:\/\/assets\.mixkit\.co\/active_storage\/sfx\/[0-9]+\/[0-9]+-preview\.mp3/g);
          if (matches?.[0]) {
            results.push({
              url: matches[0],
              source: 'Mixkit SFX Archive',
              credit: r.title || 'Mixkit Studio SFX',
            });
          }
        } catch {
          continue;
        }
      }
      if (results.length >= 3) break;
    }
  } catch {
    // ignore
  }
  return results;
}

async function downloadSfx(target: SfxTarget) {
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
        source: 'Cached Local',
        credit: target.label,
        verified: true,
      };
    }
  }

  const candidates: Array<{ url: string; source: string; credit: string }> = [];
  candidates.push(...(await searchEpidemicSoundSfx(target.query)));
  if (candidates.length === 0) {
    candidates.push(...(await searchMixkitOrFreesoundPreviews(target.id)));
  }
  if (candidates.length === 0) {
    candidates.push(...(await searchWikimediaSfx(target.query)));
  }

  for (const cand of candidates) {
    try {
      const res = await fetchWithTimeout(cand.url, {}, 15000);
      if (!res.ok) continue;
      const arr = await res.arrayBuffer();
      const buf = Buffer.from(arr);
      if (buf.length < 1500) continue;

      const tmpPath = path.join(SFX_DIR, `${target.id}.tmp`);
      fs.writeFileSync(tmpPath, buf);

      const dur = getAudioDuration(tmpPath);
      if (!dur || dur < 0.08) {
        fs.unlinkSync(tmpPath);
        continue;
      }

      // Normalize & trim cleanly to maxSec with ffmpeg so SFX never bleed over narrator
      execFileSync('ffmpeg', [
        '-y', '-i', tmpPath,
        '-t', String(Math.min(dur, target.maxSec)),
        '-af', `afade=t=out:st=${Math.max(0.05, Math.min(dur, target.maxSec) - 0.12)}:d=0.12`,
        '-ar', '44100', '-ac', '2', '-b:a', '128k',
        outMp3,
      ], { stdio: 'ignore' });
      fs.unlinkSync(tmpPath);

      const finalDur = getAudioDuration(outMp3) || dur;
      console.log(`  [SFX OK] ${target.id}.mp3 (${finalDur.toFixed(2)}s) via ${cand.source}`);
      return {
        id: target.id,
        label: target.label,
        localPath: `/sfx/${target.id}.mp3`,
        durationSec: Number(finalDur.toFixed(2)),
        bytes: fs.statSync(outMp3).size,
        source: cand.source,
        credit: cand.credit.slice(0, 60),
        verified: true,
      };
    } catch {
      continue;
    }
  }
  console.warn(`  [SFX MISS] ${target.id}`);
  return null;
}

function generateWaveformPeaks(mp3Path: string, buckets = 320): number[] {
  try {
    const raw = execFileSync('ffmpeg', [
      '-i', mp3Path,
      '-ac', '1',
      '-ar', '2000',
      '-f', 's16le',
      '-',
    ], { maxBuffer: 25 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });

    const sampleCount = Math.floor(raw.length / 2);
    const step = Math.max(1, Math.floor(sampleCount / buckets));
    const peaks: number[] = [];
    for (let i = 0; i < buckets; i++) {
      const start = i * step;
      const end = Math.min(sampleCount, start + step);
      let maxAbs = 0;
      for (let s = start; s < end; s++) {
        const val = Math.abs(raw.readInt16LE(s * 2)) / 32768;
        if (val > maxAbs) maxAbs = val;
      }
      peaks.push(Number(maxAbs.toFixed(3)));
    }
    const maxPeak = Math.max(...peaks, 0.01);
    return peaks.map((p) => Number((p / maxPeak).toFixed(3)));
  } catch (err) {
    console.warn('Waveform extraction failed:', err);
    return Array.from({ length: buckets }, (_, i) => Number((0.2 + 0.6 * Math.abs(Math.sin(i * 0.2))).toFixed(3)));
  }
}

async function main() {
  const voiceoverPath = fs.existsSync(path.resolve(process.cwd(), 'public/assets/aistudio/voiceover_e3c0d16d.mp3'))
    ? path.resolve(process.cwd(), 'public/assets/aistudio/voiceover_e3c0d16d.mp3')
    : path.resolve(process.cwd(), 'public/audio/voiceover.mp3');

  console.log('1) Inspecting Voice-Over Master Clock...');
  const durationSec = getAudioDuration(voiceoverPath) || 292.35225;
  const peaks = generateWaveformPeaks(voiceoverPath, 320);
  console.log(`   Voiceover exact duration: ${durationSec.toFixed(3)}s (${Math.ceil(durationSec * 30)} frames @ 30fps)`);

  console.log('2) Downloading & Verifying Official Brand Vector Logos...');
  const logos = (await Promise.all(LOGO_TARGETS.map(downloadLogo))).filter(Boolean);

  console.log('3) Downloading & Resolution-Gating High-Res Photography (>=1280px)...');
  const images: any[] = [];
  for (let i = 0; i < IMAGE_TARGETS.length; i += 4) {
    const batch = IMAGE_TARGETS.slice(i, i + 4);
    const results = await Promise.all(batch.map(downloadAndVerifyImage));
    images.push(...results.filter(Boolean));
  }

  console.log('4) Downloading Real Studio Editing SFX (No Synthetic Beeps)...');
  const sfx: any[] = [];
  for (const t of SFX_TARGETS) {
    const res = await downloadSfx(t);
    if (res) sfx.push(res);
  }

  const manifest = {
    generatedAt: new Date().toISOString(),
    voiceover: {
      publicPath: '/assets/aistudio/voiceover_e3c0d16d.mp3',
      durationSec: Number(durationSec.toFixed(4)),
      fps: 30,
      durationInFrames: Math.ceil(durationSec * 30),
      width: 1920,
      height: 1080,
      sizeBytes: fs.statSync(voiceoverPath).size,
      waveformPeaks: peaks,
    },
    images,
    logos,
    sfx,
  };

  fs.writeFileSync(path.join(DATA_DIR, 'asset-manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
  console.log(`\nDONE! Verified: ${images.length}/${IMAGE_TARGETS.length} images, ${logos.length}/${LOGO_TARGETS.length} logos, ${sfx.length}/${SFX_TARGETS.length} SFX.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
