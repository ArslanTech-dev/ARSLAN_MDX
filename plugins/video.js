/**
 * 🎬 VIDEO.JS — ARSLAN MDX · YouTube MP4 (OmegaTech API)
 */

import axios from 'axios';
import yts from 'yt-search';
import logger from '../utils/logger.js';

const API = 'https://api.omegatech.app/api/download';
const MAX_BYTES = 100 * 1024 * 1024;
const FOOTER = '> © *POWERED by ARSLAN MD*';

function extractVideo(data, prefer = '720') {
  if (!data) return null;
  const v = data.video;
  if (!v) return data.videoUrl || data.medias?.[0]?.url || null;

  if (Array.isArray(v)) {
    const pref = v.find(x => String(x.quality || x.label || '').includes(prefer));
    const pick = pref || v[0];
    return pick?.url || pick?.downloadUrl || null;
  }
  return v.url || v.downloadUrl || null;
}

export const video = {
  name: 'video',
  aliases: ['ytv', 'ytmp4', 'mp4'],
  async run(ctx) {
    let args = [...ctx.args];
    let quality = '720';

    if (args.length && /^(360|480|720|1080|1440|2160)$/.test(args[args.length - 1])) {
      quality = args.pop();
    }

    const query = args.join(' ').trim();
    if (!query) return ctx.reply(`> 🎬 *Usage:* \`.video <name or url> [360/720/1080]\``);

    try { await ctx.react('⏳'); } catch {}

    try {
      // 1. Search or URL
      let videoUrl = query;
      let meta = null;

      if (!/youtu\.?be/.test(query)) {
        const search = await yts(query);
        if (!search.videos?.length) throw new Error('No results found');
        videoUrl = search.videos[0].url;
        meta = search.videos[0];
      }

      // 2. Fetch from OmegaTech
      const res = await axios.get(`${API}/YouTube`, {
        params: { url: videoUrl },
        timeout: 30000,
        headers: { 'User-Agent': 'Mozilla/5.0' }
      });

      const data = res.data?.data;
      const vUrl = extractVideo(data, quality);
      if (!vUrl) throw new Error('No video URL found');

      const title = data?.title || meta?.title || 'Video';
      const author = data?.author || meta?.author?.name || 'YouTube';

      // 3. Buffer download
      let buf = null;
      try {
        const vr = await axios.get(vUrl, {
          responseType: 'arraybuffer',
          timeout: 90000,
          maxContentLength: MAX_BYTES,
          headers: { 'User-Agent': 'Mozilla/5.0' }
        });
        buf = Buffer.from(vr.data);
      } catch (e) { logger.warn(`[VIDEO] Buffer fail: ${e.message}`); }

      // 4. Caption below video
      const caption =
`> 🎬 *${title}*
> 👤 *${author}*
> 📺 *Quality: ${quality}p*
> 
${FOOTER}`;

      await ctx.send(
        buf
          ? { video: buf, mimetype: 'video/mp4', caption }
          : { video: { url: vUrl }, mimetype: 'video/mp4', caption }
      );

      try { await ctx.react('✅'); } catch {}

    } catch (err) {
      logger.error(`[VIDEO] ${err.message}`);
      try { await ctx.react('❌'); } catch {}
      await ctx.reply(`> 🎬 *Video*\n> ❌ ${err.message}`);
    }
  }
};