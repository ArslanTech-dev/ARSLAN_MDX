import axios from 'axios';
import { Readable, PassThrough } from 'stream';
import ffmpeg from 'fluent-ffmpeg';
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg';

ffmpeg.setFfmpegPath(ffmpegInstaller.path);

const cooldowns = new Map();
const COOLDOWN_MS = 3_000;
function isOnCooldown(jid) {
    const last = cooldowns.get(jid) ?? 0;
    if (Date.now() - last < COOLDOWN_MS) return true;
    cooldowns.set(jid, Date.now());
    return false;
}

// ── ALWAYS re-encode to mp4 — gifPlayback needs this ──────
function toGifMp4(inputBuffer, inputFmt) {
    return new Promise((resolve, reject) => {
        const chunks = [];
        const input  = Readable.from(inputBuffer);
        const output = new PassThrough();
        output.on('data',  (c) => chunks.push(c));
        output.on('end',   () => resolve(Buffer.concat(chunks)));
        output.on('error', reject);
        ffmpeg(input)
            .inputFormat(inputFmt)          // 'gif' or 'mp4'
            .outputFormat('mp4')
            .videoCodec('libx264')
            .outputOptions([
                '-preset', 'veryfast',
                '-pix_fmt', 'yuv420p',
                '-movflags', 'faststart',
                '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2',
                '-an',
            ])
            .on('error', reject)
            .pipe(output, { end: true });
    });
}

async function dlBuffer(url) {
    const r = await axios.get(url, {
        responseType: 'arraybuffer',
        timeout: 20000,
        headers: { 'User-Agent': 'Mozilla/5.0' },
    });
    return {
        buf: Buffer.from(r.data),
        ct:  String(r.headers?.['content-type'] || ''),
    };
}

function detectFmt(url, ct) {
    const u = url.toLowerCase();
    const c = ct.toLowerCase();
    if (u.includes('.gif') || c.includes('image/gif'))   return 'gif';
    if (u.includes('.mp4') || c.includes('video/mp4'))   return 'mp4';
    if (u.includes('.webm') || c.includes('video/webm')) return 'webm';
    return 'gif'; // assume gif as default for nsfw apis
}

// ── fetchers ───────────────────────────────────────────────
async function fromHentaiLol(ep) {
    const r = await axios.get(`https://hmtai.hatsunia.cfd/v2/${ep}`, { timeout: 8000 });
    const url = r.data?.url || r.data?.link || r.data?.image;
    if (!url) throw new Error('no url');
    return url;
}
async function fromNekobot(type) {
    const r = await axios.get(`https://nekobot.xyz/api/image?type=${type}`, { timeout: 8000 });
    if (!r.data?.message) throw new Error('no url');
    return r.data.message;
}
async function fromWaifuPics(cat) {
    const r = await axios.get(`https://api.waifu.pics/nsfw/${cat}`, { timeout: 8000 });
    if (!r.data?.url) throw new Error('no url');
    return r.data.url;
}
async function fetchWithFallback(chain) {
    let lastErr;
    for (const fn of chain) {
        try { return await fn(); } catch (e) { lastErr = e; }
    }
    throw lastErr ?? new Error('all providers failed');
}

// ── 15 commands ────────────────────────────────────────────
const CMDS = {
    gifboobs:   { chain: [() => fromHentaiLol('boobs'),   () => fromNekobot('hboobs'),    () => fromNekobot('boobs')],    emoji: '🍒', label: 'GIF BOOBS'   },
    gifass:     { chain: [() => fromHentaiLol('ass'),     () => fromNekobot('hass'),      () => fromNekobot('ass')],      emoji: '🍑', label: 'GIF ASS'     },
    gifpussy:   { chain: [() => fromHentaiLol('pussy'),   () => fromNekobot('pussy'),     () => fromNekobot('hmidriff')], emoji: '🌸', label: 'GIF PUSSY'   },
    giffuck:    { chain: [() => fromHentaiLol('classic'), () => fromNekobot('anal'),      () => fromNekobot('hanal')],    emoji: '🔥', label: 'GIF FUCK'    },
    gifbj:      { chain: [() => fromHentaiLol('blowjob'), () => fromWaifuPics('blowjob'), () => fromNekobot('blowjob')],  emoji: '👄', label: 'GIF BJ'      },
    gifcum:     { chain: [() => fromHentaiLol('cum'),     () => fromNekobot('cum'),       () => fromNekobot('hentai')],   emoji: '💦', label: 'GIF CUM'     },
    gifhentai:  { chain: [() => fromHentaiLol('hentai'),  () => fromNekobot('hentai'),    () => fromWaifuPics('waifu')],  emoji: '🎌', label: 'GIF HENTAI'  },
    gifneko:    { chain: [() => fromHentaiLol('neko'),    () => fromNekobot('hneko'),     () => fromWaifuPics('neko')],   emoji: '🐱', label: 'GIF NEKO'    },
    giftrap:    { chain: [() => fromHentaiLol('trap'),    () => fromWaifuPics('trap'),    () => fromNekobot('hkitsune')], emoji: '🌈', label: 'GIF TRAP'    },
    gifthigh:   { chain: [() => fromHentaiLol('thigh'),   () => fromNekobot('hthigh'),    () => fromNekobot('thigh')],    emoji: '🦵', label: 'GIF THIGH'   },
    gifpaizuri: { chain: [() => fromHentaiLol('paizuri'), () => fromNekobot('paizuri'),   () => fromNekobot('hboobs')],   emoji: '🍑', label: 'GIF PAIZURI' },
    giflick:    { chain: [() => fromHentaiLol('blowjob'), () => fromNekobot('blowjob'),   () => fromWaifuPics('blowjob')],emoji: '👅', label: 'GIF LICK'    },
    gifanal:    { chain: [() => fromHentaiLol('anal'),    () => fromNekobot('hanal'),     () => fromNekobot('anal')],     emoji: '🔥', label: 'GIF ANAL'    },
    gifyaoi:    { chain: [() => fromHentaiLol('yaoi'),    () => fromNekobot('yaoi'),      () => fromNekobot('hentai')],   emoji: '🏳️‍🌈', label: 'GIF YAOI'},
    gifspank:   { chain: [() => fromHentaiLol('ass'),     () => fromNekobot('hass'),      () => fromNekobot('ass')],      emoji: '👋', label: 'GIF SPANK'   },
};

