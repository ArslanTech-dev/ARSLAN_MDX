/**
 * 🌸 ANIME2.JS — ARSLAN MDX · Anime Reaction GIFs
 * ═══════════════════════════════════════════════════════════════════
 * Self-contained: GIF → MP4 conversion + Multi-API fallback
 * • Kiss ke liye 6 APIs
 * • Baqi reactions ke liye 4-5 APIs
 * • Shuffled order (spread load, kabhi 100% single API pe depend nahi)
 * ═══════════════════════════════════════════════════════════════════
 */

import axios from 'axios';
import { execFile } from 'child_process';
import { promisify } from 'util';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';
import ffmpegPath from '@ffmpeg-installer/ffmpeg';
import logger from '../utils/logger.js';

const execAsync = promisify(execFile);
const FFMPEG = ffmpegPath.path;
const CAPTION = '>©*POWERED by ARSLAN MD* 🖤';

// ═══════════════════════════════════════════════════════════════════
// 🌐 API POOLS (per reaction)
// ═══════════════════════════════════════════════════════════════════
const API_POOLS = {
  // 🚀 KISS — 6 APIs (as requested)
  kiss: [
    { name: 'waifu.pics',  url: 'https://api.waifu.pics/sfw/kiss',                  pick: d => d?.url },
    { name: 'nekos.best',  url: 'https://nekos.best/api/v2/kiss',                   pick: d => d?.results?.[0]?.url },
    { name: 'otakugifs',   url: 'https://api.otakugifs.xyz/gif?reaction=kiss',      pick: d => d?.url },
    { name: 'purrbot',     url: 'https://purrbot.site/api/img/sfw/kiss/gif',        pick: d => d?.link },
    { name: 'nekos.life',  url: 'https://nekos.life/api/v2/img/kiss',               pick: d => d?.url },
    { name: 'waifu.pics2', url: 'https://api.waifu.pics/sfw/kiss',                  pick: d => d?.url },
  ],

  hug: [
    { name: 'waifu.pics',  url: 'https://api.waifu.pics/sfw/hug',                   pick: d => d?.url },
    { name: 'nekos.best',  url: 'https://nekos.best/api/v2/hug',                    pick: d => d?.results?.[0]?.url },
    { name: 'otakugifs',   url: 'https://api.otakugifs.xyz/gif?reaction=hug',       pick: d => d?.url },
    { name: 'purrbot',     url: 'https://purrbot.site/api/img/sfw/hug/gif',         pick: d => d?.link },
    { name: 'nekos.life',  url: 'https://nekos.life/api/v2/img/hug',                pick: d => d?.url },
  ],

  slap: [
    { name: 'waifu.pics',  url: 'https://api.waifu.pics/sfw/slap',                  pick: d => d?.url },
    { name: 'nekos.best',  url: 'https://nekos.best/api/v2/slap',                   pick: d => d?.results?.[0]?.url },
    { name: 'otakugifs',   url: 'https://api.otakugifs.xyz/gif?reaction=slap',      pick: d => d?.url },
    { name: 'purrbot',     url: 'https://purrbot.site/api/img/sfw/slap/gif',        pick: d => d?.link },
    { name: 'nekos.life',  url: 'https://nekos.life/api/v2/img/slap',               pick: d => d?.url },
  ],

  pat: [
    { name: 'waifu.pics',  url: 'https://api.waifu.pics/sfw/pat',                   pick: d => d?.url },
    { name: 'nekos.best',  url: 'https://nekos.best/api/v2/pat',                    pick: d => d?.results?.[0]?.url },
    { name: 'otakugifs',   url: 'https://api.otakugifs.xyz/gif?reaction=pat',       pick: d => d?.url },
    { name: 'purrbot',     url: 'https://purrbot.site/api/img/sfw/pat/gif',         pick: d => d?.link },
    { name: 'nekos.life',  url: 'https://nekos.life/api/v2/img/pat',                pick: d => d?.url },
  ],

  cuddle: [
    { name: 'waifu.pics',  url: 'https://api.waifu.pics/sfw/cuddle',                pick: d => d?.url },
    { name: 'nekos.best',  url: 'https://nekos.best/api/v2/cuddle',                 pick: d => d?.results?.[0]?.url },
    { name: 'otakugifs',   url: 'https://api.otakugifs.xyz/gif?reaction=cuddle',    pick: d => d?.url },
    { name: 'purrbot',     url: 'https://purrbot.site/api/img/sfw/cuddle/gif',      pick: d => d?.link },
    { name: 'nekos.life',  url: 'https://nekos.life/api/v2/img/cuddle',             pick: d => d?.url },
  ],

  blush: [
    { name: 'waifu.pics',  url: 'https://api.waifu.pics/sfw/blush',                 pick: d => d?.url },
    { name: 'nekos.best',  url: 'https://nekos.best/api/v2/blush',                  pick: d => d?.results?.[0]?.url },
    { name: 'otakugifs',   url: 'https://api.otakugifs.xyz/gif?reaction=blush',     pick: d => d?.url },
    { name: 'purrbot',     url: 'https://purrbot.site/api/img/sfw/blush/gif',       pick: d => d?.link },
    { name: 'nekos.life',  url: 'https://nekos.life/api/v2/img/blush',              pick: d => d?.url },
  ],

  smile: [
    { name: 'waifu.pics',  url: 'https://api.waifu.pics/sfw/smile',                 pick: d => d?.url },
    { name: 'nekos.best',  url: 'https://nekos.best/api/v2/smile',                  pick: d => d?.results?.[0]?.url },
    { name: 'otakugifs',   url: 'https://api.otakugifs.xyz/gif?reaction=smile',     pick: d => d?.url },
    { name: 'purrbot',     url: 'https://purrbot.site/api/img/sfw/smile/gif',       pick: d => d?.link },
  ],

  wave: [
    { name: 'waifu.pics',  url: 'https://api.waifu.pics/sfw/wave',                  pick: d => d?.url },
    { name: 'nekos.best',  url: 'https://nekos.best/api/v2/wave',                   pick: d => d?.results?.[0]?.url },
    { name: 'otakugifs',   url: 'https://api.otakugifs.xyz/gif?reaction=wave',      pick: d => d?.url },
    { name: 'purrbot',     url: 'https://purrbot.site/api/img/sfw/wave/gif',        pick: d => d?.link },
  ],
};

