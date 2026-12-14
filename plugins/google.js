/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  🖼️ GIMAGE.JS — ARSLAN MDX · Google Image Search                 ║
 * ╠══════════════════════════════════════════════════════════════════╣
 * ║  Commands: gimage, gimg, img, image                              ║
 * ║  API: Dave Tech APIs (/search/gimage)                            ║
 * ║  Features: Random Pick, Buffer Fix, Premium Caption              ║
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

const DAVE_GIMAGE_API = 'https://obitotechapis.devs.surf/search/gimage';

// ⏱️ Cooldown (5s per user)
const cooldowns = new Map();
const checkCooldown = (jid) => {
    if (cooldowns.has(jid) && Date.now() - cooldowns.get(jid) < 5000) return true;
    cooldowns.set(jid, Date.now());
    return false;
};

// ═══════════════════════════════════════════════════════════════════
// 🛠️ SMART EXTRACTOR (API Response se Image URLs nikalna)
// ═══════════════════════════════════════════════════════════════════
function extractImageUrls(obj, urls = new Set()) {
    if (!obj) return urls;

    if (typeof obj === 'string') {
        if (obj.startsWith('http') && (
            obj.includes('.jpg') || obj.includes('.jpeg') || obj.includes('.png') ||
            obj.includes('.webp') || obj.includes('.gif') || obj.includes('image') || obj.includes('gstatic')
        )) {
            urls.add(obj);
        }
        return urls;
    }

    if (Array.isArray(obj)) {
        for (const item of obj) extractImageUrls(item, urls);
        return urls;
    }

    if (typeof obj === 'object') {
        const keys = ['url', 'image', 'imageUrl', 'link', 'src', 'thumbnail', 'original', 'full'];
        for (const k of keys) {
            if (obj[k]) extractImageUrls(obj[k], urls);
        }
        for (const k of Object.keys(obj)) {
            if (!keys.includes(k)) extractImageUrls(obj[k], urls);
        }
    }
    return urls;
}

// ═══════════════════════════════════════════════════════════════════
// 🚀 MAIN COMMAND
// ═══════════════════════════════════════════════════════════════════
export const gimage = {
    name: 'gpic',
    aliases: ['google', 'go', 'image'],
    async run(ctx) {
        const query = ctx.args.join(' ').trim();

        if (!query) {
            return ctx.reply(
                `> 🖼️ *${bold('USAGE')}*\n` +
                `> ╰─➤ \`.gimage <keyword>\`\n` +
                `> ╰─➤ \`Ex: .gimage mountain sunset\``
            );
        }

        if (checkCooldown(ctx.sender)) return;

        let waitMsg;
        try {
            waitMsg = await ctx.reply(`> 🔍 *${bold('SEARCHING IMAGE...')}*\n> ╰─➤ \`${query}\``);
            await ctx.react('🖼️');
        } catch (e) {}

        try {
            // 1. Dave Tech Google Image API Call
            const res = await axios.get(DAVE_GIMAGE_API, {
                params: { q: query, limit: 10 },
                timeout: 20000,
                headers: { 'User-Agent': 'Mozilla/5.0' }
            });

            const imageSet = extractImageUrls(res.data);
            const images = Array.from(imageSet);

            if (images.length === 0) {
                throw new Error('No images found for this query.');
            }

            // Random image pick (har baar alag image)
            const randomImage = images[Math.floor(Math.random() * images.length)];

            if (waitMsg) await ctx.sock.sendMessage(ctx.from, { delete: waitMsg.key }).catch(() => {});

            // 🎨 2. PREMIUM BOX CAPTION
            const caption = 
`*╭─❍══ ⃟ ⃟ ⃟   𝙰𝚁𝚂𝙻𝙰𝙽 𝙼𝙳𝚇   ⃟ ⃟ ⃟══⊷❍*
┇◆╭┉┉┉┉┉┉┉┉┉┉━┈⊷
┇◆┋🖼️ *${bold('GOOGLE IMAGE SEARCH')}*
┇◆┋
┇◆┋🔍 *Query:* ${query}
┇◆┋📊 *Found:* ${images.length} Images
┇◆┋📥 *Status:* Downloaded
┇◆╰┉┉┉┉┉┉┉┉┉┉┉┉┉━┈⊷
╰═══════════════════⍟

> © powered by ARSLAN MD 🖤`;

            // 🚀 3. BUFFER DOWNLOAD (Reliable Image Sending)
            try {
                const imgRes = await axios.get(randomImage, {
                    responseType: 'arraybuffer',
                    timeout: 30000,
                    headers: { 'User-Agent': 'Mozilla/5.0' }
                });
                const imgBuffer = Buffer.from(imgRes.data);

                await ctx.send({
                    image: imgBuffer,
                    caption: caption
                });
            } catch (bufferErr) {
                logger.warn(`[GIMAGE] Buffer failed, trying URL...`);
                await ctx.send({
                    image: { url: randomImage },
                    caption: caption
                });
            }

            try { await ctx.react('✅'); } catch {}

        } catch (err) {
            logger.error(`[GIMAGE] Error: ${err.message}`);
            if (waitMsg) await ctx.sock.sendMessage(ctx.from, { delete: waitMsg.key }).catch(() => {});
            try { await ctx.react('❌'); } catch {}

            await ctx.reply(
                `> ❌ *${bold('FAILED')}*\n` +
                `> ╰─➤ ${err.message}\n` +
                `> ╰─➤ Try a different keyword.`
            );
        }
    }
};