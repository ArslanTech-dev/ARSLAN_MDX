/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  📱 SOCIAL.JS — ARSLAN MDX · Instagram & Facebook Downloader     ║
 * ╠══════════════════════════════════════════════════════════════════╣
 * ║  Commands: instagram (ig), facebook (fb)                         ║
 * ║  API: Dave Tech APIs (No Watermark)                              ║
 * ║  Features: Audio Fixed (Buffer), Ultra Premium Box Caption       ║
 * ╚══════════════════════════════════════════════════════════════════╝
 */

import axios from 'axios';
import logger from '../utils/logger.js';

const DAVE_API = 'https://obitotechapis.devs.surf/downloader';

// ═══════════════════════════════════════════════════════════════════
// 🔤 BOLD SERIF FONT (Full A-Z & 0-9)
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
// 🌐 FETCH DATA FROM DAVE TECH API
// ═══════════════════════════════════════════════════════════════════
async function fetchDaveApi(url, platform) {
    try {
        const endpoint = platform === 'Instagram' ? 'instagram' : 'facebook';
        const res = await axios.get(`${DAVE_API}/${endpoint}`, { 
            params: { url: url }, 
            timeout: 20000,
            headers: { 'User-Agent': 'Mozilla/5.0' }
        });

        const data = res.data;
        let mediaUrl = null;
        let author = platform === 'Instagram' ? 'Instagram User' : 'Facebook User';
        let title = platform === 'Instagram' ? 'Instagram Reel' : 'Facebook Video';

        // Dave Tech API response parsing
        if (data.result) {
            if (typeof data.result === 'string') {
                mediaUrl = data.result;
            } else if (Array.isArray(data.result)) {
                mediaUrl = data.result[0]?.url || data.result[0];
            } else {
                mediaUrl = data.result.url || data.result.video || data.result.hd;
            }
            
            if (data.result.author) author = data.result.author;
            if (data.result.title) title = data.result.title;
        } 
        
        if (!mediaUrl && data.url) mediaUrl = data.url;
        if (!mediaUrl && data.video) mediaUrl = data.video;
        if (data.author) author = data.author;

        if (!mediaUrl) throw new Error('No media URL found in API response.');

        return { url: mediaUrl, author, title };

    } catch (err) {
        logger.error(`[DAVE API] ${platform} Error: ${err.message}`);
        throw new Error(`Failed to fetch ${platform} media. Link might be private.`);
    }
}

// ═══════════════════════════════════════════════════════════════════
// 🚀 MAIN DOWNLOAD LOGIC
// ═══════════════════════════════════════════════════════════════════
async function downloadSocialMedia(ctx, url, platform) {
    let waitMsg;
    try {
        waitMsg = await ctx.reply(`> ⏳ *Downloading ${platform} Media...*`);
        await ctx.react('⏳');
    } catch (e) {}

    try {
        // 1. Dave Tech API se data fetch karo
        const mediaData = await fetchDaveApi(url, platform);

        if (waitMsg) await ctx.sock.sendMessage(ctx.from, { delete: waitMsg.key }).catch(() => {});

        // 🎨 2. ULTRA PREMIUM BOX DESIGN (Same as .play)
        const platformIcon = platform === 'Instagram' ? '📸' : '📘';
        const caption = 
`*╭─❍══ ⃟ ⃟ ⃟   𝙰𝚁𝚂𝙻𝙰𝙽 𝙼𝙳𝚇   ⃟ ⃟ ⃟══⊷❍*
┇◆╭┉┉┉┉┉┉┉┉┉┉━┈⊷
┇◆┋${platformIcon} *${bold(platform.toUpperCase() + ' DOWNLOADER')}*
┇◆┋
┇◆┋🎵 *Title:* ${mediaData.title.substring(0, 35)}
┇◆┋👤 *Author:* ${mediaData.author}
┇◆┋🎧 *Audio:* ✅ Included
┇◆┋📥 *Status:* Downloaded
┇◆╰┉┉┉┉┉┉┉┉┉┉┉┉┉━┈⊷
╰═══════════════════⍟

> © ᴘᴏᴡᴇʀᴇᴅ ʙʏ 𝙰𝚁𝚂𝙻𝙰𝙽 𝙼𝙳𝚇`;

        // 3. 🚀 BUFFER DOWNLOAD (Audio Fix)
        try {
            const videoRes = await axios.get(mediaData.url, { 
                responseType: 'arraybuffer', 
                timeout: 40000, 
                headers: { 'User-Agent': 'Mozilla/5.0' }
            });
            const videoBuffer = Buffer.from(videoRes.data);

            await ctx.send({
                video: videoBuffer,
                mimetype: 'video/mp4',
                caption: caption
            });
        } catch (bufferErr) {
            // Fallback to URL if buffer fails
            await ctx.send({
                video: { url: mediaData.url },
                mimetype: 'video/mp4',
                caption: caption
            });
        }

        try { await ctx.react('✅'); } catch {}

    } catch (err) {
        logger.error(`[${platform}] Error: ${err.message}`);
        if (waitMsg) await ctx.sock.sendMessage(ctx.from, { delete: waitMsg.key }).catch(() => {});
        try { await ctx.react('❌'); } catch {}

        await ctx.reply(`> ❌ *${bold('FAILED')}*\n> ╰─➤ ${err.message}`);
    }
}

// ═══════════════════════════════════════════════════════════════════
// 📦 COMMANDS
// ═══════════════════════════════════════════════════════════════════

export const instagram = {
    name: 'instagram',
    aliases: ['ig', 'insta', 'reel'],
    async run(ctx) {
        const url = ctx.args[0];
        if (!url || !url.includes('instagram.com')) {
            return ctx.reply(`> 📸 *${bold('USAGE')}*\n> ╰─➤ \`.instagram <reel_or_post_link>\``);
        }
        await downloadSocialMedia(ctx, url, 'Instagram');
    }
};

export const facebook = {
    name: 'facebook',
    aliases: ['fb', 'fbdl'],
    async run(ctx) {
        const url = ctx.args[0];
        if (!url || (!url.includes('facebook.com') && !url.includes('fb.watch'))) {
            return ctx.reply(`> 📘 *${bold('USAGE')}*\n> ╰─➤ \`.facebook <video_link>\``);
        }
        await downloadSocialMedia(ctx, url, 'Facebook');
    }
};