// ═══════════════════════════════════════════════════════════════════
// 🎬 GIF → MP4 CONVERSION (temp file based — reliable)
// ═══════════════════════════════════════════════════════════════════
async function convertGifToMp4(gifBuffer) {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'anime-'));
  const inputPath = path.join(tempDir, 'input.gif');
  const outputPath = path.join(tempDir, 'output.mp4');

  try {
    await fs.writeFile(inputPath, gifBuffer);
    logger.info(`[ANIME] Converting ${gifBuffer.length} bytes GIF → MP4...`);

    await execAsync(FFMPEG, [
      '-y', '-v', 'error',
      '-i', inputPath,
      '-movflags', '+faststart',
      '-pix_fmt', 'yuv420p',
      '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2',
      '-c:v', 'libx264',
      '-preset', 'veryfast',
      '-an',
      outputPath
    ], { timeout: 30000 });

    const mp4Buffer = await fs.readFile(outputPath);
    if (!mp4Buffer.length) throw new Error('Empty MP4 output');
    logger.info(`[ANIME] ✅ Converted to ${mp4Buffer.length} bytes`);
    return mp4Buffer;
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});
  }
}

// ═══════════════════════════════════════════════════════════════════
// 🔍 FORMAT DETECTION
// ═══════════════════════════════════════════════════════════════════
function isMp4(buf) {
  return buf.length > 12 && buf.slice(4, 8).toString('ascii') === 'ftyp';
}

function isGif(buf) {
  if (buf.length < 6) return false;
  const sig = buf.slice(0, 6).toString('ascii');
  return sig === 'GIF87a' || sig === 'GIF89a';
}

