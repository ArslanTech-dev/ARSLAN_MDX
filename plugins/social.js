/**
 * 📘 FACEBOOK.JS — ARSLAN MDX · Facebook Downloader (OmegaTech API)
 */

import axios from 'axios';
import logger from '../utils/logger.js';

const API = 'https://api.omegatech.app/api/download/all';
const MAX_BYTES = 80 * 1024 * 1024;
const FOOTER = '> © *POWERED by ARSLAN MD*';

function extractVideo(data) {
  if (!data) return null;
  if (Array.isArray(data.video) && data.video.length) {
    return data.video[0].url || data.video[0].downloadUrl;
  }
  if (Array.isArray(data.medias) && data.medias.length) {
    const v = data.medias.find(m =>
      String(m.extension || m.type || '').includes('mp4') || m.type === 'video'
    );
    const pick = v || data.medias[0];
    return pick?.url || pick?.downloadUrl;
  }
  return data.videoUrl || data.url || null;
}

export const facebook = {
  name: 'facebook',
  aliases: ['fb', 'fbdl'],
  async run(ctx) {
    const url = ctx.args[0];
    if (!url || !/facebook\.com|fb\.watch/i.test(url)) {
      return ctx.reply(`> 📘 *Facebook*\n> ╰─➤ \`.facebook <link>\``);
    }

    try { await ctx.react('⏳'); } catch {}

    try {
      const res = await axios.get(API, {
        params: { url },
        timeout: 30000,
        headers: { 'User-Agent': 'Mozilla/5.0' }
      });

      const data = res.data?.data;
      const vUrl = extractVideo(data);
      if (!vUrl) throw new Error('No video URL found');

      const title = data?.title || 'Facebook Video';
      const author = data?.author || 'Facebook User';

      let buf = null;
      try {
        const vr = await axios.get(vUrl, {
          responseType: 'arraybuffer',
          timeout: 60000,
          maxContentLength: MAX_BYTES,
          headers: { 'User-Agent': 'Mozilla/5.0' }
        });
        buf = Buffer.from(vr.data);
      } catch (e) { logger.warn(`[FB] Buffer fail: ${e.message}`); }

      const caption =
`> 📘 *${title}*
> 👤 *${author}*
> 
${FOOTER}`;

      await ctx.send(
        buf
          ? { video: buf, mimetype: 'video/mp4', caption }
          : { video: { url: vUrl }, mimetype: 'video/mp4', caption }
      );

      try { await ctx.react('✅'); } catch {}

    } catch (err) {
      logger.error(`[FB] ${err.message}`);
      try { await ctx.react('❌'); } catch {}
      await ctx.reply(`> 📘 *Facebook*\n> ❌ ${err.message}`);
    }
  }
};