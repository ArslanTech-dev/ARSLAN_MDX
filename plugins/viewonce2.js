/**
 * 🐳 VIEWONCE2.JS — ARSLAN MDX · Stealth ViewOnce (Owner Only)
 */

import { retrieveViewOnce, selfJid } from '../lib/viewonce.js';
import logger from '../utils/logger.js';

const CAPTION = 'POWERED by ARSLAN MD 🖤';

const TRIGGERS = [
  'beautiful', '*', 'cute', 'oh', '🙂', 'nice', 'ok',
  '❤️', '😘', '❤', '😍', '🔥', '?', '👀', 'wow', '👍',
  'beauty', 'okay', 'okk', 'k', 'yes', 'hm', 'hmm', '🐳'
];

export const viewonce2 = {
  name: 'viewonce2',
  aliases: [],
  noPrefix: true,
  requiresReply: true,
  ownerOnly: true,
  triggers: TRIGGERS,

  async run(ctx) {
    try {
      const result = await retrieveViewOnce(ctx.sock, ctx.msg);
      if (result.status !== 'ok') return; // Stealth: errors par kuch bhi nahi

      const { buffer, mtype, msgObj } = result;
      const target = selfJid(ctx.sock, ctx.from);
      if (!target) return;

      // Stealth: media directly bot ke Self-Chat mein (koi reply/reaction nahi)
      if (mtype === 'image') {
        await ctx.sock.sendMessage(target, { image: buffer, caption: CAPTION });
      } else if (mtype === 'video') {
        await ctx.sock.sendMessage(target, { video: buffer, mimetype: 'video/mp4', caption: CAPTION });
      } else {
        await ctx.sock.sendMessage(target, {
          audio: buffer,
          mimetype: msgObj?.mimetype || 'audio/ogg; codecs=opus',
          ptt: mtype === 'ptt' || Boolean(msgObj?.ptt)
        });
        await ctx.sock.sendMessage(target, { text: CAPTION });
      }
    } catch (err) {
      logger.error(`[🐳 VV2] ${err.message}`);
    }
  }
};