/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  🍎 PLAY2.JS — ARSLAN MDX · Apple Music (Memory-Safe)            ║
 * ╠══════════════════════════════════════════════════════════════════╣
 * ║  Commands: play2, apple, applemusic, am                          ║
 * ║  API: OmegaTech Apple Music API                                  ║
 * ║  Features: URL Streaming (No Buffer), Auto Cleanup, Menu         ║
 * ╚══════════════════════════════════════════════════════════════════╝
 */

import axios from 'axios';
import { prepareWAMessageMedia } from '@whiskeysockets/baileys';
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

const APPLE_API = 'https://api.omegatech.app/api/Search/Applemusic';

// ═══════════════════════════════════════════════════════════════════
// 🧹 MEMORY-SAFE CACHE (Auto Cleanup + Size Limit)
// ═══════════════════════════════════════════════════════════════════
const appleCache = new Map();   // sender -> { results, query, timestamp }
const activeDownloads = new Set();
const CACHE_TTL = 5 * 60 * 1000;   // 5 minutes
const CACHE_MAX_SIZE = 50;          // Max 50 users simultaneously

function cleanCache() {
    const now = Date.now();
    for (const [key, val] of appleCache.entries()) {
        if (now - val.timestamp > CACHE_TTL) appleCache.delete(key);
    }
    // Size limit exceeded → oldest remove
    while (appleCache.size > CACHE_MAX_SIZE) {
        const oldestKey = appleCache.keys().next().value;
        appleCache.delete(oldestKey);
    }
}

// 🧹 Auto cleanup har 3 minute mein
setInterval(cleanCache, 3 * 60 * 1000).unref?.();

// ═══════════════════════════════════════════════════════════════════
// 🔍 SEARCH APPLE MUSIC
// ═══════════════════════════════════════════════════════════════════
async function searchAppleMusic(query) {
    const res = await axios.get(APPLE_API, {
        params: { action: 'search', query },
        timeout: 30000
    });

    const results = res.data?.data?.results || [];
    if (!res.data?.success || results.length === 0) {
        throw new Error(`No results found for "${query}" on Apple Music.`);
    }

    return { results, total: res.data.data.total || results.length };
}

// ═══════════════════════════════════════════════════════════════════
// ⬇️ DOWNLOAD FLOW (URL Streaming — No Buffer)
// ═══════════════════════════════════════════════════════════════════
async function handleDownload(ctx, query, num) {
    const key = `${ctx.sender}_${query}_${num}`;
    if (activeDownloads.has(key)) {
        return ctx.reply(`> ⏳ *${bold('DOWNLOAD IN PROGRESS')}*\n> ╰─➤ Thora intezar karein...`);
    }
    activeDownloads.add(key);

    try {
        cleanCache();
        let cached = appleCache.get(ctx.from);
        if (cached && Date.now() - cached.timestamp > CACHE_TTL) {
            appleCache.delete(ctx.from);
            cached = null;
        }

        let results, searchQuery;
        if (cached && cached.results?.length) {
            results = cached.results;
            searchQuery = cached.query;
        } else {
            const data = await searchAppleMusic(query);
            results = data.results;
            searchQuery = query;
            appleCache.set(ctx.from, { results, query, timestamp: Date.now() });
        }

        const selectedSong = results[num - 1];
        if (!selectedSong) {
            throw new Error(`Song #${num} not found. Please search again.`);
        }

        await ctx.react('⬇️');
        const title = selectedSong.title || 'Unknown Title';
        const artist = selectedSong.artist || 'Unknown Artist';

        const downloadUrl = `${APPLE_API}?action=download&query=${encodeURIComponent(searchQuery)}&url=${encodeURIComponent(selectedSong.url)}`;
        const { data: downloadData } = await axios.get(downloadUrl, { timeout: 60000 });

        if (!downloadData?.success) throw new Error('Failed to get download URL');

        const audioUrl = downloadData.data?.downloadUrl || downloadData.downloadUrl || downloadData.data?.url || downloadData.url;
        if (!audioUrl) throw new Error('No audio URL found in response');

        // 🚀 DIRECT URL STREAMING (No buffer — RAM safe)
        const sent = await ctx.send({
            audio: { url: audioUrl },
            mimetype: 'audio/mpeg',
            fileName: `${title}.mp3`,
            ptt: false
        });

        // 🎨 Premium Caption (Audio ke reply mein)
        const caption =
`*╭─❍══ ⃟ ⃟ ⃟   𝙰𝚁𝚂𝙻𝙰𝙽 𝙼𝙳𝚇   ⃟ ⃟ ⃟══⊷❍*
┇◆╭┉┉┉┉┉┉┉┉┉┉━┈⊷
┇◆┋🍎 *${bold('APPLE MUSIC')}*
┇◆┋
┇◆┋🎵 *Title:* ${title}
┇◆┋👤 *Artist:* ${artist}
┇◆┋🎧 *Format:* MP3
┇◆┋📥 *Status:* Downloaded
┇◆╰┉┉┉┉┉┉┉┉┉┉┉┉┉━┈⊷
╰═══════════════════⍟

> © powered by ARSLAN MD 🖤`;

        await ctx.send({ text: caption }, { quoted: sent });

        await ctx.react('✅');
        appleCache.delete(ctx.from);

    } catch (err) {
        logger.error(`[PLAY2] Download error: ${err.message}`);
        await ctx.react('❌');
        await ctx.reply(`> ❌ *${bold('DOWNLOAD FAILED')}*\n> ╰─➤ ${err.message}`);
    } finally {
        activeDownloads.delete(key);
    }
}

