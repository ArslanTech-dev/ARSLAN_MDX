/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  🌄 WALLPAPER.JS — ARSLAN MDX · HD SFW Wallpaper Fetcher         ║
 * ╠══════════════════════════════════════════════════════════════════╣
 * ║  Commands: wallpaper, wp, wall                                    ║
 * ║  API: Dave Tech APIs (/search/wallpaper)                         ║
 * ║  Features: Wallhaven SFW, Random Pick, Buffer Fix, Premium UI    ║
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

const DAVE_WALL_API = 'https://obitotechapis.devs.surf/search/wallpaper';

// ⏱️ Cooldown (5s per user)
const cooldowns = new Map();
const checkCooldown = (jid) => {
    if (cooldowns.has(jid) && Date.now() - cooldowns.get(jid) < 5000) return true;
    cooldowns.set(jid, Date.now());
    return false;
};

// ═══════════════════════════════════════════════════════════════════
// 🛠️ SMART EXTRACTOR (Wallhaven / API Response se URLs nikalna)
// ═══════════════════════════════════════════════════════════════════
function extractWallpaperUrls(obj, urls = new Set()) {
    if (!obj) return urls;

    if (typeof obj === 'string') {
        const isImage = obj.startsWith('http') && (
            obj.includes('.jpg') || obj.includes('.jpeg') || obj.includes('.png') ||
            obj.includes('.webp') || obj.includes('wallhaven') || obj.includes('image')
        );
        if (isImage) urls.add(obj);
        return urls;
    }

    if (Array.isArray(obj)) {
        for (const item of obj) extractWallpaperUrls(item, urls);
        return urls;
    }

    if (typeof obj === 'object') {
        // Priority keys pehle check karo
        const priorityKeys = ['path', 'url', 'image', 'imageUrl', 'full', 'original', 'src', 'link'];
        for (const k of priorityKeys) {
            if (obj[k]) extractWallpaperUrls(obj[k], urls);
        }
        // Baqi keys check karo
        for (const k of Object.keys(obj)) {
            if (!priorityKeys.includes(k)) extractWallpaperUrls(obj[k], urls);
        }
    }
    return urls;
}

// ═══════════════════════════════════════════════════════════════════
// 🚀 MAIN COMMAND
// ═══════════════════════════════════════════════════════════════════
export const wallpaper = {
    name: 'wallpaper2',
    aliases: ['wp', 'wall'],
    async run(ctx) {
        const query = ctx.args.join(' ').trim() || 'nature';

        if (checkCooldown(ctx.sender)) return;

        let waitMsg;
        try {
            waitMsg = await ctx.reply(`> 🔍 *${bold('SEARCHING WALLPAPER...')}*\n> ╰─➤ \`${query}\``);
            await ctx.react('🌄');
        } catch (e) {}

        try {
            // 1. Dave Tech Wallpaper API Call
            const res = await axios.get(DAVE_WALL_API, {
                params: {
                    q: query,
                    page: Math.floor(Math.random() * 3) + 1, // Random page 1-3 for variety
                    limit: 20
                },
                timeout: 20000,
                headers: { 'User-Agent': 'Mozilla/5.0' }
            });

            const wallSet = extractWallpaperUrls(res.data);
            const walls = Array.from(wallSet);

            if (walls.length === 0) {
                throw new Error('No wallpapers found for this query.');
            }

            // Random pick
            const randomWall = walls[Math.floor(Math.random() * walls.length)];

            if (waitMsg) await ctx.sock.sendMessage(ctx.from, { delete: waitMsg.key }).catch(() => {});

            // 🎨 2. PREMIUM BOX CAPTION
            const caption = 
`*╭─❍══ ⃟ ⃟ ⃟   𝙰𝚁𝚂𝙻𝙰𝙽 𝙈𝙳𝚇   ⃟ ⃟ ⃟══⊷❍*
┇◆╭┉┉┉┉┉┉┉┉┉┉━┈⊷
┇◆┋🌄 *${bold('HD WALLPAPER')}*
┇◆┋
┇◆┋🔍 *Query:* ${query}
┇◆┋📊 *Found:* ${walls.length} Wallpapers
┇◆┋🛡️ *Source:* Wallhaven (SFW)
┇◆┋📥 *Status:* Downloaded
┇◆╰┉┉┉┉┉┉┉┉┉┉┉┉┉━┈⊷
╰═══════════════════⍟

> © powered by ARSLAN MD 🖤`;

            // 🚀 3. BUFFER DOWNLOAD (Reliable Sending)
            try {
                const imgRes = await axios.get(randomWall, {
                    responseType: 'arraybuffer',
                    timeout: 35000,
                    headers: { 'User-Agent': 'Mozilla/5.0' }
                });
                const imgBuffer = Buffer.from(imgRes.data);

                await ctx.send({
                    image: imgBuffer,
                    caption: caption
                });
            } catch (bufferErr) {
                logger.warn(`[WALLPAPER] Buffer failed, trying URL...`);
                await ctx.send({
                    image: { url: randomWall },
                    caption: caption
                });
            }

            try { await ctx.react('✅'); } catch {}

        } catch (err) {
            logger.error(`[WALLPAPER] Error: ${err.message}`);
            if (waitMsg) await ctx.sock.sendMessage(ctx.from, { delete: waitMsg.key }).catch(() => {});
            try { await ctx.react('❌'); } catch {}

            await ctx.reply(
                `> ❌ *${bold('FAILED')}*\n` +
                `> ╰─➤ ${err.message}\n` +
                `> ╰─➤ Try a different keyword (e.g., \`.wp anime\`)`
            );
        }
    }
};