// ═══════════════════════════════════════════════════════════════════
// 🌐 MULTI-API FETCH (shuffled order — spread load)
// ═══════════════════════════════════════════════════════════════════
async function fetchGifUrl(type) {
  const apis = API_POOLS[type];
  if (!apis || !apis.length) throw new Error(`Unknown reaction: ${type}`);

  // Shuffle so har call pe different API try ho (rate limit spread)
  const shuffled = [...apis].sort(() => Math.random() - 0.5);

  let lastError = null;
  for (const api of shuffled) {
    try {
      logger.info(`[ANIME] Trying ${api.name} for "${type}"...`);
      const res = await axios.get(api.url, {
        timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0' }
      });
      const url = api.pick(res.data);
      if (url && typeof url === 'string' && url.startsWith('http')) {
        logger.info(`[ANIME] ✅ ${api.name} → ${url.slice(0, 60)}...`);
        return url;
      }
      logger.warn(`[ANIME] ${api.name} returned invalid data`);
    } catch (e) {
      lastError = e;
      logger.warn(`[ANIME] ${api.name} failed: ${e.message}`);
    }
  }

  throw new Error(lastError?.message || `No GIF found for "${type}"`);
}

// ═══════════════════════════════════════════════════════════════════
// 🎯 MAIN — Get Anime Video Buffer
// ═══════════════════════════════════════════════════════════════════
async function getAnimeVideoBuffer(type) {
  // 1. Fetch GIF URL from multi-API pool
  const gifUrl = await fetchGifUrl(type);

  // 2. Download GIF buffer
  logger.info(`[ANIME] Downloading GIF...`);
  const gifRes = await axios.get(gifUrl, {
    responseType: 'arraybuffer',
    timeout: 15000,
    maxContentLength: 20 * 1024 * 1024,
    headers: { 'User-Agent': 'Mozilla/5.0' }
  });

  const buffer = Buffer.from(gifRes.data);
  if (!buffer.length) throw new Error('Empty GIF buffer');
  logger.info(`[ANIME] Downloaded ${buffer.length} bytes`);

  // 3. Already MP4 → skip conversion
  if (isMp4(buffer)) {
    logger.info(`[ANIME] Already MP4 — skipping conversion`);
    return buffer;
  }

  // 4. GIF → MP4
  if (isGif(buffer)) {
    return await convertGifToMp4(buffer);
  }

  // 5. Unknown format — raw fallback
  logger.warn(`[ANIME] Unknown format — sending raw buffer`);
  return buffer;
}

// ═══════════════════════════════════════════════════════════════════
// 🏭 COMMAND FACTORY
// ═══════════════════════════════════════════════════════════════════
const createActionCommand = (name, apiType, emoji) => ({
  name,
  aliases: [],
  async run(ctx) {
    try { await ctx.react(emoji); } catch {}

    try {
      const mp4Buffer = await getAnimeVideoBuffer(apiType);

      if (!mp4Buffer || mp4Buffer.length < 100) {
        throw new Error('Empty video buffer');
      }

      await ctx.send({
        video: mp4Buffer,
        mimetype: 'video/mp4',
        gifPlayback: true,
        caption: CAPTION
      });

      try { await ctx.react('✅'); } catch {}
    } catch (err) {
      logger.error(`[${name.toUpperCase()}] ${err.message}`);
      try { await ctx.react('❌'); } catch {}
      await ctx.reply(`> ${emoji} *${name.toUpperCase()}*\n> ❌ ${err.message}`);
    }
  }
});

// ═══════════════════════════════════════════════════════════════════
// 📦 EXPORT ALL COMMANDS
// ═══════════════════════════════════════════════════════════════════
export const kiss   = createActionCommand('kiss',   'kiss',   '💋');
export const hug    = createActionCommand('hug',    'hug',    '🤗');
export const slap   = createActionCommand('slap',   'slap',   '👊');
export const pat    = createActionCommand('pat',    'pat',    '🤚');
export const cuddle = createActionCommand('cuddle', 'cuddle', '🫂');
export const blush  = createActionCommand('blush',  'blush',  '😊');
export const smile  = createActionCommand('smile',  'smile',  '😁');
export const wave   = createActionCommand('wave',   'wave',   '👋');