/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  👁️ VIEWONCE.JS — ARSLAN MDX · View-Once Revealer (v3 Fix)       ║
 * ╠══════════════════════════════════════════════════════════════════╣
 * ║  Commands: vv, viewonce, reveal, forward, fw                      ║
 * ╚══════════════════════════════════════════════════════════════════╝
 */

import { downloadMediaMessage, normalizeMessageContent } from '@whiskeysockets/baileys';
import logger from '../utils/logger.js';

function getQuotedMessage(msg) {
  const m = msg?.message || {};
  const info =
    m.extendedTextMessage?.contextInfo ||
    m.imageMessage?.contextInfo ||
    m.videoMessage?.contextInfo ||
    m.audioMessage?.contextInfo ||
    m.documentMessage?.contextInfo ||
    m.stickerMessage?.contextInfo;
  return info?.quotedMessage ? { quoted: info.quotedMessage, info } : null;
}

function createRevealCommand({ name, aliases, emoji, title }) {
  return {
    name,
    aliases,
    async run(ctx) {
      try {
        const data = getQuotedMessage(ctx.msg);
        if (!data) {
          return ctx.reply(`> ❌ Reply karo kisi *View-Once* photo/video/voice pe.`);
        }

        try { await ctx.react(emoji); } catch {}

        // Media Type check karo
        const normalized = normalizeMessageContent(data.quoted) || data.quoted;
        let type = null;
        if (normalized.imageMessage) type = 'image';
        else if (normalized.videoMessage) type = 'video';
        else if (normalized.audioMessage) type = 'audio';
        else if (normalized.conversation || normalized.extendedTextMessage) type = 'text';

        if (!type) throw new Error('Ye View-Once media nahi hai.');

        // Text handle karo
        if (type === 'text') {
          const text = normalized.conversation || normalized.extendedTextMessage?.text;
          await ctx.reply(`> 🔓 *VIEW-ONCE TEXT*\n\n> ${text}`);
          try { await ctx.react('✅'); } catch {}
          return;
        }

        // 🚀 MAGIC FIX: downloadMediaMessage use karo
        const fakeMsg = {
          key: { remoteJid: ctx.from, id: data.info.stanzaId, fromMe: false, participant: data.info.participant },
          message: data.quoted
        };

        const buffer = await downloadMediaMessage(
          fakeMsg,
          'buffer',
          {},
          { logger, reuploadRequest: ctx.sock.updateMediaMessage }
        );

        const caption = `> ${emoji} *${title}*\n> ────────────────\n> 📁 \`Type : ${type.toUpperCase()}\`\n> ────────────────\n> 💫 _POWERED BY ARSLAN MD_ 💫`;

        if (type === 'image') {
          await ctx.send({ image: buffer, caption });
        } else if (type === 'video') {
          await ctx.send({ video: buffer, caption });
        } else if (type === 'audio') {
          await ctx.send({ audio: buffer, mimetype: 'audio/ogg; codecs=opus', ptt: true });
        }

        try { await ctx.react('✅'); } catch {}
      } catch (err) {
        logger.error(`[VV] Error: ${err.message}`);
        try { await ctx.react('❌'); } catch {}
        await ctx.reply(`> ❌ *Error:*\n> ╰─➤ Media expired ya download nahi ho saka.`);
      }
    },
  };
}

export const vv = createRevealCommand({ name: 'vv', aliases: ['viewonce', 'reveal'], emoji: '🔓', title: 'VIEW-ONCE REVEALED' });
export const forward = createRevealCommand({ name: 'forward', aliases: ['fw'], emoji: '🔄', title: 'FORWARDED' });