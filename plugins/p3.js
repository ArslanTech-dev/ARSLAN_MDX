// plugins/nsfwgif.js
// ARSLAN MDX — NSFW GIF Plugin (15 cmds)
// APIs: waifu.pics (primary) + nekobot.xyz (fallback)
// GIFs → ffmpeg → mp4 with gifPlayback:true (loops in WhatsApp)
// ESM only. Drop into plugins/ — no other file changes needed.

import axios from 'axios';
import { Readable, PassThrough } from 'stream';
import ffmpeg from 'fluent-ffmpeg';
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg';

ffmpeg.setFfmpegPath(ffmpegInstaller.path);

// ─── cooldown ────────────────────────────────────────────────
const cooldowns = new Map();
const COOLDOWN_MS = 3_000;

function isOnCooldown(jid) {
    const last = cooldowns.get(jid) ?? 0;
    if (Date.now() - last < COOLDOWN_MS) return true;
    cooldowns.set(jid, Date.now());
    return false;
}

// ─── gif OR mp4 → mp4 re-encode (always, for gifPlayback) ────
function reencodeToMp4(inputBuf, inputFmt) {
    return new Promise((resolve, reject) => {
        const chunks = [];
        const input  = Readable.from(inputBuf);
        const output = new PassThrough();
        output.on('data',  c  => chunks.push(c));
        output.on('end',   () => resolve(Buffer.concat(chunks)));
        output.on('error', reject);
        ffmpeg(input)
            .inputFormat(inputFmt)   // 'gif' or 'mp4'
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

// ─── fetch helpers ───────────────────────────────────────────
async function fromWaifuPics(endpoint) {
    const res = await axios.get(
        `https://api.waifu.pics/nsfw/${endpoint}`,
        { timeout: 8_000 }
    );
    const url = res.data?.url;
    if (!url) throw new Error('waifu.pics: no url');
    return url;
}

async function fromNekobot(type) {
    const res = await axios.get(
        `https://nekobot.xyz/api/image?type=${type}`,
        { timeout: 8_000 }
    );
    const url = res.data?.message;
    if (!url) throw new Error(`nekobot: no url for type=${type}`);
    return url;
}

async function downloadBuffer(url) {
    const res = await axios.get(url, {
        responseType: 'arraybuffer',
        timeout: 20_000,
    });
    return Buffer.from(res.data);
}

// ─── UI ──────────────────────────────────────────────────────
function makeCaption(cmd, label) {
    return [
        `╔══════════════════════╗`,
        `║  🔞 ARSLAN MDX NSFW   ║`,
        `╚══════════════════════╝`,
        ``,
        `> 🎬 *Command:* _.${cmd}_`,
        `> 🔁 *Type:* ${label} _(Animated GIF)_`,
        `────────────────`,
        `> 💫 _POWERED BY ARSLAN MD_ 💫`,
    ].join('\n');
}

// ─── GIF command map ─────────────────────────────────────────
// waifu.pics nsfw gif endpoints that exist:
//   waifu, neko, trap, blowjob, femdom, deletion, tickle, anal, awoo,
//   bj, boobs, cum, les, dance, hentai, smug
// nekobot gif types: hentai, pgif, cum, blowjob, ass, boobs, pussy

const NSFW_GIF_CMDS = {
    gifboobs:   ['waifu',    'boobs',    '🍒 Boobs GIF'],
    gifass:     ['waifu',    'ass',      '🍑 Ass GIF'],
    gifpussy:   ['waifu',    'pussy',    '🌸 Pussy GIF'],
    giffuck:    ['waifu',    'hentai',   '🔥 Fuck GIF'],
    gifbj:      ['blowjob',  'blowjob',  '💋 Blowjob GIF'],
    gifcum:     ['cum',      'cum',      '💦 Cum GIF'],
    gifhentai:  ['waifu',    'hentai',   '🎌 Hentai GIF'],
    gifneko:    ['neko',     'hentai',   '🐱 Neko GIF'],
    giftrap:    ['trap',     'hentai',   '🌀 Trap GIF'],
    gifthigh:   ['waifu',    'hentai',   '🦵 Thigh GIF'],
    gifpaizuri: ['waifu',    'hentai',   '🫲 Paizuri GIF'],
    giflick:    ['les',      'hentai',   '👅 Lick GIF'],
    gifanal:    ['anal',     'hentai',   '🍑 Anal GIF'],
    gifyaoi:    ['waifu',    'hentai',   '💙 Yaoi GIF'],
    gifspank:   ['femdom',   'hentai',   '👋 Spank GIF'],
};

// ─── handler ─────────────────────────────────────────────────
async function handleGifCmd(ctx, cmd, waifuEp, nekobotType, label) {
    if (isOnCooldown(ctx.sender)) {
        return ctx.reply('> ⏳ _Cooldown active. Wait 3 seconds._');
    }

    await ctx.react('🎬');

    let url   = null;
    const errors = [];

    // waifu.pics primary
    if (waifuEp) {
        try {
            url = await fromWaifuPics(waifuEp);
        } catch (e) {
            errors.push(`waifu.pics(${waifuEp}): ${e.message}`);
            console.error(`[nsfwgif:${cmd}] waifu.pics failed:`, e.message);
        }
    }

    // nekobot fallback
    if (!url && nekobotType) {
        try {
            url = await fromNekobot(nekobotType);
        } catch (e) {
            errors.push(`nekobot(${nekobotType}): ${e.message}`);
            console.error(`[nsfwgif:${cmd}] nekobot failed:`, e.message);
        }
    }

    if (!url) {
        console.error(`[nsfwgif:${cmd}] ALL providers failed:`, errors);
        return ctx.reply(
            `> ❌ _Sare API providers fail ho gaye. Console check karo._`
        );
    }

    // download
    let buf;
    try {
        buf = await downloadBuffer(url);
    } catch (e) {
        console.error(`[nsfwgif:${cmd}] download failed: ${url}`, e.message);
        return ctx.reply(`> ❌ _Download fail: ${e.message}_`);
    }

    // detect format from url
    const lurl    = url.toLowerCase();
    const inputFmt = lurl.includes('.gif') ? 'gif'
                   : lurl.includes('.mp4') ? 'mp4'
                   : 'gif'; // default assume gif

    // re-encode always (gifPlayback needs proper mp4)
    let mp4Buf;
    try {
        mp4Buf = await reencodeToMp4(buf, inputFmt);
    } catch (e) {
        console.error(`[nsfwgif:${cmd}] ffmpeg encode failed:`, e.message);
        return ctx.reply(`> ❌ _Video encode fail: ${e.message}_`);
    }

    // send
    try {
        const caption = makeCaption(cmd, label);
        await ctx.send({
            video:       mp4Buf,
            mimetype:    'video/mp4',
            gifPlayback: true,
            caption,
        });
    } catch (e) {
        console.error(`[nsfwgif:${cmd}] send failed:`, e.message);
        await ctx.reply(`> ❌ _Send fail: ${e.message}_`);
    }
}

// ─── register ────────────────────────────────────────────────
export default async function nsfwGifPlugin(ctx) {
    const { command } = ctx;
    const entry = NSFW_GIF_CMDS[command];
    if (!entry) return;

    const [waifuEp, nekobotType, label] = entry;
    await handleGifCmd(ctx, command, waifuEp, nekobotType, label);
}

export const commands = Object.keys(NSFW_GIF_CMDS);
export const description = 'NSFW GIF commands (15 cmds) — gifPlayback animated loops';
export const category = 'NSFW';