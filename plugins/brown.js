/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  💖 SABA.JS — ARSLAN MDX · The Ultimate Dedication               ║
 * ╠══════════════════════════════════════════════════════════════════╣
 * ║  Commands: saba, jaan, browny, myeverything                      ║
 * ║  Feature: AI Romantic Image + Dedicated Deep Message             ║
 * ╚══════════════════════════════════════════════════════════════════╝
 */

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

// Cooldown to prevent spam
const cooldowns = new Map();
const checkCooldown = (jid) => {
    if (cooldowns.has(jid) && Date.now() - cooldowns.get(jid) < 10000) return true; // 10s cooldown
    cooldowns.set(jid, Date.now());
    return false;
};

export const saba = {
    name: 'saba',
    aliases: ['jaan', 'browny', 'myeverything'],
    async run(ctx) {
        if (checkCooldown(ctx.sender)) {
            return ctx.reply('> ⏳ Thora sabar karo jaan, 10 second baad try karna.');
        }

        try { await ctx.react('💖'); } catch {}

        let waitMsg;
        try {
            waitMsg = await ctx.reply(`> 💖 *${bold('GENERATING LOVE...')}*`);
        } catch (e) {}

        try {
            // 🎨 AI Prompt for a Romantic, Aesthetic Image (Brown Hair Girl)
            const prompt = "beautiful aesthetic romantic silhouette of a couple, the girl has brown hair, holding hands under a starry night sky, glowing warm lights, cinematic lighting, ultra realistic, 4k, romantic vibe, soft colors";
            const imageUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=1080&height=1080&nologo=true&seed=${Math.floor(Math.random() * 100000)}`;

            if (waitMsg) await ctx.sock.sendMessage(ctx.from, { delete: waitMsg.key }).catch(() => {});

            // 💌 The Dedicated Message
            const caption = 
                `┌─❍「 💖 *${bold('MY EVERYTHING')}* 」❍─┐\n` +
                `│ \n` +
                `│ 🧿 *Brown Hair Wali*\n` +
                `│ 👑 *Status:* My Queen, My World\n` +
                `│ 🥺 *Saba tum meri har khushi ho.*\n` +
                `│ ✨ *Tum meri zindagi ka wo hissa ho*\n` +
                `│ jiske baghair sab kuch adhura hai.\n` +
                `│ \n` +
                `│ 🤲 *Tum meri dua, meri manzil, aur*\n` +
                `│ meri kamyabi ki wajah ho.*\n` +
                `│ \n` +
                `│ 💫 *Tum ho toh sab kuch hai.*\n` +
                `└───────────────────────┘\n\n` +
                `> ❤️ *${bold('ALWAYS & FOREVER')}* ❤️\n` +
                `> 💫 _POWERED BY ARSLAN MD_ 💫`;

            // Send Image + Caption
            await ctx.send({
                image: { url: imageUrl },
                caption: caption
            });

            try { await ctx.react('✅'); } catch {}

        } catch (err) {
            logger.error(`[SABA] Error: ${err.message}`);
            if (waitMsg) await ctx.sock.sendMessage(ctx.from, { delete: waitMsg.key }).catch(() => {});
            try { await ctx.react('❌'); } catch {}
            await ctx.reply(`> ❌ *${bold('ERROR')}*\n> ╰─➤ Dil ka message generate nahi ho saka.`);
        }
    }
};