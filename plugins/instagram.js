/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  📸 INSTAGRAM.JS — ARSLAN MDX · Qadeer API Downloader (Final)    ║
 * ╠══════════════════════════════════════════════════════════════════╣
 * ║  Commands: instagram, ig, insta, reel                            ║
 * ║  API: Qadeer API (/api/v1/ig/download)                           ║
 * ║  Features: Buffer Audio Fix, Best Quality, Premium Box Caption   ║
 * ╚══════════════════════════════════════════════════════════════════╝
 */

import axios from 'axios';
import logger from '../utils/logger.js';

// 🔑 Qadeer API Base URL
const QADEER_API_BASE = 'https://qadeer-ai-api.vercel.app';
const IG_ENDPOINT = `${QADEER_API_BASE}/api/v1/ig/download`;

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

// ⏱️ Cooldown (5s per user)
const cooldowns = new Map();
const checkCooldown = (jid) => {
    if (cooldowns.has(jid) && Date.now() - cooldowns.get(jid) < 5000) return true;
    cooldowns.set(jid, Date.now());
    return false;
};

// ═══════════════════════════════════════════════════════════════════
// 🛠️ SMART PARSER (Handles `best` object & fallback keys)
// ═══════════════════════════════════════════════════════════════════
function findMediaUrl(obj, depth = 0) {
    if (!obj || depth > 6) return null;

    if (typeof obj === 'string') {
        if (obj.startsWith('http')) return obj;
        return null;
    }

    if (Array.isArray(obj)) {
        for (const item of obj) {
            const u = findMediaUrl(item, depth + 1);
            if (u) return u;
        }
        return null;
    }

    if (typeof obj === 'object') {
        const priorityKeys = [
            'download_url', 'downloadUrl', 'download',
            'video_url', 'videoUrl', 'video',
            'hd', 'sd', 'url', 'src', 'link'
        ];
        for (const k of priorityKeys) {
            if (obj[k]) {
                const u = findMediaUrl(obj[k], depth + 1);
                if (u) return u;
            }
        }
        for (const k of Object.keys(obj)) {
            if (!priorityKeys.includes(k)) {
                const u = findMediaUrl(obj[k], depth + 1);
                if (u) return u;
            }
        }
    }
    return null;
}

function parseResponse(data) {
    if (!data || data.ok !== true) {
        throw new Error('API returned not OK');
    }

    // `best` se high-quality link nikaalo (screenshot ke mutabiq)
    let mediaUrl = findMediaUrl(data.best);
    if (!mediaUrl) mediaUrl = findMediaUrl(data.media);
    if (!mediaUrl) mediaUrl = findMediaUrl(data.items);
    if (!mediaUrl) mediaUrl = findMediaUrl(data.url);

    if (!mediaUrl) {
        throw new Error('No media URL found in API response');
    }

    const type = (data.best?.type || data.type || (mediaUrl.includes('.mp4') ? 'video' : 'image')).toLowerCase();
    const title = data.best?.title || data.title || 'Instagram Reel';
    const author = data.best?.author || data.best?.username || data.author || data.username || 'Instagram User';

    return { mediaUrl, type, title, author };
}

// ═══════════════════════════════════════════════════════════════════
// 🚀 MAIN COMMAND
// ═══════════════════════════════════════════════════════════════════
export const instagram = {
    name: 'instagram',
    aliases: ['ig', 'insta', 'reel'],
    async run(ctx) {
        const url = ctx.args[0];

        if (!url || !url.includes('instagram.com')) {
            return ctx.reply(
                `> 📸 *${bold('USAGE')}*\n` +
                `> ╰─➤ \`.instagram <reel_or_post_link>\``
            );
        }

        if (checkCooldown(ctx.sender)) return;

        let waitMsg;
        try {
            waitMsg = await ctx.reply(`> ⏳ *${bold('Downloading Instagram Media...')}*`);
            await ctx.react('⏳');
        } catch (e) {}

        try {
            // 1. API Request
            const res = await axios.get(IG_ENDPOINT, {
                params: { url: url },
                timeout: 30000,
                headers: { 'User-Agent': 'Mozilla/5.0', 'Accept': 'application/json' }
            });

            const media = parseResponse(res.data);

            if (waitMsg) await ctx.sock.sendMessage(ctx.from, { delete: waitMsg.key }).catch(() => {});

            const isVideo = media.type === 'video' || media.mediaUrl.includes('.mp4');

            // 🎨 2. PREMIUM BOX CAPTION
            const caption = 
`*╭─❍══ ⃟ ⃟ ⃟   𝙰𝚁𝚂𝙻𝙰𝙽 𝙼𝙳𝚇   ⃟ ⃟ ⃟══⊷❍*
┇◆╭┉┉┉┉┉┉┉┉┉┉━┈⊷
┇◆┋📸 *${bold('INSTAGRAM DOWNLOADER')}*
┇◆┋
┇◆┋🎵 *Title:* ${media.title.substring(0, 35)}
┇◆┋👤 *Author:* ${media.author}
┇◆┋📁 *Type:* ${isVideo ? 'Video 🎬' : 'Image 🖼️'}
┇◆┋🎧 *Audio:* ✅ Included
┇◆┋📥 *Status:* Downloaded
┇◆╰┉┉┉┉┉┉┉┉┉┉┉┉┉━┈⊷
╰═══════════════════⍟

> © powered by ARSLAN MD 🖤`;

            // 🚀 3. BUFFER DOWNLOAD (Audio 100% Fix)
            try {
                const mediaRes = await axios.get(media.mediaUrl, {
                    responseType: 'arraybuffer',
                    timeout: 50000,
                    maxContentLength: 100 * 1024 * 1024,
                    headers: { 'User-Agent': 'Mozilla/5.0' }
                });
                const buffer = Buffer.from(mediaRes.data);

                if (isVideo) {
                    await ctx.send({
                        video: buffer,
                        mimetype: 'video/mp4',
                        caption: caption
                    });
                } else {
                    await ctx.send({
                        image: buffer,
                        caption: caption
                    });
                }
            } catch (bufferErr) {
                logger.warn(`[IG] Buffer failed, trying URL method...`);
                if (isVideo) {
                    await ctx.send({ video: { url: media.mediaUrl }, mimetype: 'video/mp4', caption });
                } else {
                    await ctx.send({ image: { url: media.mediaUrl }, caption });
                }
            }

            try { await ctx.react('✅'); } catch {}

        } catch (err) {
            logger.error(`[INSTAGRAM] Error: ${err.message}`);
            if (waitMsg) await ctx.sock.sendMessage(ctx.from, { delete: waitMsg.key }).catch(() => {});
            try { await ctx.react('❌'); } catch {}

            await ctx.reply(
                `> ❌ *${bold('FAILED')}*\n` +
                `╰─➤ ${err.message}\n` +
                ` ╰─➤ Make sure the link is public.`
            );
        }
    }
};