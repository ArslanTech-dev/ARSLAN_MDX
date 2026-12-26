/**
 * 📸 INSTAGRAM.JS — ARSLAN MDX · Instagram Downloader (OmegaTech API)
 */

import axios from 'axios';
import logger from '../utils/logger.js';

const API = 'https://api.omegatech.app/api/download/all';
const MAX_BYTES = 80 * 1024 * 1024;
const FOOTER = '> © *POWERED by ARSLAN MD*';

function extractMedias(data) {
  if (!data) return [];
  const out = [];

  if (Array.isArray(data.video)) {
    for (const v of data.video) {
      const u = v.url || v.downloadUrl;
      if (u) out.push({ url: u, type: 'video' });
    }
  }

  if (Array.isArray(data.image)) {
    for (const i of data.image) {
      const u = i.url || i.downloadUrl;
      if (u) out.push({ url: u, type: 'image' });
    }
  }

  if (!out.length && Array.isArray(data.medias)) {
    for (const m of data.medias) {
      const u = m.url || m.downloadUrl;
      if (!u) continue;
      const isVid = String(m.extension || m.type || '').includes('mp4') || m.type === 'video';
      out.push({ url: u, type: isVid ? 'video' : 'image' });
    }
  }

  if (!out.length && (data.videoUrl || data.url)) {
    out.push({ url: data.videoUrl || data.url, type: 'video' });
  }

  return out;
}

export const instagram = {
  name: 'instagram',
  aliases: ['ig', 'insta', 'reel'],
  async run(ctx) {
    const url = ctx.args[0];
    if (!url || !/instagram\.com/i.test(url)) {
      return ctx.reply(`> 📸 *Instagram*\n> ╰─➤ \`.instagram <link>\``);
    }

    try { await ctx.react('⏳'); } catch {}

    try {
      const res = await axios.get(API, {
        params: { url },
        timeout: 30000,
        headers: { 'User-Agent': 'Mozilla/5.0' }
      });

      const data = res.data?.data;
      const medias = extractMedias(data);
      if (!medias.length) throw new Error('No media found');

      const title = data?.title || 'Instagram Post';
      const author = data?.author || 'Instagram User';

      const caption =
`> 📸 *${title}*
> 👤 *${author}*
> 
${FOOTER}`;

      // Send up to 5 media items
      const toSend = medias.slice(0, 5);

      for (const item of toSend) {
        let buf = null;
        try {
          const r = await axios.get(item.url, {
            responseType: 'arraybuffer',
            timeout: 60000,
            maxContentLength: MAX_BYTES,
            headers: { 'User-Agent': 'Mozilla/5.0' }
          });
          buf = Buffer.from(r.data);
        } catch (e) { logger.warn(`[IG] Buffer fail: ${e.message}`); }

        if (item.type === 'video') {
          await ctx.send(
            buf
              ? { video: buf, mimetype: 'video/mp4', caption }
              : { video: { url: item.url }, mimetype: 'video/mp4', caption }
          );
        } else {
          await ctx.send(
            buf
              ? { image: buf, caption }
              : { image: { url: item.url }, caption }
          );
        }

        if (toSend.length > 1) await new Promise(r => setTimeout(r, 1200));
      }

      try { await ctx.react('✅'); } catch {}

    } catch (err) {
      logger.error(`[IG] ${err.message}`);
      try { await ctx.react('❌'); } catch {}
      await ctx.reply(`> 📸 *Instagram*\n> ❌ ${err.message}`);
    }
  }
};