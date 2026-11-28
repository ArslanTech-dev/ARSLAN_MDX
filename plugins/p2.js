import axios from 'axios';
import { Readable, PassThrough } from 'stream';
import ffmpeg from 'fluent-ffmpeg';
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg';

ffmpeg.setFfmpegPath(ffmpegInstaller.path);

// ── cooldown ───────────────────────────────────────────────
const cooldowns = new Map();
const COOLDOWN_MS = 3_000;
function isOnCooldown(jid) {
    const last = cooldowns.get(jid) ?? 0;
    if (Date.now() - last < COOLDOWN_MS) return true;
    cooldowns.set(jid, Date.now());
    return false;
}

// ── gif → mp4 in memory ────────────────────────────────────
function convertGifToMp4(gifBuffer) {
    return new Promise((resolve, reject) => {
        const chunks = [];
        const input  = Readable.from(gifBuffer);
        const output = new PassThrough();

        output.on('data', (chunk) => chunks.push(chunk));
        output.on('end',  () => resolve(Buffer.concat(chunks)));
        output.on('error', reject);

        ffmpeg(input)
            .inputFormat('gif')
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

// ── fetchers ───────────────────────────────────────────────
async function fromNekosBest(cat) {
    const r = await axios.get(`https://nekos.best/api/v2/${cat}`, { timeout: 8000 });
    const url = r.data?.results?.[0]?.url;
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
async function dlBuffer(url) {
    const r = await axios.get(url, { responseType: 'arraybuffer', timeout: 15000 });
    return Buffer.from(r.data);
}

// ── gif commands ───────────────────────────────────────────
const CMDS = {
    nsfwkiss:    { chain: [() => fromNekosBest('kiss'),     () => fromNekobot('hentai')],    emoji: '💋', label: 'NSFW KISS'    },
    nsfwlick:    { chain: [() => fromNekosBest('lick'),     () => fromNekobot('blowjob')],   emoji: '👅', label: 'NSFW LICK'    },
    nsfwfuck:    { chain: [() => fromNekobot('anal'),       () => fromNekobot('hanal')],     emoji: '🔥', label: 'NSFW FUCK'    },
    nsfwcum:     { chain: [() => fromNekobot('cum'),        () => fromNekobot('hentai')],    emoji: '💦', label: 'NSFW CUM'     },
    nsfwbj:      { chain: [() => fromWaifuPics('blowjob'),  () => fromNekobot('blowjob')],   emoji: '👄', label: 'NSFW BJ'      },
    nsfwboobs:   { chain: [() => fromNekobot('hboobs'),     () => fromNekobot('boobs')],     emoji: '🍒', label: 'NSFW BOOBS'   },
    nsfwass:     { chain: [() => fromNekobot('hass'),       () => fromNekobot('ass')],       emoji: '🍑', label: 'NSFW ASS'     },
    nsfwpussy:   { chain: [() => fromNekobot('pussy'),      () => fromNekobot('hmidriff')],  emoji: '🌸', label: 'NSFW PUSSY'   },
    nsfwhentai:  { chain: [() => fromNekobot('hentai'),     () => fromWaifuPics('waifu')],   emoji: '🎌', label: 'NSFW HENTAI'  },
    nsfwneko:    { chain: [() => fromNekobot('hneko'),      () => fromWaifuPics('neko')],    emoji: '🐱', label: 'NSFW NEKO'    },
    nsfwspank:   { chain: [() => fromNekosBest('pat'),      () => fromNekobot('hass')],      emoji: '👋', label: 'NSFW SPANK'   },
    nsfwsuck:    { chain: [() => fromNekobot('blowjob'),    () => fromWaifuPics('blowjob')], emoji: '💋', label: 'NSFW SUCK'    },
    nsfwpaizuri: { chain: [() => fromNekobot('paizuri'),    () => fromNekobot('hboobs')],    emoji: '🍑', label: 'NSFW PAIZURI' },
    nsfwthigh:   { chain: [() => fromNekobot('hthigh'),     () => fromNekobot('thigh')],     emoji: '🦵', label: 'NSFW THIGH'   },
    nsfwtrap:    { chain: [() => fromWaifuPics('trap'),     () => fromNekobot('hkitsune')],  emoji: '🌈', label: 'NSFW TRAP'    },
};

// ── run handler ────────────────────────────────────────────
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
        const url    = await fetchWithFallback(chain);
        const gifBuf = await dlBuffer(url);
        const mp4Buf = await convertGifToMp4(gifBuf);

        const cap =
            `> ╔══════════════════════╗\n` +
            `> ║  ${emoji} *ARSLAN MDX* ${emoji}  ║\n` +
            `> ╚══════════════════════╝\n` +
            `> ────────────────\n` +
            `> 🎞️ *GIF:* ${label}\n` +
            `> ⚠️ *18+ Content Only*\n` +
            `> ────────────────\n` +
            `> 💫 _POWERED BY ARSLAN MD_ 💫`;

        await ctx.send({
            video:       mp4Buf,
            mimetype:    'video/mp4',
            gifPlayback: true,
            caption:     cap,
        });

        await ctx.react('✅');

    } catch (err) {
        await ctx.react('❌');
        await ctx.reply(
            `> ❌ *GIF Failed*\n` +
            `> ────────────────\n` +
            `> *${label}* unavailable.\n` +
            `> ────────────────\n` +
            `> 💫 _POWERED BY ARSLAN MD_ 💫`
        );
    }
}

export const nsfwkiss    = { name: 'nsfwkiss',    aliases: ['gifkiss'],    async run(ctx) { await runCmd(ctx, 'nsfwkiss');    } };
export const nsfwlick    = { name: 'nsfwlick',    aliases: ['giflick'],    async run(ctx) { await runCmd(ctx, 'nsfwlick');    } };
export const nsfwfuck    = { name: 'nsfwfuck',    aliases: ['giffuck'],    async run(ctx) { await runCmd(ctx, 'nsfwfuck');    } };
export const nsfwcum     = { name: 'nsfwcum',     aliases: ['gifcum'],     async run(ctx) { await runCmd(ctx, 'nsfwcum');     } };
export const nsfwbj      = { name: 'nsfwbj',      aliases: ['gifbj'],      async run(ctx) { await runCmd(ctx, 'nsfwbj');      } };
export const nsfwboobs   = { name: 'nsfwboobs',   aliases: ['gifboobs'],   async run(ctx) { await runCmd(ctx, 'nsfwboobs');   } };
export const nsfwass     = { name: 'nsfwass',     aliases: ['gifass'],     async run(ctx) { await runCmd(ctx, 'nsfwass');     } };
export const nsfwpussy   = { name: 'nsfwpussy',   aliases: ['gifpussy'],   async run(ctx) { await runCmd(ctx, 'nsfwpussy');   } };
export const nsfwhentai  = { name: 'nsfwhentai',  aliases: ['gifhentai'],  async run(ctx) { await runCmd(ctx, 'nsfwhentai');  } };
export const nsfwneko    = { name: 'nsfwneko',    aliases: ['gifneko'],    async run(ctx) { await runCmd(ctx, 'nsfwneko');    } };
export const nsfwspank   = { name: 'nsfwspank',   aliases: ['gifspank'],   async run(ctx) { await runCmd(ctx, 'nsfwspank');   } };
export const nsfwsuck    = { name: 'nsfwsuck',    aliases: ['gifsuck'],    async run(ctx) { await runCmd(ctx, 'nsfwsuck');    } };
export const nsfwpaizuri = { name: 'nsfwpaizuri', aliases: ['gifpaizuri'], async run(ctx) { await runCmd(ctx, 'nsfwpaizuri'); } };
export const nsfwthigh   = { name: 'nsfwthigh',   aliases: ['gifthigh'],   async run(ctx) { await runCmd(ctx, 'nsfwthigh');   } };
export const nsfwtrap    = { name: 'nsfwtrap',     aliases: ['giftrap'],    async run(ctx) { await runCmd(ctx, 'nsfwtrap');    } };