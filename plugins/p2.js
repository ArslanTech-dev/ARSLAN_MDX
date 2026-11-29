// plugins/nsfw.js
// ARSLAN MDX — NSFW Image Plugin (15 cmds)
// APIs: waifu.pics (primary) + nekobot.xyz (fallback)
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

// ─── gif → mp4 (in-memory, no disk) ─────────────────────────
function convertGifToMp4(gifBuffer) {
    return new Promise((resolve, reject) => {
        const chunks = [];
        const input  = Readable.from(gifBuffer);
        const output = new PassThrough();
        output.on('data',  c  => chunks.push(c));
        output.on('end',   () => resolve(Buffer.concat(chunks)));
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

// ─── fetch helpers ───────────────────────────────────────────

// waifu.pics — returns { url } inside .data
async function fromWaifuPics(endpoint) {
    const res = await axios.get(
        `https://api.waifu.pics/nsfw/${endpoint}`,
        { timeout: 8_000 }
    );
    const url = res.data?.url;
    if (!url) throw new Error('waifu.pics: no url in response');
    return url;
}

// nekobot — returns { message } which is the image url
async function fromNekobot(type) {
    const res = await axios.get(
        `https://nekobot.xyz/api/image?type=${type}`,
        { timeout: 8_000 }
    );
    const url = res.data?.message;
    if (!url) throw new Error(`nekobot: no url for type=${type}`);
    return url;
}

// download buffer from url
async function downloadBuffer(url) {
    const res = await axios.get(url, {
        responseType: 'arraybuffer',
        timeout: 15_000,
    });
    return Buffer.from(res.data);
}

// ─── send helper (handles gif→mp4 or plain image) ────────────
async function sendMedia(ctx, url, caption) {
    const isGif = url.toLowerCase().includes('.gif');
    const buf   = await downloadBuffer(url);

    if (isGif) {
        const mp4 = await convertGifToMp4(buf);
        await ctx.send({
            video:       mp4,
            mimetype:    'video/mp4',
            gifPlayback: true,
            caption,
        });
    } else {
        await ctx.send({
            image:   buf,
            caption,
            mimetype: 'image/jpeg',
        });
    }
}

// ─── UI builder ──────────────────────────────────────────────
function makeCaption(cmd, label) {
    return [
        `╔══════════════════════╗`,
        `║   🔞 ARSLAN MDX NSFW  ║`,
        `╚══════════════════════╝`,
        ``,
        `> 🏷️ *Command:* _.${cmd}_`,
        `> 🎯 *Category:* ${label}`,
        `────────────────`,
        `> 💫 _POWERED BY ARSLAN MD_ 💫`,
    ].join('\n');
}

// ─── command map ─────────────────────────────────────────────
// [waifuPicsEndpoint | null, nekobotType | null, label]
const NSFW_CMDS = {
    // cmd            [waifuPics,    nekobot,       label]
    boobs:            ['waifu',      'boobs',       '🍒 Boobs'],
    tits:             ['waifu',      'boobs',       '🍒 Tits'],
    ass:              ['waifu',      'ass',         '🍑 Ass'],
    pussy:            ['waifu',      'pussy',       '🌸 Pussy'],
    fuck:             ['waifu',      'hentai',      '🔥 Fuck'],
    blowjob:          ['blowjob',    'blowjob',     '💋 Blowjob'],
    bj:               ['blowjob',    'blowjob',     '💋 BJ'],
    hentai:           ['waifu',      'hentai',      '🎌 Hentai'],
    neko:             ['neko',       'hneko',       '🐱 Neko'],
    cum:              ['waifu',      'cum',         '💦 Cum'],
    paizuri:          ['waifu',      'hentai',      '🫲 Paizuri'],
    thigh:            ['waifu',      'hthigh',      '🦵 Thigh'],
    gonewild:         ['waifu',      'pgif',        '🌊 Gone Wild'],
    feet:             ['waifu',      'hfeet',       '🦶 Feet'],
    trap:             ['waifu',      'trap',        '🌀 Trap'],
};

// ─── handler factory ─────────────────────────────────────────
async function handleNsfwCmd(ctx, cmd, waifuEp, nekobotType, label) {
    if (isOnCooldown(ctx.sender)) {
        return ctx.reply('> ⏳ _Cooldown active. Wait 3 seconds._');
    }

    await ctx.react('🔞');

    let url = null;
    const errors = [];

    // try waifu.pics first
    if (waifuEp) {
        try {
            url = await fromWaifuPics(waifuEp);
        } catch (e) {
            errors.push(`waifu.pics(${waifuEp}): ${e.message}`);
            console.error(`[nsfw:${cmd}] waifu.pics failed:`, e.message);
        }
    }

    // fallback: nekobot
    if (!url && nekobotType) {
        try {
            url = await fromNekobot(nekobotType);
        } catch (e) {
            errors.push(`nekobot(${nekobotType}): ${e.message}`);
            console.error(`[nsfw:${cmd}] nekobot failed:`, e.message);
        }
    }

    if (!url) {
        console.error(`[nsfw:${cmd}] ALL providers failed:`, errors);
        return ctx.reply(
            `> ❌ _Sare API providers fail ho gaye. Console check karo._`
        );
    }

    try {
        const caption = makeCaption(cmd, label);
        await sendMedia(ctx, url, caption);
    } catch (e) {
        console.error(`[nsfw:${cmd}] sendMedia failed:`, e.message);
        await ctx.reply(`> ❌ _Media send karne mein error: ${e.message}_`);
    }
}

// ─── register commands ────────────────────────────────────────
export default async function nsfwPlugin(ctx) {
    const { command } = ctx;
    const entry = NSFW_CMDS[command];
    if (!entry) return;

    const [waifuEp, nekobotType, label] = entry;
    await handleNsfwCmd(ctx, command, waifuEp, nekobotType, label);
}

export const commands = Object.keys(NSFW_CMDS);
export const description = 'NSFW image commands (15 cmds) — waifu.pics + nekobot';
export const category = 'NSFW';