import axios from 'axios';
import logger from '../utils/logger.js';

// ── cooldown map ───────────────────────────────────────────
const cooldowns = new Map();
const COOLDOWN_MS = 3_000;

function isOnCooldown(jid) {
    const last = cooldowns.get(jid) ?? 0;
    if (Date.now() - last < COOLDOWN_MS) return true;
    cooldowns.set(jid, Date.now());
    return false;
}

// ── available tags ─────────────────────────────────────────
const NSFW_TAGS = [
    'waifu', 'neko', 'trap', 'blowjob',
    'ero', 'hentai', 'milf', 'oral',
    'paizuri', 'ecchi', 'ero-neko',
];

// ── fetch from waifu.pics ──────────────────────────────────
async function fetchNsfwUrl(tag) {
    const res = await axios.get(
        `https://api.waifu.pics/nsfw/${encodeURIComponent(tag)}`,
        { timeout: 10_000 },
    );
    if (!res.data?.url) throw new Error('No URL returned from API');
    return res.data.url;
}

// ── plugin: nsfw ───────────────────────────────────────────
export const nsfwPlugin = {
    name: 'nsfw',
    aliases: ['nsfw', 'rnsfw', 'nsfwlist'],

    async run(ctx) {
        const { sender, prefix, command } = ctx;
        const cmd = command.toLowerCase();

        // ── tag list ───────────────────────────────────────
        if (cmd === 'nsfwlist') {
            const tagList = NSFW_TAGS
                .map((t, i) => `> ${i + 1}. \`${t}\``)
                .join('\n');

            return ctx.reply(
                `> ╔══════════════════════╗\n` +
                `> ║   🔞 *NSFW TAG LIST* 🔞   ║\n` +
                `> ╚══════════════════════╝\n` +
                `> ────────────────\n` +
                `${tagList}\n` +
                `> ────────────────\n` +
                `> 📌 Usage:\n` +
                `> • \`${prefix}nsfw <tag>\` - specific tag\n` +
                `> • \`${prefix}rnsfw\` - random image\n` +
                `> ────────────────\n` +
                `> 💫 _POWERED BY ARSLAN MD_ 💫`,
            );
        }

        // ── cooldown check ─────────────────────────────────
        if (isOnCooldown(sender)) {
            return ctx.reply(
                `> ⏳ *Cooldown Active!*\n` +
                `> ────────────────\n` +
                `> Please wait *3 seconds* before sending another request.\n` +
                `> ────────────────\n` +
                `> 💫 _POWERED BY ARSLAN MD_ 💫`,
            );
        }

        // ── pick tag ───────────────────────────────────────
        let tag;
        if (cmd === 'rnsfw') {
            tag = NSFW_TAGS[Math.floor(Math.random() * NSFW_TAGS.length)];
        } else {
            const input = ctx.args.join(' ').trim().toLowerCase();
            if (!input) {
                return ctx.reply(
                    `> ⚠️ *Usage:* ${prefix}nsfw <tag>\n` +
                    `> ────────────────\n` +
                    `> 📋 See all tags: \`${prefix}nsfwlist\`\n` +
                    `> 🎲 Random image: \`${prefix}rnsfw\`\n` +
                    `> ────────────────\n` +
                    `> 💫 _POWERED BY ARSLAN MD_ 💫`,
                );
            }
            if (!NSFW_TAGS.includes(input)) {
                return ctx.reply(
                    `> ❌ *Unknown Tag:* \`${input}\`\n` +
                    `> ────────────────\n` +
                    `> Valid tags: ${NSFW_TAGS.map(t => `\`${t}\``).join(', ')}\n` +
                    `> ────────────────\n` +
                    `> 📋 Full list: \`${prefix}nsfwlist\`\n` +
                    `> 💫 _POWERED BY ARSLAN MD_ 💫`,
                );
            }
            tag = input;
        }

        // ── loading react ──────────────────────────────────
        try { await ctx.react('⏳'); } catch {}

        // ── fetch + send ───────────────────────────────────
        try {
            const imgUrl = await fetchNsfwUrl(tag);
            const isGif  = imgUrl.endsWith('.gif');

            const caption =
                `> ╔══════════════════════╗\n` +
                `> ║     🔞 *ARSLAN MDX* 🔞     ║\n` +
                `> ╚══════════════════════╝\n` +
                `> ────────────────\n` +
                `> 🏷️ *Tag:* \`${tag}\`\n` +
                `> 🎲 *Mode:* ${cmd === 'rnsfw' ? 'Random' : 'Requested'}\n` +
                `> ────────────────\n` +
                `> 💫 _POWERED BY ARSLAN MD_ 💫`;

            if (isGif) {
                await ctx.send({
                    video:       { url: imgUrl },
                    gifPlayback: true,
                    caption,
                    mimetype:    'video/mp4',
                });
            } else {
                await ctx.send({
                    image:   { url: imgUrl },
                    caption,
                });
            }

            await ctx.react('✅');

        } catch (err) {
            logger.error(err);
            await ctx.react('❌');
            await ctx.reply(
                `> ❌ *Fetch Failed*\n` +
                `> ────────────────\n` +
                `> ${err.message}\n` +
                `> ────────────────\n` +
                `> 💫 _POWERED BY ARSLAN MD_ 💫`,
            );
        }
    },
};