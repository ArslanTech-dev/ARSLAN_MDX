/**
 * 🎵 DOWNLOADER.JS — ARSLAN MDX · YouTube MP3 (OmegaTech + Zahid Fallback)
 * ═══════════════════════════════════════════════════════════════════
 */

import axios from 'axios';
import yts from 'yt-search';
import logger from '../utils/logger.js';

const OMEGA_API = 'https://api.omegatech.app/api/download/YouTube';
const ZAHID_API = 'https://zahidapi.onrender.com/api/ytdownloader';
const MAX_BYTES = 60 * 1024 * 1024;

// ─── Format views ───
function formatViews(n) {
  n = Number(n) || 0;
  if (n >= 1e9) return (n / 1e9).toFixed(1).replace(/\.0$/, '') + 'B';
  if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M';
  if (n >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'K';
  return String(n);
}

// ─── Uploaded ago ───
function formatUploaded(ago) {
  if (!ago) return 'N/A';
  return String(ago)
    .replace(/(\d+)\s*(?:second|sec)s?\s*ago/i, '$1s ago')
    .replace(/(\d+)\s*(?:minute|min)s?\s*ago/i, '$1m ago')
    .replace(/(\d+)\s*(?:hour|hr)s?\s*ago/i, '$1h ago')
    .replace(/(\d+)\s*days?\s*ago/i, '$1d ago')
    .replace(/(\d+)\s*weeks?\s*ago/i, '$1w ago')
    .replace(/(\d+)\s*months?\s*ago/i, '$1mo ago')
    .replace(/(\d+)\s*years?\s*ago/i, '$1y ago');
}

// ─── Fancy caption (Thumbnail ke sath jayega) ───
// Top: ARSLAN MD | Middle: details | Bottom: powered by SABA MD
function buildCaption(title, author, duration, views, uploaded) {
  return (
    `*╭─❍══ ⃟ ⃟ ⃟   𝘼𝙍𝙎𝙇𝘼𝙉 𝙈𝘿   ⃟ ⃟ ⃟══⊷❍*\n` +
    `\n` +
    `♡ ꯭꯭༑ࠫࠫ‌‌꯭‌༑‌‌🍃🎵 *${title}* ༑ࠫࠫ‌‌꯭‌༑🍃\n` +
    `*ꗝؖؖؖؖ➥👤 Channel: ᥫ᭡* ${author}\n` +
    `*ꗝؖؖؖؖ➥⏱️ Duration: ᥫ᭡* ${duration}\n` +
    `*ꗝؖؖؖؖ➥👁️ Views: ᥫ᭡* ${views}\n` +
    `*ꗝؖؖؖؖ➥📅 Uploaded: ᥫ᭡* ${uploaded}\n` +
    `\n` +
    `> ᴘᴏᴡᴇʀᴇᴅ ʙʏ 𝐒𝐀𝐁𝐀 𝐌𝐃࿐🌹`
  );
}

// ─── Extract audio from OmegaTech ───
function extractOmegaAudio(data) {
  if (!data?.audio) return null;
  const a = data.audio;
  if (Array.isArray(a)) return a[0]?.url || a[0]?.downloadUrl || null;
  return (
    a.mp3?.downloadUrl || a.mp3?.url ||
    a.m4a?.downloadUrl || a.m4a?.url ||
    a.url || null
  );
}

// ─── Extract audio from Zahid ───
function extractZahidAudio(data) {
  if (!data) return null;
  return (
    data.download_url ||
    data.stream_url ||
    data.file ||
    data.url ||
    data.downloadUrl ||
    null
  );
}

// ═══════════════════════════════════════════════════════════════════
// 🌐 AUDIO URL CASCADE
// ═══════════════════════════════════════════════════════════════════
async function fetchAudioUrl(video, query) {
  // 1️⃣ OmegaTech
  try {
    logger.info(`[PLAY] Trying OmegaTech...`);
    const res = await axios.get(OMEGA_API, {
      params: { url: video.url },
      timeout: 25000,
      headers: { 'User-Agent': 'Mozilla/5.0' }
    });
    const u = extractOmegaAudio(res.data?.data);
    if (u) { logger.info(`[PLAY] ✅ OmegaTech`); return { url: u, source: 'OmegaTech' }; }
  } catch (e) { logger.warn(`[PLAY] OmegaTech fail: ${e.message}`); }

  // 2️⃣ Zahid (query)
  try {
    logger.info(`[PLAY] Trying Zahid (q)...`);
    const res = await axios.get(ZAHID_API, {
      params: { q: query, type: 'mp3', json: 1 },
      timeout: 45000,
      headers: { 'User-Agent': 'Mozilla/5.0' }
    });
    const u = extractZahidAudio(res.data);
    if (u) { logger.info(`[PLAY] ✅ Zahid (q)`); return { url: u, source: 'Zahid' }; }
  } catch (e) { logger.warn(`[PLAY] Zahid (q) fail: ${e.message}`); }

  // 3️⃣ Zahid (url)
  try {
    logger.info(`[PLAY] Trying Zahid (url)...`);
    const res = await axios.get(ZAHID_API, {
      params: { url: video.url, type: 'mp3', json: 1 },
      timeout: 45000,
      headers: { 'User-Agent': 'Mozilla/5.0' }
    });
    const u = extractZahidAudio(res.data);
    if (u) { logger.info(`[PLAY] ✅ Zahid (url)`); return { url: u, source: 'Zahid' }; }
  } catch (e) { logger.warn(`[PLAY] Zahid (url) fail: ${e.message}`); }

  return null;
}

// ═══════════════════════════════════════════════════════════════════
// 🎵 MAIN COMMAND
// ═══════════════════════════════════════════════════════════════════
export const play = {
  name: 'play',
  aliases: ['song', 'music', 'ytmp3'],
  async run(ctx) {
    const query = ctx.args.join(' ').trim();
    if (!query) return ctx.reply(`> 🎵 *Usage:* \`.play <song name>\``);

    try { await ctx.react('⏳'); } catch {}

    try {
      // 1. Find video
      let video;
      const ytMatch = query.match(/(?:v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
      if (ytMatch) {
        video = await yts({ videoId: ytMatch[1] });
      } else {
        const search = await yts(query);
        if (!search.videos?.length) throw new Error('No results found');
        video = search.videos[0];
      }
      if (!video?.url) throw new Error('Video not found');

      // 2. Get audio URL
      const audio = await fetchAudioUrl(video, query);
      if (!audio) throw new Error('All audio APIs failed');

      // 3. Clean title
      const rawTitle = String(video.title || 'Audio').replace(/[*\r\n]+/g, ' ').trim();
      const shortTitle = rawTitle.length > 55 ? rawTitle.slice(0, 52) + '...' : rawTitle;

      // 4. Fancy caption (with ARSLAN MD header + SABA MD footer)
      const caption = buildCaption(
        shortTitle,
        video.author?.name || 'YouTube',
        video.timestamp || 'N/A',
        formatViews(video.views),
        formatUploaded(video.ago)
      );

      // 5. 🖼️ THUMBNAIL + CAPTION
      // Thumbnail pehle, caption ke sath
      if (video.thumbnail) {
        try {
          const thumbRes = await axios.get(video.thumbnail, {
            responseType: 'arraybuffer',
            timeout: 15000,
            headers: { 'User-Agent': 'Mozilla/5.0' }
          });
          const thumbBuf = Buffer.from(thumbRes.data);
          await ctx.send({
            image: thumbBuf,
            caption: caption
          });
        } catch (e) {
          logger.warn(`[PLAY] Thumbnail fail: ${e.message}`);
          await ctx.reply(caption);
        }
      } else {
        await ctx.reply(caption);
      }

      // 6. Buffer download audio
      const safeName = rawTitle.replace(/[^\w\s-]/g, '').trim().slice(0, 60) || 'audio';
      let buf = null;
      try {
        const ar = await axios.get(audio.url, {
          responseType: 'arraybuffer',
          timeout: 90000,
          maxContentLength: MAX_BYTES,
          headers: { 'User-Agent': 'Mozilla/5.0' }
        });
        buf = Buffer.from(ar.data);
      } catch (e) { logger.warn(`[PLAY] Buffer fail: ${e.message}`); }

      // 7. Send audio
      await ctx.send(
        buf
          ? { audio: buf, mimetype: 'audio/mpeg', fileName: `${safeName}.mp3` }
          : { audio: { url: audio.url }, mimetype: 'audio/mpeg', fileName: `${safeName}.mp3` }
      );

      try { await ctx.react('✅'); } catch {}

    } catch (err) {
      logger.error(`[PLAY] ${err.message}`);
      try { await ctx.react('❌'); } catch {}
      await ctx.reply(`> 🎵 *Play*\n> ❌ ${err.message}`);
    }
  }
};