/**
 * 🐳 VIEWONCE.JS — ARSLAN MDX · View-Once Revealer (Owner Only)
 */

import { retrieveViewOnce } from '../lib/viewonce.js';
import logger from '../utils/logger.js';

const CAPTION = 'POWERED by ARSLAN MD 🖤';

export const vv = {
  name: 'vv',
  aliases: ['viewonce', 'reveal', 'retrive', 'pvv'],
  ownerOnly: true,

  async run(ctx) {
    try {
      await ctx.react('🐳');

      const result = await retrieveViewOnce(ctx.sock, ctx.msg);

      // ─── Simple errors ───
      if (result.status === 'no-quote') {
        return ctx.reply(`> 🐳 *ViewOnce*\n> ❌ Kisi *View-Once* photo/video/voice pe reply karein.`);
      }

      if (result.status === 'not-viewonce') {
        return ctx.reply(`> 🐳 *ViewOnce*\n> ❌ Ye *View-Once* media nahi hai.`);
      }

      if (result.status === 'unavailable') {
        return ctx.reply(
          `> 🐳 *ViewOnce Unavailable*\n` +
          `> ❌ WhatsApp ne media deliver nahi ki.\n` +
          `> 💡 Bot ko dobara pair karein.`
        );
      }

      if (result.status !== 'ok') {
        return ctx.reply(
          `> 🐳 *ViewOnce*\n` +
          `> ❌ ${result.status === 'no-key' ? 'Media payload missing' : 'Media expire ho chuki hai'}.\n` +
          `> 💡 Naya ViewOnce bhej kar try karein.`
        );
      }

      const { buffer, mtype, msgObj } = result;

      // ─── Media delivery with simple caption ───
      if (mtype === 'image') {
        await ctx.send({ image: buffer, caption: CAPTION });
      } else if (mtype === 'video') {
        await ctx.send({ video: buffer, mimetype: 'video/mp4', caption: CAPTION });
      } else {
        // voice note / audio
        await ctx.send({
          audio: buffer,
          mimetype: msgObj?.mimetype || 'audio/ogg; codecs=opus',
          ptt: mtype === 'ptt' || Boolean(msgObj?.ptt)
        });
        await ctx.reply(`> ${CAPTION}`);
      }

      try { await ctx.react('✅'); } catch {}

    } catch (err) {
      logger.error(`[🐳 VV] ${err.message}`);
      try { await ctx.react('❌'); } catch {}
      await ctx.reply(`> 🐳 *ViewOnce*\n> ❌ Download nahi ho saka.`);
    }
  }
};