async function runCmd(ctx, cmd) {
    if (isOnCooldown(ctx.sender)) {
        return ctx.reply(
            `> ⏳ *Cooldown Active!*\n` +
            `> ────────────────\n` +
            `> *3 seconds* wait karo.\n` +
            `> ────────────────\n` +
            `> 💫 _POWERED BY ARSLAN MD_ 💫`
        );
    }

    try { await ctx.react('⏳'); } catch {}

    const { chain, emoji, label } = CMDS[cmd];

    try {
        const url        = await fetchWithFallback(chain);
        const { buf, ct } = await dlBuffer(url);
        const fmt        = detectFmt(url, ct);

        // skip static images entirely — retry next provider
        if (!['gif','mp4','webm'].includes(fmt)) {
            throw new Error('got static image, no gif available');
        }

        // ALWAYS re-encode — WhatsApp gifPlayback needs proper mp4
        const mp4 = await toGifMp4(buf, fmt === 'webm' ? 'webm' : fmt);

        const cap =
            `> ╔══════════════════════╗\n` +
            `> ║  ${emoji} *ARSLAN MDX* ${emoji}  ║\n` +
            `> ╚══════════════════════╝\n` +
            `> ────────────────\n` +
            `> 🎞️ *Category:* ${label}\n` +
            `> ⚠️ *18+ Content Only*\n` +
            `> ────────────────\n` +
            `> 💫 _POWERED BY ARSLAN MD_ 💫`;

        await ctx.send({
            video:       mp4,
            mimetype:    'video/mp4',
            gifPlayback: true,
            caption:     cap,
        });

        await ctx.react('✅');

    } catch (err) {
        console.error(`[nsfwgif:${cmd}]`, err.message);
        await ctx.react('❌');
        await ctx.reply(
            `> ❌ *GIF Failed*\n` +
            `> ────────────────\n` +
            `> *${label}* — ${err.message}\n` +
            `> ────────────────\n` +
            `> 💫 _POWERED BY ARSLAN MD_ 💫`
        );
    }
}

export const gifboobs   = { name: 'gifboobs',   aliases: ['gboobs'],   async run(ctx) { await runCmd(ctx, 'gifboobs');   } };
export const gifass     = { name: 'gifass',     aliases: ['gass'],     async run(ctx) { await runCmd(ctx, 'gifass');     } };
export const gifpussy   = { name: 'gifpussy',   aliases: ['gpussy'],   async run(ctx) { await runCmd(ctx, 'gifpussy');   } };
export const giffuck    = { name: 'giffuck',    aliases: ['gfuck'],    async run(ctx) { await runCmd(ctx, 'giffuck');    } };
export const gifbj      = { name: 'gifbj',      aliases: ['gbj'],      async run(ctx) { await runCmd(ctx, 'gifbj');      } };
export const gifcum     = { name: 'gifcum',     aliases: ['gcum'],     async run(ctx) { await runCmd(ctx, 'gifcum');     } };
export const gifhentai  = { name: 'gifhentai',  aliases: ['ghentai'],  async run(ctx) { await runCmd(ctx, 'gifhentai');  } };
export const gifneko    = { name: 'gifneko',    aliases: ['gneko'],    async run(ctx) { await runCmd(ctx, 'gifneko');    } };
export const giftrap    = { name: 'giftrap',    aliases: ['gtrap'],    async run(ctx) { await runCmd(ctx, 'giftrap');    } };
export const gifthigh   = { name: 'gifthigh',   aliases: ['gthigh'],   async run(ctx) { await runCmd(ctx, 'gifthigh');   } };
export const gifpaizuri = { name: 'gifpaizuri', aliases: ['gpaizuri'], async run(ctx) { await runCmd(ctx, 'gifpaizuri'); } };
export const giflick    = { name: 'giflick',    aliases: ['glick'],    async run(ctx) { await runCmd(ctx, 'giflick');    } };
export const gifanal    = { name: 'gifanal',    aliases: ['ganal'],    async run(ctx) { await runCmd(ctx, 'gifanal');    } };
export const gifyaoi    = { name: 'gifyaoi',    aliases: ['gyaoi'],    async run(ctx) { await runCmd(ctx, 'gifyaoi');    } };
export const gifspank   = { name: 'gifspank',   aliases: ['gspank'],   async run(ctx) { await runCmd(ctx, 'gifspank');   } };