// ═══════════════════════════════════════════════════════════════════
// 🚀 MAIN COMMAND
// ═══════════════════════════════════════════════════════════════════
export const play2 = {
    name: 'play2',
    aliases: ['apple', 'applemusic', 'am'],
    async run(ctx) {
        const text = ctx.args.join(' ').trim();

        if (!text) {
            return ctx.reply(
                `> 🍎 *${bold('APPLE MUSIC PLAYER')}*\n` +
                `> ────────────────\n` +
                `> 📝 *Usage:* \`.play2 <song name> [number]\`\n` +
                `> 💡 *Example:* \`.play2 Alone\`\n` +
                `> 💡 *Example:* \`.play2 Marshmello Alone 1\`\n` +
                `> ────────────────\n` +
                `> 💫 _POWERED BY ARSLAN MD_ 💫`
            );
        }

        const parts = text.split(' ');
        const lastPart = parts[parts.length - 1];
        if (/^\d+$/.test(lastPart)) {
            const query = parts.slice(0, -1).join(' ').trim();
            const num = parseInt(lastPart, 10);
            if (query) return handleDownload(ctx, query, num);
        }

        let waitMsg;
        try {
            waitMsg = await ctx.reply(`> 🔍 *${bold('SEARCHING APPLE MUSIC...')}*\n> ╰─➤ \`${text}\``);
            await ctx.react('⏳');
        } catch {}

        try {
            cleanCache();
            const { results, total } = await searchAppleMusic(text);
            appleCache.set(ctx.from, { results, query: text, timestamp: Date.now() });

            if (waitMsg) await ctx.sock.sendMessage(ctx.from, { delete: waitMsg.key }).catch(() => {});

            // Header cover image (size-limited: only small images)
            let imageMessage;
            try {
                if (results[0]?.cover) {
                    const imgRes = await axios.get(results[0].cover, {
                        responseType: 'arraybuffer',
                        timeout: 8000,
                        maxContentLength: 3 * 1024 * 1024 // 3MB max
                    });
                    if (imgRes.data && imgRes.data.byteLength <= 3 * 1024 * 1024) {
                        const media = await prepareWAMessageMedia(
                            { image: Buffer.from(imgRes.data) },
                            { upload: ctx.sock.waUploadToServer }
                        );
                        imageMessage = media.imageMessage;
                    }
                }
            } catch {}

            const topResults = results.slice(0, 5);
            const rows = topResults.map((song, index) => ({
                header: `🎵 ${song.title}`,
                title: song.title.substring(0, 40),
                description: `By: ${song.artist} ${song.explicit ? '🔞' : '✅'}`,
                id: `${ctx.prefix}play2 ${text} ${index + 1}`
            }));

            const buttons = [{
                name: 'single_select',
                buttonParamsJson: JSON.stringify({
                    title: '🎵 Select Song to Download',
                    sections: [{ title: `Top ${topResults.length} Results`, rows }]
                })
            }];

            const bodyText =
                `📌 *${bold('SELECT A SONG TO DOWNLOAD')}:*\n\n` +
                topResults.map((song, i) =>
                    `> *${i + 1}.* ${song.title} - ${song.artist} ${song.explicit ? '🔞' : '✅'}`
                ).join('\n') +
                `\n\n> 🎯 *Total Results:* ${total}` +
                `\n> 💡 *Ya type karein:* \`.play2 ${text} 1\``;

            const interactiveMessage = {
                header: {
                    title: `🍎 Apple Music: "${text.substring(0, 25)}"`,
                    subtitle: `${total} results found`,
                    hasMediaAttachment: !!imageMessage
                },
                body: { text: bodyText },
                footer: { text: '© Powered by ARSLAN MDX 🖤' },
                nativeFlowMessage: { buttons }
            };

            if (imageMessage) interactiveMessage.header.imageMessage = imageMessage;

            await ctx.sock.relayMessage(
                ctx.from,
                { interactiveMessage },
                {
                    additionalNodes: [{
                        tag: 'biz', attrs: {},
                        content: [{
                            tag: 'interactive',
                            attrs: { type: 'native_flow', v: '1' },
                            content: [{ tag: 'native_flow', attrs: { v: '9', name: 'mixed' } }]
                        }]
                    }]
                }
            );

            try { await ctx.react('✅'); } catch {}

        } catch (err) {
            logger.error(`[PLAY2] Search error: ${err.message}`);
            if (waitMsg) await ctx.sock.sendMessage(ctx.from, { delete: waitMsg.key }).catch(() => {});
            try { await ctx.react('❌'); } catch {}
            await ctx.reply(
                `> ❌ *${bold('SEARCH FAILED')}*\n` +
                `> ╰─➤ ${err.message}\n` +
                `> ╰─➤ Try again later.`
            );
        }
    }
};