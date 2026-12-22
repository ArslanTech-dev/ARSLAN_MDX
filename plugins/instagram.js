/**
 * 📸 INSTAGRAM.JS — ARSLAN MDX · Instagram Downloader (Dave Tech API)
 */

import axios from 'axios';
import logger from '../utils/logger.js';

const API = 'https://obitotechapis.devs.surf/downloader/instagram';
const CAPTION = '> *POWERED by ARSLAN MD* 🖤';
const MAX_BYTES = 80 * 1024 * 1024;

// Media URLs collect karo (single ya carousel)
function collectMedia(r) {
  const list = [];
  if (Array.isArray(r.media_url)) {
    for (const u of r.media_url) if (typeof u === 'string') list.push(u);
  } else if (typeof r.media_url === 'string') {
    list.push(r.media_url);
  }
  if (!list.length && Array.isArray(r.qualities)) {
    for (const q of r.qualities) if (q?.url) list.push(q.url);
  }
  return [...new Set(list)];
}

export const instagram = {
  name: 'instagram',
  aliases: ['ig', 'insta', 'reel'],
  async run(ctx) {
    const url = ctx.args[0];

    if (!url || !/instagram\.com/i.test(url)) {
      return ctx.reply(`> 📸 *Instagram*\n> ╰─➤ \`.instagram <reel_or_post_link>\``);
    }

    try { await ctx.react('⏳'); } catch {}

    try {
      const res = await axios.get(API, {
        params: { url },
        timeout: 30000,
        headers: { 'User-Agent': 'Mozilla/5.0' }
      });

      const data = res.data;
      if (!data?.status || !data?.result) {
        throw new Error('API returned no result');
      }

      const r = data.result;
      const mediaList = collectMedia(r);
      if (!mediaList.length) throw new Error('No media URL found');

      // Max 5 items (carousel support)
      const toSend = mediaList.slice(0, 5);

      for (const mediaUrl of toSend) {
        const isVideo = /\.mp4/i.test(mediaUrl) || r.type === 'video';

        let sent = false;
        try {
          const mediaRes = await axios.get(mediaUrl, {
            responseType: 'arraybuffer',
            timeout: 60000,
            maxContentLength: MAX_BYTES,
            headers: { 'User-Agent': 'Mozilla/5.0' }
          });
          const buffer = Buffer.from(mediaRes.data);
          if (buffer.length) {
            if (isVideo) {
              await ctx.send({ video: buffer, mimetype: 'video/mp4', caption: CAPTION });
            } else {
              await ctx.send({ image: buffer, caption: CAPTION });
            }
            sent = true;
          }
        } catch (bufErr) {
          logger.warn(`[IG] Buffer failed: ${bufErr.message}`);
        }

        if (!sent) {
          if (isVideo) {
            await ctx.send({ video: { url: mediaUrl }, mimetype: 'video/mp4', caption: CAPTION });
          } else {
            await ctx.send({ image: { url: mediaUrl }, caption: CAPTION });
          }
        }

        if (toSend.length > 1) await new Promise(r => setTimeout(r, 1200));
      }

      try { await ctx.react('✅'); } catch {}
    } catch (err) {
      logger.error(`[INSTAGRAM] ${err.message}`);
      try { await ctx.react('❌'); } catch {}
      await ctx.reply(`> 📸 *Instagram*\n> ❌ ${err.message}`);
    }
  }
};