import axios from 'axios';

// ── cooldown ───────────────────────────────────────────────
const cooldowns = new Map();
const COOLDOWN_MS = 3_000;
function isOnCooldown(jid) {
    const last = cooldowns.get(jid) ?? 0;
    if (Date.now() - last < COOLDOWN_MS) return true;
    cooldowns.set(jid, Date.now());
    return false;
}

// ── api fetchers ───────────────────────────────────────────
async function fromWaifuPics(cat) {
    const r = await axios.get(`https://api.waifu.pics/nsfw/${cat}`, { timeout: 8000 });
    if (!r.data?.url) throw new Error('no url');
    return r.data.url;
}
async function fromNekobot(type) {
    const r = await axios.get(`https://nekobot.xyz/api/image?type=${type}`, { timeout: 8000 });
    if (!r.data?.message) throw new Error('no url');
    return r.data.message;
}
async function fetchWithFallback(chain) {
    let lastErr;
    for (const fn of chain) {
        try { return await fn(); } catch (e) { lastErr = e; }
    }
    throw lastErr ?? new Error('all providers failed');
}

// ── commands: name → [providers], emoji, label ────────────
const CMDS = {
    boobs:    { chain: [() => fromNekobot('boobs'),    () => fromNekobot('hboobs')],   emoji: '🍒', label: 'BOOBS'     },
    tits:     { chain: [() => fromNekobot('boobs'),    () => fromNekobot('hboobs')],   emoji: '🍒', label: 'TITS'      },
    ass:      { chain: [() => fromNekobot('ass'),      () => fromNekobot('hass')],     emoji: '🍑', label: 'ASS'       },
    pussy:    { chain: [() => fromNekobot('pussy'),    () => fromNekobot('hmidriff')], emoji: '🌸', label: 'PUSSY'     },
    fuck:     { chain: [() => fromNekobot('anal'),     () => fromNekobot('hanal')],    emoji: '🔥', label: 'FUCK'      },
    blowjob:  { chain: [() => fromWaifuPics('blowjob'),() => fromNekobot('blowjob')], emoji: '👄', label: 'BLOWJOB'   },
    bj:       { chain: [() => fromNekobot('blowjob'), () => fromWaifuPics('blowjob')],emoji: '👄', label: 'BJ'        },
    hentai:   { chain: [() => fromNekobot('hentai'),  () => fromWaifuPics('waifu')],  emoji: '🎌', label: 'HENTAI'    },
    neko:     { chain: [() => fromWaifuPics('neko'),  () => fromNekobot('hneko')],     emoji: '🐱', label: 'NEKO 18+' },
    cum:      { chain: [() => fromNekobot('cum'),     () => fromNekobot('hentai')],    emoji: '💦', label: 'CUM'      },
    paizuri:  { chain: [() => fromNekobot('paizuri'), () => fromNekobot('boobs')],     emoji: '🍑', label: 'PAIZURI'  },
    thigh:    { chain: [() => fromNekobot('thigh'),   () => fromNekobot('hthigh')],    emoji: '🦵', label: 'THIGH'    },
    gonewild: { chain: [() => fromNekobot('gonewild'),() => fromNekobot('pussy')],     emoji: '🔓', label: 'GONEWILD' },
    feet:     { chain: [() => fromNekobot('feet'),    () => fromNekobot('thigh')],     emoji: '🦶', label: 'FEET'     },
    trap:     { chain: [() => fromWaifuPics('trap'),  () => fromNekobot('hkitsune')],  emoji: '🌈', label: 'TRAP'     },
};

// ── single run handler ─────────────────────────────────────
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
        const url   = await fetchWithFallback(chain);
        const isGif = url.endsWith('.gif');
        const cap   =
            `> ╔══════════════════════╗\n` +
            `> ║  ${emoji} *ARSLAN MDX* ${emoji}  ║\n` +
            `> ╚══════════════════════╝\n` +
            `> ────────────────\n` +
            `> 🏷️ *Category:* ${label}\n` +
            `> ⚠️ *18+ Content Only*\n` +
            `> ────────────────\n` +
            `> 💫 _POWERED BY ARSLAN MD_ 💫`;

        if (isGif) {
            await ctx.send({ video: { url }, gifPlayback: true, mimetype: 'video/mp4', caption: cap });
        } else {
            await ctx.send({ image: { url }, caption: cap });
        }

        await ctx.react('✅');

    } catch (err) {
        await ctx.react('❌');
        await ctx.reply(
            `> ❌ *Fetch Failed*\n` +
            `> ────────────────\n` +
            `> *${label}* — dono providers down.\n` +
            `> Thodi der baad try karo.\n` +
            `> ────────────────\n` +
            `> 💫 _POWERED BY ARSLAN MD_ 💫`
        );
    }
}

// ── export all plugins ─────────────────────────────────────
export const boobs    = { name: 'boobs',    aliases: ['tits'],      async run(ctx) { await runCmd(ctx, 'boobs');    } };
export const ass      = { name: 'ass',      aliases: ['butt'],      async run(ctx) { await runCmd(ctx, 'ass');      } };
export const pussy    = { name: 'pussy',    aliases: ['wet'],       async run(ctx) { await runCmd(ctx, 'pussy');    } };
export const fuck     = { name: 'fuck',     aliases: ['anal'],      async run(ctx) { await runCmd(ctx, 'fuck');     } };
export const blowjob  = { name: 'blowjob',  aliases: ['suck'],      async run(ctx) { await runCmd(ctx, 'blowjob'); } };
export const bj       = { name: 'bj',       aliases: ['suckdick'],  async run(ctx) { await runCmd(ctx, 'bj');       } };
export const hentai   = { name: 'hentai',   aliases: ['hent'],      async run(ctx) { await runCmd(ctx, 'hentai');  } };
export const neko     = { name: 'neko',     aliases: ['catgirl'],   async run(ctx) { await runCmd(ctx, 'neko');    } };
export const cum      = { name: 'cum',      aliases: ['cumshot'],   async run(ctx) { await runCmd(ctx, 'cum');     } };
export const paizuri  = { name: 'paizuri',  aliases: ['titfuck'],   async run(ctx) { await runCmd(ctx, 'paizuri'); } };
export const thigh    = { name: 'thigh',    aliases: ['legs'],      async run(ctx) { await runCmd(ctx, 'thigh');   } };
export const gonewild = { name: 'gonewild', aliases: ['nude'],      async run(ctx) { await runCmd(ctx, 'gonewild');} };
export const feet     = { name: 'feet',     aliases: ['foot'],      async run(ctx) { await runCmd(ctx, 'feet');    } };
export const trap     = { name: 'trap',     aliases: ['femboy'],    async run(ctx) { await runCmd(ctx, 'trap');    } };
export const tits     = { name: 'tits',     aliases: ['oppai'],     async run(ctx) { await runCmd(ctx, 'boobs');   } };