/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  🎬 TIKTOK.JS — ARSLAN MDX · TikTok Video Downloader (6 APIs)    ║
 * ╠══════════════════════════════════════════════════════════════════╣
 * ║  Commands: tiktok (tt, ttdl)                                     ║
 * ║  Features: Multi-API Fallback, No Watermark, Premium UI          ║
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

const formatNumber = (num) => {
    if (!num) return '0';
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
};

// ═══════════════════════════════════════════════════════════════════
// 🚀 MAIN COMMAND
// ═══════════════════════════════════════════════════════════════════
export const tiktok = {
    name: 'tiktok',
    aliases: ['tt', 'ttdl'],
    async run(ctx) {
        const url = ctx.args[0];

        if (!url || !url.includes('tiktok.com')) {
            return ctx.reply(
                `> 🎬 *${bold('TIKTOK DOWNLOADER')}*\n` +
                `> ────────────────\n` +
                `> 📝 \`Usage : .tiktok <link>\`\n` +
                `> 🔗 \`Ex    : .tiktok https://vt.tiktok.com/...\`\n` +
                `> ────────────────\n` +
                `> 💫 _POWERED BY ARSLAN MD_ 💫`
            );
        }

        let waitMsg;
        try {
            waitMsg = await ctx.reply(`> ⏳ *${bold('DOWNLOADING TIKTOK...')}*\n> ╰─➤ Please wait...`);
            await ctx.react('⏳');
        } catch (e) {}

        let videoUrl = null;
        let usedApi = '';
        let title = '';
        let stats = '';

        // ---- API 1: TikWM ----
        try {
            logger.info('[TIKTOK] Trying TikWM...');
            const res = await axios.get(`https://www.tikwm.com/api/?url=${encodeURIComponent(url)}`, { timeout: 15000, headers: { 'User-Agent': 'Mozilla/5.0' } });
            if (res.data?.data?.play) {
                videoUrl = res.data.data.play;
                usedApi = 'TikWM';
                title = res.data.data.title || 'No title';
                stats = `👁️ ${formatNumber(res.data.data.play_count)} | ❤️ ${formatNumber(res.data.data.digg_count)}`;
            }
        } catch (e) { logger.warn('[TIKTOK] TikWM failed'); }

        // ---- API 2: SSSTikTok ----
        if (!videoUrl) {
            try {
                logger.info('[TIKTOK] Trying SSSTikTok...');
                const res = await axios.post('https://ssstik.io/api/action', new URLSearchParams({ url: url }), {
                    timeout: 15000,
                    headers: { 'User-Agent': 'Mozilla/5.0', 'Content-Type': 'application/x-www-form-urlencoded' }
                });
                if (res.data?.video) {
                    videoUrl = res.data.video;
                    usedApi = 'SSSTikTok';
                    title = res.data.title || 'No title';
                }
            } catch (e) { logger.warn('[TIKTOK] SSSTikTok failed'); }
        }

        // ---- API 3: Ddownr ----
        if (!videoUrl) {
            try {
                logger.info('[TIKTOK] Trying Ddownr...');
                const res = await axios.get(`https://api.ddownr.com/api/v1/tiktok?url=${encodeURIComponent(url)}`, { timeout: 15000, headers: { 'User-Agent': 'Mozilla/5.0' } });
                if (res.data?.data?.video) {
                    videoUrl = res.data.data.video;
                    usedApi = 'Ddownr';
                    title = res.data.data.title || 'No title';
                }
            } catch (e) { logger.warn('[TIKTOK] Ddownr failed'); }
        }

        // ---- API 4: Tiktokio ----
        if (!videoUrl) {
            try {
                logger.info('[TIKTOK] Trying Tiktokio...');
                const res = await axios.get(`https://tiktokio.com/api/v1/tiktok?url=${encodeURIComponent(url)}`, { timeout: 15000, headers: { 'User-Agent': 'Mozilla/5.0' } });
                if (res.data?.data?.video_url) {
                    videoUrl = res.data.data.video_url;
                    usedApi = 'Tiktokio';
                    title = res.data.data.title || 'No title';
                }
            } catch (e) { logger.warn('[TIKTOK] Tiktokio failed'); }
        }

        // ---- API 5: SnapTik ----
        if (!videoUrl) {
            try {
                logger.info('[TIKTOK] Trying SnapTik...');
                const res = await axios.get(`https://snaptik.app/api/action?url=${encodeURIComponent(url)}`, { timeout: 15000, headers: { 'User-Agent': 'Mozilla/5.0' } });
                if (res.data?.video) {
                    videoUrl = res.data.video;
                    usedApi = 'SnapTik';
                    title = res.data.title || 'No title';
                }
            } catch (e) { logger.warn('[TIKTOK] SnapTik failed'); }
        }

        // ---- API 6: MusicallyDown ----
        if (!videoUrl) {
            try {
                logger.info('[TIKTOK] Trying MusicallyDown...');
                const res = await axios.get(`https://musicallydown.com/api/download?url=${encodeURIComponent(url)}`, { timeout: 15000, headers: { 'User-Agent': 'Mozilla/5.0' } });
                if (res.data?.video) {
                    videoUrl = res.data.video;
                    usedApi = 'MusicallyDown';
                    title = res.data.title || 'No title';
                }
            } catch (e) { logger.warn('[TIKTOK] MusicallyDown failed'); }
        }

        if (!videoUrl) {
            if (waitMsg) await ctx.sock.sendMessage(ctx.from, { delete: waitMsg.key }).catch(() => {});
            try { await ctx.react('❌'); } catch {}
            return ctx.reply(`> ❌ *${bold('FAILED')}*\n> ╰─➤ All download APIs are down.\n> ╰─➤ Make sure the video is public and try again.`);
        }

        // Download and Send
        try {
            if (waitMsg) await ctx.sock.sendMessage(ctx.from, { delete: waitMsg.key }).catch(() => {});
            try { await ctx.react('📥'); } catch {}

            // Buffer wala method zyada reliable hai
            const response = await axios.get(videoUrl, {
                responseType: 'arraybuffer',
                timeout: 60000,
                headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
            });

            const buffer = Buffer.from(response.data);
            const sizeMB = (buffer.length / 1024 / 1024).toFixed(2);

            const caption = 
                `> 🎬 *${bold('TIKTOK VIDEO')}*\n` +
                `> ────────────────\n` +
                `> 📝 \`Title : ${title.substring(0, 30)}...\`\n` +
                (stats ? `> 📊 \`Stats : ${stats}\`\n` : '') +
                `> 📦 \`Size  : ${sizeMB} MB\`\n` +
                `> ────────────────\n` +
                `> 💫 _POWERED BY ARSLAN MD_ 💫`;

            await ctx.send({
                video: buffer,
                mimetype: 'video/mp4',
                caption: caption
            });

            try { await ctx.react('✅'); } catch {}

        } catch (sendErr) {
            logger.warn(`[TIKTOK] Buffer send failed, trying URL method...`);
            // Fallback: Send via URL if Buffer fails
            try {
                const caption = 
                    `> 🎬 *${bold('TIKTOK VIDEO')}*\n` +
                    `> ────────────────\n` +
                    `> 📝 \`Title : ${title.substring(0, 30)}...\`\n` +
                    `> ────────────────\n` +
                    `> 💫 _POWERED BY ARSLAN MD_ 💫`;
                    
                await ctx.send({
                    video: { url: videoUrl },
                    mimetype: 'video/mp4',
                    caption: caption
                });
                try { await ctx.react('✅'); } catch {}
            } catch (urlErr) {
                try { await ctx.react('❌'); } catch {}
                await ctx.reply(`> ❌ *${bold('SEND FAILED')}*\n> ╰─➤ Video found but couldn't be sent.\n> ╰─➤ API: ${usedApi}`);
            }
        }
    }
};