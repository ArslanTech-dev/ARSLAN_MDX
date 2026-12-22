/**
 * 🎬 TIKTOK.JS — ARSLAN MDX · TikTok Downloader (Dave Tech API)
 */

import axios from 'axios';
import logger from '../utils/logger.js';

const API = 'https://obitotechapis.devs.surf/downloader/tiktok';
const CAPTION = '> *POWERED by ARSLAN MD* 🖤';
const MAX_BYTES = 80 * 1024 * 1024;

export const tiktok = {
  name: 'tiktok',
  aliases: ['tt', 'ttdl'],
  async run(ctx) {
    const url = ctx.args[0];

    if (!url || !/tiktok\.com|tiktok\.li/i.test(url)) {
      return ctx.reply(`> 🎬 *TikTok*\n> ╰─➤ \`.tiktok <tiktok_link>\``);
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
      const videoUrl = r.play_no_watermark || r.play || r.download_url;
      if (!videoUrl) throw new Error('No video URL found');

      // Buffer download (audio intact)
      let sent = false;
      try {
        const vidRes = await axios.get(videoUrl, {
          responseType: 'arraybuffer',
          timeout: 60000,
          maxContentLength: MAX_BYTES,
          headers: { 'User-Agent': 'Mozilla/5.0' }
        });
        const buffer = Buffer.from(vidRes.data);
        if (buffer.length) {
          await ctx.send({ video: buffer, mimetype: 'video/mp4', caption: CAPTION });
          sent = true;
        }
      } catch (bufErr) {
        logger.warn(`[TIKTOK] Buffer failed: ${bufErr.message}`);
      }

      if (!sent) {
        await ctx.send({ video: { url: videoUrl }, mimetype: 'video/mp4', caption: CAPTION });
      }

      try { await ctx.react('✅'); } catch {}
    } catch (err) {
      logger.error(`[TIKTOK] ${err.message}`);
      try { await ctx.react('❌'); } catch {}
      await ctx.reply(`> 🎬 *TikTok*\n> ❌ ${err.message}`);
    }
  }
};