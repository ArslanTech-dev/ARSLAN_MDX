/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  📌 PINTEREST.JS — ARSLAN MDX · Pinterest Downloader             ║
 * ╠══════════════════════════════════════════════════════════════════╣
 * ║  Commands: pinterest, pin, pindl, pint                           ║
 * ║  API: Dave Tech APIs (/downloader/pinterest)                     ║
 * ║  Features: Image/Video Support, Buffer Fix, Premium Caption      ║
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

const DAVE_PIN_API = 'https://obitotechapis.devs.surf/downloader/pinterest';

// ═══════════════════════════════════════════════════════════════════
// 🛠️ SMART EXTRACTOR (Single ya Multiple Media)
// ═══════════════════════════════════════════════════════════════════
function extractMediaList(obj, results = new Set()) {
    if (!obj) return results;

    if (typeof obj === 'string') {
        if (obj.startsWith('http') && (
            obj.includes('.mp4') || obj.includes('.jpg') || obj.includes('.jpeg') ||
            obj.includes('.png') || obj.includes('.webp') || obj.includes('pinimg') ||
            obj.includes('video')
        )) {
            results.add(obj);
        }
        return results;
    }

    if (Array.isArray(obj)) {
        for (const item of obj) extractMediaList(item, results);
        return results;
    }

    if (typeof obj === 'object') {
        const keys = ['url', 'video', 'image', 'download', 'hd', 'sd', 'link', 'src', 'videoUrl'];
        for (const k of keys) {
            if (obj[k]) extractMediaList(obj[k], results);
        }
        for (const k of Object.keys(obj)) {
            if (!keys.includes(k)) extractMediaList(obj[k], results);
        }
    }
    return results;
}

function extractDetails(obj) {
    let title = 'Pinterest Pin';
    let author = 'Pinterest User';

    try {
        const str = JSON.stringify(obj);
        const titleMatch = str.match(/"title"\s*:\s*"([^"]+)"/i) || str.match(/"description"\s*:\s*"([^"]+)"/i);
        const authorMatch = str.match(/"author"\s*:\s*"([^"]+)"/i) || str.match(/"username"\s*:\s*"([^"]+)"/i) || str.match(/"user"\s*:\s*"([^"]+)"/i);

        if (titleMatch && titleMatch[1]) title = titleMatch[1].replace(/\\n/g, ' ');
        if (authorMatch && authorMatch[1]) author = authorMatch[1];
    } catch (e) {}

    return { title, author };
}

// ═══════════════════════════════════════════════════════════════════
// 🚀 MAIN COMMAND
// ═══════════════════════════════════════════════════════════════════
export const pinterest = {
    name: 'pinterest',
    aliases: ['pin', 'pindl', 'pint'],
    async run(ctx) {
        const url = ctx.args[0];

        if (!url || !url.includes('pinterest.')) {
            return ctx.reply(
                `> 📌 *${bold('USAGE')}*\n` +
                `> ╰─➤ \`.pinterest <pinterest_link>\``
            );
        }

        let waitMsg;
        try {
            waitMsg = await ctx.reply(`> ⏳ *${bold('Downloading Pinterest Media...')}*`);
            await ctx.react('⏳');
        } catch (e) {}

        try {
            // 1. Dave Tech API Call
            const res = await axios.get(DAVE_PIN_API, {
                params: { url: url },
                timeout: 20000,
                headers: { 'User-Agent': 'Mozilla/5.0' }
            });

            const mediaSet = extractMediaList(res.data);
            const mediaUrls = Array.from(mediaSet);

            if (mediaUrls.length === 0) {
                throw new Error('No media found in API response.');
            }

            const { title, author } = extractDetails(res.data);

            if (waitMsg) await ctx.sock.sendMessage(ctx.from, { delete: waitMsg.key }).catch(() => {});

            // Sirf 5 media tak send karo taake spam na ho
            const toSend = mediaUrls.slice(0, 5);

            for (let i = 0; i < toSend.length; i++) {
                const mediaUrl = toSend[i];
                const isVideo = /\.(mp4|webm|mov)/i.test(mediaUrl) || mediaUrl.includes('video');

                const caption = 
`*╭─❍══ ⃟ ⃟ ⃟   𝙰𝚁𝚂𝙻𝙰𝙽 𝙼𝙳𝚇   ⃟ ⃟ ⃟══⊷❍*
┇◆╭┉┉┉┉┉┉┉┉┉┉━┈⊷
┇◆┋📌 *${bold('PINTEREST DOWNLOADER')}*
┇◆┋
┇◆┋🎵 *Title:* ${title.substring(0, 35)}
┇◆┋👤 *Author:* ${author}
┇◆┋📁 *Type:* ${isVideo ? 'Video 🎬' : 'Image 🖼️'}
┇◆┋📥 *Status:* Downloaded
┇◆╰┉┉┉┉┉┉┉┉┉┉┉┉┉━┈⊷
╰═══════════════════⍟

> © powered by ARSLAN MD 🖤`;

                try {
                    const mediaRes = await axios.get(mediaUrl, {
                        responseType: 'arraybuffer',
                        timeout: 40000,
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
                    logger.warn(`[PINTEREST] Buffer failed, trying URL method...`);
                    if (isVideo) {
                        await ctx.send({ video: { url: mediaUrl }, mimetype: 'video/mp4', caption });
                    } else {
                        await ctx.send({ image: { url: mediaUrl }, caption });
                    }
                }

                if (toSend.length > 1) await new Promise(r => setTimeout(r, 1500));
            }

            try { await ctx.react('✅'); } catch {}

        } catch (err) {
            logger.error(`[PINTEREST] Error: ${err.message}`);
            if (waitMsg) await ctx.sock.sendMessage(ctx.from, { delete: waitMsg.key }).catch(() => {});
            try { await ctx.react('❌'); } catch {}

            await ctx.reply(
                `> ❌ *${bold('FAILED')}*\n` +
                `> ╰─➤ ${err.message}\n` +
                `> ╰─➤ Make sure the pin link is public.`
            );
        }
    }
};