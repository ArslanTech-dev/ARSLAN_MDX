import { makeNsfwCommand } from '../utils/nsfwFetch.js';
import logger from '../utils/logger.js';

// ── cooldown ───────────────────────────────────────────────
const cooldowns = new Map();
const COOLDOWN_MS = 3_000;

function isOnCooldown(jid) {
    const last = cooldowns.get(jid) ?? 0;
    if (Date.now() - last < COOLDOWN_MS) return true;
    cooldowns.set(jid, Date.now());
    return false;
}

// ── command definitions ────────────────────────────────────
const CMD_DEFS = [
    { name: 'boobs',     aliases: ['tits', 'oppai'],      category: 'boobs',     emoji: '🍑', label: 'BOOBS'      },
    { name: 'ass',       aliases: ['butt', 'booty'],       category: 'ass',       emoji: '🍑', label: 'ASS'        },
    { name: 'pussy',     aliases: ['vagina', 'wet'],       category: 'pussy',     emoji: '🌸', label: 'PUSSY'      },
    { name: 'fuck',      aliases: ['sex', 'anal'],         category: 'anal',      emoji: '🔥', label: 'FUCK'       },
    { name: 'blowjob',   aliases: ['bj', 'suck'],          category: 'blowjob',   emoji: '👄', label: 'BLOWJOB'    },
    { name: 'suckboobs', aliases: ['sucktits', 'lick'],    category: 'boobs',     emoji: '👅', label: 'SUCK BOOBS' },
    { name: 'hentai',    aliases: ['anime18', 'hent'],     category: 'hentai',    emoji: '🎌', label: 'HENTAI'     },
    { name: 'neko18',    aliases: ['catgirl18', 'hneko'],  category: 'hneko',     emoji: '🐱', label: 'NEKO 18+'   },
    { name: 'cum',       aliases: ['cumshot', 'load'],     category: 'cum',       emoji: '💦', label: 'CUM'        },
    { name: 'paizuri',   aliases: ['titfuck', 'bbtf'],     category: 'paizuri',   emoji: '🍒', label: 'PAIZURI'    },
    { name: 'thigh',     aliases: ['legs', 'hthigh'],      category: 'thigh',     emoji: '🦵', label: 'THIGH'      },
    { name: 'tentacle',  aliases: ['ahegao', 'tent'],      category: 'tentacle',  emoji: '🐙', label: 'TENTACLE'   },
    { name: 'yaoi',      aliases: ['gay18', 'bl18'],       category: 'yaoi',      emoji: '🏳️‍🌈', label: 'YAOI'    },
    { name: 'gonewild',  aliases: ['gwild', 'nude'],       category: 'gonewild',  emoji: '🔓', label: 'GONE WILD'  },
    { name: 'feet',      aliases: ['foot', 'toes'],        category: 'feet',      emoji: '🦶', label: 'FEET'       },
];

// ── build raw command objects via makeNsfwCommand ──────────
const rawCmds = CMD_DEFS.map(def => makeNsfwCommand(def));

// ── wrap each into ctx-style plugin ───────────────────────
function wrapToCtx(raw) {
    return {
        name:    raw.name,
        aliases: raw.aliases,

        async run(ctx) {
            const { sender, prefix } = ctx;

            // cooldown
            if (isOnCooldown(sender)) {
                return ctx.reply(
                    `> ⏳ *Cooldown Active!*\n` +
                    `> ────────────────\n` +
                    `> Wait *3 seconds* before next request.\n` +
                    `> ────────────────\n` +
                    `> 💫 _POWERED BY ARSLAN MD_ 💫`,
                );
            }

            // help
            if (ctx.args[0] === 'help' || ctx.args[0] === '?') {
                return ctx.reply(
                    `> ╔══════════════════════╗\n` +
                    `> ║  ${raw.name.toUpperCase().padEnd(20)} ║\n` +
                    `> ╚══════════════════════╝\n` +
                    `> ────────────────\n` +
                    `> 📌 *Usage:* \`${prefix}${raw.name}\`\n` +
                    `> 🏷️ *Aliases:* ${raw.aliases.map(a => `\`${a}\``).join(', ')}\n` +
                    `> ⚠️ *18+ only*\n` +
                    `> ────────────────\n` +
                    `> 💫 _POWERED BY ARSLAN MD_ 💫`,
                );
            }

            try { await ctx.react('⏳'); } catch {}

            try {
                // delegate to raw execute using ctx internals
                await raw.execute({
                    sock:  ctx.sock  ?? ctx.conn,
                    msg:   ctx.m     ?? ctx.msg,
                    from:  ctx.jid   ?? ctx.chatJid ?? ctx.m?.key?.remoteJid,
                    reply: ctx.reply.bind(ctx),
                    args:  ctx.args,
                });

            } catch (err) {
                logger.error(`[nsfw:${raw.name}]`, err);
                await ctx.react('❌');
                await ctx.reply(
                    `> ❌ *Fetch Failed*\n` +
                    `> ────────────────\n` +
                    `> ${err.message}\n` +
                    `> All providers down — try again later.\n` +
                    `> ────────────────\n` +
                    `> 💫 _POWERED BY ARSLAN MD_ 💫`,
                );
            }
        },
    };
}

export const nsfwPlugins = rawCmds.map(wrapToCtx);

// ── flat alias → plugin map for router ────────────────────
export const nsfwMap = new Map();
for (const p of nsfwPlugins) {
    nsfwMap.set(p.name, p);
    for (const a of p.aliases) nsfwMap.set(a, p);
}