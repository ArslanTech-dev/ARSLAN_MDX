/**
 * 🌸 ANIMEREACTION.JS — ARSLAN MDX · Anime GIF → MP4 Converter
 * ╠══════════════════════════════════════════════════════════════════╣
 * ║  Fix: Temp-file based FFmpeg (no stream pipe issues)             ║
 * ║  Multi-API: Waifu.pics + Nekos.best + OtakuGIFs                  ║
 * ╚══════════════════════════════════════════════════════════════════╝
 */

import axios from 'axios';
import { execFile } from 'child_process';
import { promisify } from 'util';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';
import ffmpegPath from '@ffmpeg-installer/ffmpeg';
import logger from '../utils/logger.js;

const execAsync = promisify(execFile);
const FFMPEG = ffmpegPath.path;

// ═══════════════════════════════════════════════════════════════════
// 🎬 GIF → MP4 (temp file based — 100% reliable)
// ═══════════════════════════════════════════════════════════════════
async function convertGifToMp4(gifBuffer) {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'anime-'));
  const inputPath = path.join(tempDir, 'input.gif');
  const outputPath = path.join(tempDir, 'output.mp4');

  try {
    await fs.writeFile(inputPath, gifBuffer);
    logger.info(`[ANIME] Converting ${gifBuffer.length} bytes GIF → MP4...`);

    const { stderr } = await execAsync(FFMPEG, [
      '-y',
      '-v', 'error',
      '-i', inputPath,
      '-movflags', '+faststart',
      '-pix_fmt', 'yuv420p',
      '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2',
      '-c:v', 'libx264',
      '-preset', 'veryfast',
      '-an',
      outputPath
    ], { timeout: 30000 });

    if (stderr) logger.warn(`[FFMPEG] ${stderr}`);

    const mp4Buffer = await fs.readFile(outputPath);
    if (!mp4Buffer.length) throw new Error('Empty MP4 output');

    logger.info(`[ANIME] ✅ Converted to ${mp4Buffer.length} bytes`);
    return mp4Buffer;
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});
  }
}

// ═══════════════════════════════════════════════════════════════════
// 🔍 Format Detection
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
// 🌐 Multi-API Fetch
// ═══════════════════════════════════════════════════════════════════
async function fetchGifUrl(type) {
  const apis = [
    {
      name: 'waifu.pics',
      url: `https://api.waifu.pics/sfw/${type}`,
      extract: (d) => d?.url
    },
    {
      name: 'nekos.best',
      url: `https://nekos.best/api/v2/${type}`,
      extract: (d) => d?.results?.[0]?.url
    },
    {
      name: 'otakugifs',
      url: `https://api.otakugifs.xyz/gif?reaction=${type}`,
      extract: (d) => d?.url
    }
  ];

  let lastError = null;
  for (const api of apis) {
    try {
      logger.info(`[ANIME] Trying ${api.name} for "${type}"...`);
      const res = await axios.get(api.url, {
        timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0' }
      });
      const url = api.extract(res.data);
      if (url && typeof url === 'string' && url.startsWith('http')) {
        logger.info(`[ANIME] ✅ ${api.name} → ${url.slice(0, 60)}...`);
        return url;
      }
    } catch (e) {
      lastError = e;
      logger.warn(`[ANIME] ${api.name} failed: ${e.message}`);
    }
  }
  throw new Error(lastError?.message || `No GIF found for "${type}"`);
}

// ═══════════════════════════════════════════════════════════════════
// 🎯 MAIN — Get Anime Video Buffer (returns MP4 Buffer)
// ═══════════════════════════════════════════════════════════════════
export async function getAnimeVideoBuffer(type) {
  // 1. Fetch GIF URL
  const gifUrl = await fetchGifUrl(type);

  // 2. Download GIF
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

  // 3. Skip conversion if already MP4
  if (isMp4(buffer)) {
    logger.info(`[ANIME] Already MP4 — skipping conversion`);
    return buffer;
  }

  // 4. Convert GIF → MP4
  if (isGif(buffer)) {
    return await convertGifToMp4(buffer);
  }

  // 5. Unknown format — try direct send
  logger.warn(`[ANIME] Unknown format — sending raw buffer`);
  return buffer;
}