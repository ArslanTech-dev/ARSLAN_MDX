import axios from 'axios';
import logger from '../utils/logger.js';

// ── env ────────────────────────────────────────────────────
const UNSPLASH_KEY = process.env.UNSPLASH_ACCESS_KEY;
if (!UNSPLASH_KEY) logger.warn('[hotpic] UNSPLASH_ACCESS_KEY not set in .env');

// ── cooldown ───────────────────────────────────────────────
const cooldowns = new Map();
const COOLDOWN_MS = 3_000;

function isOnCooldown(jid) {
    const last = cooldowns.get(jid) ?? 0;
    if (Date.now() - last < COOLDOWN_MS) return true;
    cooldowns.set(jid, Date.now());
    return false;
}

// ── preset search queries ──────────────────────────────────
const PRESETS = {
    hot:       'hot beautiful woman portrait',
    sexy:      'sexy glamour model fashion',
    girl:      'beautiful girl portrait',
    model:     'fashion model photoshoot',
    bikini:    'bikini beach summer',
    aesthetic: 'aesthetic girl photography',
    cute:      'cute girl portrait',
    fitness:   'fitness woman gym',
};

const PRESET_LIST = Object.keys(PRESETS);

// ── fetch from unsplash ────────────────────────────────────
async function fetchPhoto(query) {
    const res = await axios.get('https://api.unsplash.com/photos/random', {
        headers: {
            Authorization: `Client-ID ${UNSPLASH_KEY}`,
        },
        params: {
            query,
            orientation: 'portrait',
            content_filter: 'low',   // allows some mature content
        },
        timeout: 10_000,
    });

    const data = res.data;
    return {
        imgUrl:       data.urls?.regular ?? data.urls?.full,
        description:  data.description ?? data.alt_description ?? 'No description',
        photographer: data.user?.name ?? 'Unknown',
        profileUrl:   data.user?.links?.html ?? '',
        likes:        data.likes ?? 0,
        location:     data.location?.title ?? 'Unknown',
        downloadUrl:  data.links?.download ?? '',
    };
}

// ── plugin ─────────────────────────────────────────────────
export const hotpicPlugin = {
    name: 'hotpic',
    aliases: ['hotpic', 'sexy', 'hotgirl', 'piclist', 'rhotpic'],

    async run(ctx) {
        const { sender, prefix, command } = ctx;
        const cmd = command.toLowerCase();

        // ── env guard ──────────────────────────────────────
        if (!UNSPLASH_KEY) {
            return ctx.reply(
                `> ❌ *Config Error*\n` +
                `> ────────────────\n` +
                `> \`UNSPLASH_ACCESS_KEY\` not found in \`.env\`\n` +
                `> Get free key: https://unsplash.com/developers\n` +
                `> ────────────────\n` +
                `> 💫 _POWERED BY ARSLAN MD_ 💫`,
            );
        }

        // ── preset list ────────────────────────────────────
        if (cmd === 'piclist') {
            const list = PRESET_LIST
                .map((t, i) => `> ${i + 1}. 🔥 \`${t}\``)
                .join('\n');

            return ctx.reply(
                `> ╔══════════════════════╗\n` +
                `> ║  🔥 *HOT PIC PRESETS* 🔥  ║\n` +
                `> ╚══════════════════════╝\n` +
                `> ────────────────\n` +
                `${list}\n` +
                `> ────────────────\n` +
                `> 📌 *Usage:*\n` +
                `> • \`${prefix}hotpic <preset>\` — preset category\n` +
                `> • \`${prefix}hotpic <custom query>\` — any search\n` +
                `> • \`${prefix}rhotpic\` — random preset\n` +
                `> • \`${prefix}sexy\` — alias for sexy preset\n` +
                `> ────────────────\n` +
                `> 💫 _POWERED BY ARSLAN MD_ 💫`,
            );
        }

        // ── cooldown ───────────────────────────────────────
        if (isOnCooldown(sender)) {
            return ctx.reply(
                `> ⏳ *Cooldown Active!*\n` +
                `> ────────────────\n` +
                `> Wait *3 seconds* before next request.\n` +
                `> ────────────────\n` +
                `> 💫 _POWERED BY ARSLAN MD_ 💫`,
            );
        }

        // ── pick query ─────────────────────────────────────
        let query;

        if (cmd === 'rhotpic') {
            const key = PRESET_LIST[Math.floor(Math.random() * PRESET_LIST.length)];
            query = PRESETS[key];
        } else if (cmd === 'sexy') {
            query = PRESETS.sexy;
        } else if (cmd === 'hotgirl') {
            query = PRESETS.girl;
        } else {
            const input = ctx.args.join(' ').trim().toLowerCase();
            if (!input) {
                return ctx.reply(
                    `> ⚠️ *Usage:* \`${prefix}hotpic <preset or query>\`\n` +
                    `> ────────────────\n` +
                    `> 📋 Presets: \`${prefix}piclist\`\n` +
                    `> 🎲 Random: \`${prefix}rhotpic\`\n` +
                    `> ────────────────\n` +
                    `> 💫 _POWERED BY ARSLAN MD_ 💫`,
                );
            }
            // use preset if matched, else treat as custom query
            query = PRESETS[input] ?? input;
        }

        try { await ctx.react('⏳'); } catch {}

        // ── fetch + send ───────────────────────────────────
        try {
            const pic = await fetchPhoto(query);

            if (!pic.imgUrl) throw new Error('No image URL returned');

            const caption =
                `> ╔══════════════════════╗\n` +
                `> ║    🔥 *ARSLAN MDX* 🔥    ║\n` +
                `> ╚══════════════════════╝\n` +
                `> ────────────────\n` +
                `> 🔎 *Query:* ${query}\n` +
                `> 📝 *Desc:* ${pic.description.slice(0, 60)}\n` +
                `> 📸 *Photographer:* ${pic.photographer}\n` +
                `> 📍 *Location:* ${pic.location}\n` +
                `> ❤️ *Likes:* ${pic.likes.toLocaleString()}\n` +
                `> ────────────────\n` +
                `> 💫 _POWERED BY ARSLAN MD_ 💫`;

            await ctx.send({
                image:   { url: pic.imgUrl },
                caption,
            });

            await ctx.react('✅');

        } catch (err) {
            logger.error(err);
            await ctx.react('❌');

            const isRateLimit = err?.response?.status === 403;
            await ctx.reply(
                `> ❌ *${isRateLimit ? 'Rate Limited' : 'Fetch Failed'}*\n` +
                `> ────────────────\n` +
                `> ${isRateLimit ? 'Unsplash free tier: 50 req/hr. Try again later.' : err.message}\n` +
                `> ────────────────\n` +
                `> 💫 _POWERED BY ARSLAN MD_ 💫`,
            );
        }
    },
};