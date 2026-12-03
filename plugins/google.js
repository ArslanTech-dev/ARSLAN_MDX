/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  🔍 GOOGLE.JS — ARSLAN MDX · Google Search & Image Scraper       ║
 * ╠══════════════════════════════════════════════════════════════════╣
 * ║  Commands: google, gimage                                        ║
 * ╚══════════════════════════════════════════════════════════════════╝
 */

import google from 'googlethis';
import logger from '../utils/logger.js';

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

// Cooldown Map
const cooldowns = new Map();
const checkCooldown = (jid) => {
    if (cooldowns.has(jid) && Date.now() - cooldowns.get(jid) < 5000) return true;
    cooldowns.set(jid, Date.now());
    return false;
};

// ═══════════════════════════════════════════════════════════════════
// 1. GOOGLE SEARCH (.google)
// ═══════════════════════════════════════════════════════════════════
export const googleSearch = {
    name: 'google',
    aliases: ['search', 'gsearch'],
    async run(ctx) {
        const query = ctx.args.join(' ');
        if (!query) return ctx.reply(`> 🔍 *${bold('USAGE')}*\n> ╰─➤ \`.google <query>\``);

        if (checkCooldown(ctx.sender)) return;
        try { await ctx.react('🔍'); } catch {}

        try {
            const options = { page: 0, safe: false, additional_params: { hl: 'en' } };
            const response = await google.search(query, options);
            
            if (!response.results || response.results.length === 0) {
                throw new Error('No results found on Google.');
            }

            let text = `> 🔍 *${bold('GOOGLE SEARCH')}*\n> ────────────────\n`;
            
            // Top 3 results bhejo
            const topResults = response.results.slice(0, 3);
            topResults.forEach((res, i) => {
                text += `> *${i + 1}. ${res.title}*\n`;
                text += `> 🔗 \`${res.url}\`\n`;
                if (res.description) {
                    text += `> 📝 _${res.description.substring(0, 100)}..._\n`;
                }
                text += `\n`;
            });

            text += `> ────────────────\n> 💫 _POWERED BY ARSLAN MD_ 💫`;

            await ctx.reply(text);
            try { await ctx.react('✅'); } catch {}

        } catch (err) {
            logger.error(`[GOOGLE] ${err.message}`);
            try { await ctx.react('❌'); } catch {}
            await ctx.reply(`> ❌ *SEARCH FAILED*\n> ╰─➤ ${err.message}`);
        }
    }
};

// ═══════════════════════════════════════════════════════════════════
// 2. GOOGLE IMAGE (.gimage)
// ═══════════════════════════════════════════════════════════════════
export const googleImage = {
    name: 'gimage',
    aliases: ['img', 'image', 'gimg'],
    async run(ctx) {
        const query = ctx.args.join(' ');
        if (!query) return ctx.reply(`> 🖼️ *${bold('USAGE')}*\n> ╰─➤ \`.gimage <query>\``);

        if (checkCooldown(ctx.sender)) return;
        try { await ctx.react('🖼️'); } catch {}

        let waitMsg;
        try {
            waitMsg = await ctx.reply(`> 🔍 *${bold('SEARCHING IMAGE')}*\n> ╰─➤ \`${query}\``);
        } catch (e) {}

        try {
            const options = { safe: false, additional_params: { hl: 'en' } };
            const images = await google.image(query, options);
            
            if (!images || images.length === 0) {
                throw new Error('No images found on Google.');
            }

            if (waitMsg) await ctx.sock.sendMessage(ctx.from, { delete: waitMsg.key }).catch(() => {});

            // Top image ki URL
            const imageUrl = images[0].url;
            const origin = images[0].origin?.title || 'Google Images';

            const caption = `> 🖼️ *${bold('GOOGLE IMAGE')}*\n> ────────────────\n> 🔍 \`Query : ${query}\`\n> 🌐 \`Source: ${origin}\`\n> ────────────────\n> 💫 _POWERED BY ARSLAN MD_ 💫`;

            await ctx.send({
                image: { url: imageUrl },
                caption: caption
            });

            try { await ctx.react('✅'); } catch {}

        } catch (err) {
            logger.error(`[GIMAGE] ${err.message}`);
            if (waitMsg) await ctx.sock.sendMessage(ctx.from, { delete: waitMsg.key }).catch(() => {});
            try { await ctx.react('❌'); } catch {}
            await ctx.reply(`> ❌ *IMAGE SEARCH FAILED*\n> ╰─➤ ${err.message}`);
        }
    }
};