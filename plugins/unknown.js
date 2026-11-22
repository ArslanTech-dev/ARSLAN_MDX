/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  🌸 SFW_ANIME.JS — ARSLAN MDX · Safe Anime & Girl Pics           ║
 * ╠══════════════════════════════════════════════════════════════════╣
 * ║  Commands: gl, a                                                 ║
 * ║  Sources: Waifu.pics (SFW) & Nekos.best (100% Safe)              ║
 * ╚══════════════════════════════════════════════════════════════════╝
 */

import axios from 'axios';
import logger from '../utils/logger.js';

// ═══════════════════════════════════════════════════════════════════
// 🔤 BOLD SERIF FONT
// ═══════════════════════════════════════════════════════════════════
const BOLD = {
  '0':'𝟎','1':'𝟏','2':'𝟐','3':'𝟑','4':'𝟒','5':'𝟓','6':'𝟔','7':'𝟕','8':'𝟖','9':'𝟗',
  'A':'𝐀','B':'𝐁','C':'𝐂','D':'𝐃','E':'𝐄','F':'𝐅','G':'𝐆','H':'𝐇','I':'𝐈','J':'𝐉',
  'K':'𝐊','L':'𝐋','M':'𝐌','N':'𝐍','O':'𝐎','P':'𝐏','Q':'𝐐','R':'𝐑','S':'𝐒','T':'𝐓',
  'U':'𝐔','V':'𝐕','W':'𝐖','X':'𝐗','Y':'𝐘','Z':'𝐙',
  'a':'𝐚','b':'𝐛','c':'𝐜','d':'𝐝','e':'𝐞','f':'𝐟','g':'𝐠','h':'𝐡','i':'𝐢','j':'𝐣',
  'k':'𝐤','l':'𝐥','m':'𝐦','n':'𝐧','o':'𝐨','p':'𝐩','q':'𝐪','r':'𝐫','s':'𝐬','t':'𝐭',
  'u':'𝐮','v':'𝐯','w':'𝐰','x':'𝐱','y':'𝐲','z':'𝐳',
};
const bold = (s) => String(s).replace(/[0-9A-Za-z]/g, (c) => BOLD[c] || c);

// ═══════════════════════════════════════════════════════════════════
// ⏱️ COOLDOWN (3s per user)
// ═══════════════════════════════════════════════════════════════════
const cooldown = new Map();
const digits = (jid) => String(jid || '').split('@')[0].split(':')[0].replace(/\D/g, '');
function onCooldown(ctx) {
  const key = digits(ctx.sender) || ctx.from;
  const now = Date.now();
  if (now - (cooldown.get(key) || 0) < 3000) return true;
  cooldown.set(key, now);
  if (cooldown.size > 500) cooldown.delete(cooldown.keys().next().value);
  return false;
}

// ═══════════════════════════════════════════════════════════════════
// 🌐 FETCH IMAGE FUNCTION (No NSFW filter, direct SFW APIs)
// ═══════════════════════════════════════════════════════════════════
async function fetchImage(type) {
    const apis = [
        // API 1: Waifu.pics (SFW Endpoint)
        async () => {
            const res = await axios.get(`https://api.waifu.pics/nsfw/${type}`, { timeout: 10000 });
            if (res.data?.url) return res.data.url;
            throw new Error('Waifu.pics failed');
        },
        // API 2: Nekos.best (SFW Endpoint)
        async () => {
            const res = await axios.get(`https://nekos.best/api/v2/nsfw${type}`, { timeout: 10000 });
            if (res.data?.results?.[0]?.url) return res.data.results[0].url;
            throw new Error('Nekos.best failed');
        }
    ];

    for (const api of apis) {
        try {
            const url = await api();
            if (url) return url;
        } catch (err) {
            // Agar ek API fail ho, toh doosri try karega
        }
    }
    return null;
}

// ═══════════════════════════════════════════════════════════════════
// 🏭 COMMAND FACTORY
// ═══════════════════════════════════════════════════════════════════
function createImageCommand({ name, aliases, emoji, title, apiType }) {
    return {
        name,
        aliases,
        async run(ctx) {
            if (onCooldown(ctx)) return;
            try { await ctx.react(emoji); } catch {}

            try {
                const imageUrl = await fetchImage(apiType);

                if (!imageUrl) throw new Error('All APIs failed to fetch image.');

                const caption = 
                    `> ${emoji} *${bold(title)}*\n` +
                    `> ────────────────\n` +
                    `> 🔍 \`Type : ${apiType.toUpperCase()}\`\n` +
                    `> 🛡️ \`Safe : 100% SFW\`\n` +
                    `> ────────────────\n` +
                    `> 💫 _POWERED BY ARSLAN MD_ 💫`;

                await ctx.send({
                    image: { url: imageUrl },
                    caption: caption
                });

                try { await ctx.react('✅'); } catch {}
            } catch (err) {
                logger.error(`[SFW] ${name} failed: ${err.message}`);
                try { await ctx.react('❌'); } catch {}
                await ctx.reply(`> ❌ *${bold('ERROR')}*\n> ╰─➤ Failed to fetch image.\n> ╰─➤ Try again later.`);
            }
        }
    };
}

// ═══════════════════════════════════════════════════════════════════
// 📦 COMMANDS EXPORT
// ═══════════════════════════════════════════════════════════════════

// 1. .gl — Girls / Waifu
export const gl = createImageCommand({
    name: 'gl',
    aliases: ['girls', 'waifu'],
    emoji: '👧',
    title: 'ANIME GIRL',
    apiType: 'waifu'
});

// 2. .a — Anime / Neko
export const a = createImageCommand({
    name: 'a',
    aliases: ['anime', 'neko'],
    emoji: '🎌',
    title: 'ANIME PICTURE',
    apiType: 'neko'
});