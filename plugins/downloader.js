/**
 * 🎵 DOWNLOADER.JS — ARSLAN MDX · YouTube MP3 (Cascade + Buffer)
 * ═══════════════════════════════════════════════════════════════════
 * Multi-endpoint cascade:
 *   1) Dave Tech  /downloader/ytaudio
 *   2) Dave Tech  /downloader/ytmp3
 *   3) Dave Tech  /downloader/yta
 *   4) Dave Tech  /downloader/ytmusic
 *   5) Dave Tech  /downloader/ytplay (query-based)
 *   6) apispec    /ytdl/download
 *   7) Cobalt     /api/json (audio)
 *   8) XCASPER    /api/download/{videoId}?format=mp3
 * ═══════════════════════════════════════════════════════════════════
 */

import axios from 'axios';
import yts from 'yt-search';
import logger from '../utils/logger.js';

const DAVE_BASE = 'https://obitotechapis.devs.surf/downloader';
const APISPEC_BASE = 'https://apispec.litype.workers.dev';
const XCASPER_BASE = 'https://ytv.xcasper.space/api';
const CAPTION = 'POWERED by ARSLAN MD 🖤';
const MAX_BYTES = 60 * 1024 * 1024;

// ─── Extract audio URL from any response shape ───
function extractAudioUrl(data) {
  if (!data) return null;
  const candidates = [
    data?.result?.download_url,
    data?.result?.downloadUrl,
    data?.result?.url,
    data?.result?.audio,
    data?.result?.mp3,
    data?.result?.link,
    data?.download_url,
    data?.downloadUrl,
    data?.url,
    data?.audio,
    data?.mp3,
    data?.link
  ];
  for (const c of candidates) {
    if (typeof c === 'string' && c.startsWith('http')) return c;
  }
  return null;
}

// ═══════════════════════════════════════════════════════════════════
// 🌐 MULTI-ENDPOINT AUDIO CASCADE
// ═══════════════════════════════════════════════════════════════════
async function fetchAudioUrl(video, query) {
  const endpoints = [
    // Dave Tech (likely paths)
    { name: 'dave-ytaudio', method: 'GET', url: `${DAVE_BASE}/ytaudio`, params: { url: video.url } },
    { name: 'dave-ytmp3',   method: 'GET', url: `${DAVE_BASE}/ytmp3`,   params: { url: video.url } },
    { name: 'dave-yta',     method: 'GET', url: `${DAVE_BASE}/yta`,     params: { url: video.url } },
    { name: 'dave-ytmusic', method: 'GET', url: `${DAVE_BASE}/ytmusic`, params: { url: video.url } },
    { name: 'dave-ytplay',  method: 'GET', url: `${DAVE_BASE}/ytplay`,  params: { q: query } },
    { name: 'dave-ytmp3v2', method: 'GET', url: `${DAVE_BASE}/ytmp3v2`, params: { url: video.url } },

    // apispec (user mentioned as working earlier)
    { name: 'apispec', method: 'GET', url: `${APISPEC_BASE}/ytdl/download`, params: { url: video.url } },

    // XCASPER (was working earlier)
    { name: 'xcasper', method: 'GET', url: `${XCASPER_BASE}/download/${video.videoId}`, params: { format: 'mp3', bitrate: 320 } },
  ];

  for (const ep of endpoints) {
    try {
      logger.info(`[PLAY] Trying ${ep.name}...`);
      const res = await axios.get(ep.url, {
        params: ep.params,
        timeout: 25000,
        headers: { 'User-Agent': 'Mozilla/5.0' }
      });
      const url = extractAudioUrl(res.data);
      if (url) {
        logger.info(`[PLAY] ✅ ${ep.name} → ${url.slice(0, 60)}...`);
        return { url, endpoint: ep.name };
      }
    } catch (e) {
      logger.warn(`[PLAY] ${ep.name} failed: ${e.message}`);
    }
  }

  // Cobalt fallback
  try {
    logger.info(`[PLAY] Trying cobalt...`);
    const res = await axios.post(
      'https://api.cobalt.tools/api/json',
      { url: video.url, isAudioOnly: true, aFormat: 'mp3' },
      { timeout: 25000, headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' } }
    );
    if (res.data?.url) {
      logger.info(`[PLAY] ✅ cobalt → ${res.data.url.slice(0, 60)}...`);
      return { url: res.data.url, endpoint: 'cobalt' };
    }
  } catch (e) {
    logger.warn(`[PLAY] cobalt failed: ${e.message}`);
  }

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

    if (!query) {
      return ctx.reply(`> 🎵 *Play*\n> ╰─➤ \`.play <song name>\``);
    }

    try { await ctx.react('⏳'); } catch {}

    try {
      // 1. Search YouTube
      const searchRes = await yts(query);
      if (!searchRes.videos?.length) throw new Error('No results found');
      const video = searchRes.videos[0];

      // 2. Get audio URL via cascade
      const audio = await fetchAudioUrl(video, query);
      if (!audio) throw new Error('All audio APIs failed');

      // 3. Send thumbnail with caption (as user wanted)
      const thumbCaption =
`*╭─❍══ ⃟ ⃟ ⃟   𝙰𝚁𝚂𝙻𝙰𝙽 𝙼𝙳𝚇   ⃟ ⃟ ⃟══⊷❍*
┇◆╭┉┉┉┉┉┉┉┉┉┉━┈⊷
┇◆┋🎧 *AUDIO DOWNLOADER*
┇◆┋
┇◆┋🎵 *Title:* ${video.title.substring(0, 35)}
┇◆┋⏱️ *Duration:* ${video.timestamp}
┇◆┋👀 *Views:* ${video.views?.toLocaleString() || 'N/A'}
┇◆┋📺 *Author:* ${video.author?.name || 'YouTube'}
┇◆╰┉┉┉┉┉┉┉┉┉┉┉┉┉━┈⊷
╰═══════════════════⍟

> 🖤 *POWERED BY ARSLAN MD*`;

      if (video.thumbnail) {
        await ctx.send({
          image: { url: video.thumbnail },
          caption: thumbCaption
        });
      }

      // 4. Download audio via buffer (audio intact)
      const safeName = String(video.title || 'audio').replace(/[^\w\s-]/g, '').trim().slice(0, 60) || 'audio';
      let audioBuffer = null;

      try {
        const audioRes = await axios.get(audio.url, {
          responseType: 'arraybuffer',
          timeout: 60000,
          maxContentLength: MAX_BYTES,
          headers: { 'User-Agent': 'Mozilla/5.0' }
        });
        audioBuffer = Buffer.from(audioRes.data);
        if (!audioBuffer.length) throw new Error('Empty audio buffer');
      } catch (bufErr) {
        logger.warn(`[PLAY] Buffer failed (${audio.endpoint}): ${bufErr.message}`);
      }

      // 5. Send audio
      if (audioBuffer) {
        await ctx.send({
          audio: audioBuffer,
          mimetype: 'audio/mpeg',
          fileName: `${safeName}.mp3`
        });
      } else {
        // Fallback URL streaming
        await ctx.send({
          audio: { url: audio.url },
          mimetype: 'audio/mpeg',
          fileName: `${safeName}.mp3`
        });
      }

      await ctx.reply(`> ${CAPTION}`);
      try { await ctx.react('✅'); } catch {}

    } catch (err) {
      logger.error(`[PLAY] ${err.message}`);
      try { await ctx.react('❌'); } catch {}
      await ctx.reply(`> 🎵 *Play*\n> ❌ ${err.message}`);
    }
  }
};