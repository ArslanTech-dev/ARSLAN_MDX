/**
 * ═══════════════════════════════════════════════════════════════════
 * 🎮 GENERAL.JS — ARSLAN MDX General Commands
 * ═══════════════════════════════════════════════════════════════════
 * Commands (6): ping · ping2 · uptime · alive · owner · saba
 *
 * View Channel (forwarded badge):
 *   ✅ ON  → ping · uptime · alive · owner
 *   ❌ OFF → ping2 · saba
 *
 * Channel URL links: REMOVED from all body text (no "join channels")
 * ═══════════════════════════════════════════════════════════════════
 */

import fs from 'fs-extra';
import path from 'path';
import os from 'os';
import { fileURLToPath } from 'url';
import { CONFIG } from '../config.js';

const __dirname     = path.dirname(fileURLToPath(import.meta.url));
const COMMUNITY_IMG = path.join(__dirname, '..', 'assets', 'community.png');
const OWNER_IMG     = path.join(__dirname, '..', 'assets', 'owner.png');

const startTime = Date.now();

// 🚀 View Channel (forwarded badge) — NO URL links in body
const getContextInfo = () => ({
  forwardingScore: 999,
  isForwarded: true,
  forwardedNewsletterMessageInfo: {
    newsletterJid: '120363412450457588@newsletter',
    newsletterName: 'ARSLAN MDX',
    serverMessageId: 143,
  },
});

// ═══════════════════════════════════════════════════════════════════
// 🔤 FONT HELPERS  —  Bold Serif (𝐀 𝟏) converter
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

// ═══════════════════════════════════════════════════════════════════
// ⏱️ TIME / LATENCY HELPERS
// ═══════════════════════════════════════════════════════════════════
const toNum = (t) =>
  t && typeof t === 'object' && typeof t.toNumber === 'function'
    ? t.toNumber()
    : Number(t);

const getLatency = (ctx) => {
  const ts = toNum(ctx.msg?.messageTimestamp);
  if (!ts) return 0;
  return Math.max(0, Date.now() - ts * 1000);
};

const shortUptime = (ms) => {
  const d = Math.floor(ms / 86400000);
  const h = Math.floor((ms % 86400000) / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  if (d > 0) return `${d}D ${h}H ${m}M`;
  if (h > 0) return `${h}H ${m}M`;
  return `${m}M`;
};

// ═══════════════════════════════════════════════════════════════════
// 🖼️ SAFE IMAGE SENDER (fallback → text)
// ═══════════════════════════════════════════════════════════════════
async function sendImage(ctx, imagePath, caption, useChannel = true) {
  try {
    if (await fs.pathExists(imagePath)) {
      const payload = { image: fs.readFileSync(imagePath), caption };
      if (useChannel) payload.contextInfo = getContextInfo();
      return await ctx.send(payload);
    }
  } catch { /* fall through to text */ }

  const payload = { text: caption };
  if (useChannel) payload.contextInfo = getContextInfo();
  return ctx.send(payload);
}

// ═══════════════════════════════════════════════════════════════════
// 1. PING — with view channel
// ═══════════════════════════════════════════════════════════════════
export const ping = {
  name: 'ping',
  aliases: ['p'],
  async run(ctx) {
    await ctx.react('🌸');
    const latency = getLatency(ctx);
    const text =
      `*🌸 Pᴏɴɢ Rᴇᴘʟʏ!*\n` +
      `╰─➤ Lᴀᴛᴇɴᴄʏ: ${latency} ms\n` +
      `╰─➤ Sᴛɪʟʟ Rᴜɴɴɪɴɢ 🖤`;

    await ctx.send({ text, contextInfo: getContextInfo() });
  },
};

// ═══════════════════════════════════════════════════════════════════
// 2. PING2 — WITHOUT view channel
// ═══════════════════════════════════════════════════════════════════
export const ping2 = {
  name: 'ping2',
  aliases: ['p2', 'speed'],
  async run(ctx) {
    await ctx.react('⚡');

    const latency  = getLatency(ctx);
    const up       = shortUptime(Date.now() - startTime);
    const ram      = Math.round(process.memoryUsage().rss / 1024 / 1024);
    const platform = os.platform();

    const text =
      `> ⚡ *𝐀𝐑𝐒𝐋𝐀𝐍 𝐌𝐃* ⚡\n` +
      `> _𝐏𝐈𝐍𝐆𝟐_\n\n` +
      `> \`𝐒𝐩𝐞𝐞𝐝: ${bold(latency)} 𝐌𝐬\`\n` +
      `> \`𝐔𝐩𝐭𝐢𝐦𝐞: ${bold(up)}\`\n` +
      `> \`𝐌𝐞𝐦𝐨𝐫𝐲: ${bold(ram)} 𝐌𝐁\`\n` +
      `> \`𝐇𝐨𝐬𝐭: ${bold(platform)}\`\n\n` +
      `> *𝐒𝐭𝐚𝐭𝐮𝐬: 𝐎𝐧𝐥𝐢𝐧𝐞 & 𝐀𝐜𝐭𝐢𝐯𝐞* 💻\n` +
      `> 🔥 _𝐏𝐎𝐖𝐄𝐑𝐄𝐃 𝐁𝐘 𝐀𝐑𝐒𝐋𝐀𝐍_ 🔥`;

    await ctx.send({ text });
  },
};

// ═══════════════════════════════════════════════════════════════════
// 3. UPTIME — with view channel · 1-line
// ═══════════════════════════════════════════════════════════════════
export const uptime = {
  name: 'uptime',
  aliases: ['up'],
  async run(ctx) {
    await ctx.react('⏱️');

    const ms = Date.now() - startTime;
    const d  = Math.floor(ms / 86400000);
    const h  = Math.floor((ms % 86400000) / 3600000);
    const m  = Math.floor((ms % 3600000) / 60000);

    const timeStr = d > 0 ? `${d}𝗗 ${h}𝗛 ${m}𝗠` : `${h}𝗛 ${m}𝗠`;
    const text    = `> *𝗨𝗣: ${timeStr} | 𝗔𝗥𝗦𝗟𝗔𝗡 𝗠𝗗* 🤖`;

    await ctx.send({ text, contextInfo: getContextInfo() });
  },
};

// ═══════════════════════════════════════════════════════════════════
// 4. ALIVE — community.png + view channel
// ═══════════════════════════════════════════════════════════════════
export const alive = {
  name: 'alive',
  aliases: ['status'],
  async run(ctx) {
    await ctx.react('💚');
    const up = shortUptime(Date.now() - startTime);

    const caption =
      `> ⚡ 𝐀𝐑𝐒𝐋𝐀𝐍 𝐌𝐃 ⚡\n` +
      `> 𝘼𝙇𝙄𝙑𝙀 & 𝙊𝙉𝙇𝙄𝙉𝙀\n\n` +
      `> \`𝐍𝐚𝐦𝐞: 𝐀𝐑𝐒𝐋𝐀𝐍 𝐌𝐃\`\n` +
      `> \`𝐎𝐰𝐧𝐞𝐫: 𝐀𝐑𝐒𝐋𝐀𝐍 𝐓𝐄𝐂𝐇\`\n` +
      `> \`𝐕𝐞𝐫: 𝟒.𝟎\`\n` +
      `> \`𝐔𝐩𝐭𝐢𝐦𝐞: ${bold(up)}\`\n` +
      `> \`𝐒𝐭𝐚𝐭𝐮𝐬: 𝐎𝐧𝐥𝐢𝐧𝐞 💻\`\n\n` +
      `> 🔥 𝑷𝑶𝑾𝑬𝑹𝑬𝑫 𝑩𝒀 𝑨𝑹𝑺𝑳𝑨𝑵 🔥`;

    await sendImage(ctx, COMMUNITY_IMG, caption, true);
  },
};

// ═══════════════════════════════════════════════════════════════════
// 5. OWNER — owner.png + view channel
// ═══════════════════════════════════════════════════════════════════
export const owner = {
  name: 'owner',
  aliases: ['dev'],
  async run(ctx) {
    await ctx.react('👑');
    const num = CONFIG.OWNER_NUMBER;

    const caption =
      `> 👑 𝐀𝐑𝐒𝐋𝐀𝐍 𝐌𝐃 👑\n` +
      `> 𝘿𝙀𝙑𝙀𝙇𝙊𝙋𝙀𝙍\n\n` +
      `> \`𝐍𝐚𝐦𝐞: 𝐀𝐑𝐒𝐋𝐀𝐍 𝐓𝐄𝐂𝐇\`\n` +
      `> \`𝐍𝐮𝐦𝐛𝐞𝐫: +${num}\`\n` +
      `> \`𝐑𝐨𝐥𝐞: 𝐁𝐨𝐭 𝐀𝐫𝐜𝐡𝐢𝐭𝐞𝐜𝐭\`\n` +
      `> \`𝐂𝐡𝐚𝐭: wa.me/${num}\`\n\n` +
      `> 🔥 𝑷𝑶𝑾𝑬𝑹𝑬𝑫 𝑩𝒀 𝑨𝑹𝑺𝑳𝑨𝑵 🔥`;

    await sendImage(ctx, OWNER_IMG, caption, true);
  },
};

// ═══════════════════════════════════════════════════════════════════
// 6. SABA — no view channel
// ═══════════════════════════════════════════════════════════════════
export const saba = {
  name: 'saba',
  aliases: ['cute', 'she'],
  async run(ctx) {
    await ctx.react('❤️');
    const text =
      `> ❤️ *BROWNY*\n` +
      `> \n` +
      `> 🥺 \`SABA tum meri har khushi ho\`\n` +
      `> 👑 \`Tum meri Queen, meri duniya ho\`\n` +
      `> 💖 \`You are my EVERYTHING\`\n` +
      `> 💍 \`I LOVE YOU SO MUCH MERI BROWNY\`\n` +
      `> \n` +
      `> 🔥 *Always Yours*`;

    await ctx.send({ text });
  },
};

// ═══════════════════════════════════════════════════════════════════
// 7. ADMINBADGE — group member tag + Admin badge
// ═══════════════════════════════════════════════════════════════════
const proto = Baileys.proto;
const BADGE_LABEL = String(CONFIG.BOT_NAME || 'ARSLAN MDX').slice(0, 30);
const BADGE_COOLDOWN_MS = 10 * 1000;
const badgeCooldowns = new Map();

const badgeShortErr = (e) => String(e?.message || e).slice(0, 200);

async function setBadgeNative(sock, jid, label, on) {
  if (typeof sock.updateMemberLabel !== 'function') {
    return { ok: false, reason: 'updateMemberLabel not available' };
  }
  try {
    await sock.updateMemberLabel(jid, label, { showAdminBadge: on });
    return { ok: true, mode: 'native-object' };
  } catch {
    try {
      await sock.updateMemberLabel(jid, label, on);
      return { ok: true, mode: 'native-boolean' };
    } catch (e2) {
      return { ok: false, reason: badgeShortErr(e2) };
    }
  }
}

async function setBadgeLegacy(sock, jid, label, on) {
  const origEncode = proto?.MemberLabel?.encode;
  if (typeof origEncode !== 'function') {
    return { ok: false, reason: 'proto.MemberLabel.encode missing' };
  }
  let patched = false;
  try {
    if (origEncode.toString().indexOf('showAdminBadge') < 0) {
      proto.MemberLabel.encode = function (m, w) {
        w = origEncode(m, w);
        if (m && typeof m.showAdminBadge === 'boolean') w.uint32(24).bool(m.showAdminBadge);
        return w;
      };
      patched = true;
    }
    await sock.relayMessage(jid, {
      protocolMessage: {
        type: 30,
        memberLabel: {
          label: String(label || '').slice(0, 30),
          labelTimestamp: Math.floor(Date.now() / 1000),
          showAdminBadge: !!on,
        },
      },
    }, {
      additionalNodes: [{
        tag: 'meta',
        attrs: { tag_reason: 'user_update', appdata: 'member_tag' },
        content: undefined,
      }],
    });
    return { ok: true, mode: patched ? 'legacy-patched' : 'legacy-native' };
  } catch (e) {
    return { ok: false, reason: badgeShortErr(e) };
  } finally {
    if (patched) proto.MemberLabel.encode = origEncode;
  }
}

export const adminbadge = {
  name: 'adminbadge',
  aliases: ['badge', 'adminlabel'],
  groupOnly: true,
  async run(ctx) {
    const arg = (ctx.args[0] || 'on').toLowerCase();
    if (!['on', 'off'].includes(arg)) {
      return ctx.reply('> ⚠️ Usage: `.adminbadge on | off`');
    }
    const on = arg === 'on';
    if (!ctx.isGroup) {
      return ctx.reply('> ❌ Yeh command sirf groups mein chalti hai.');
    }
    const cdKey = `${ctx.from}|${ctx.sender}`;
    const last = badgeCooldowns.get(cdKey) || 0;
    if (Date.now() - last < BADGE_COOLDOWN_MS) {
      const wait = Math.ceil((BADGE_COOLDOWN_MS - (Date.now() - last)) / 1000);
      return ctx.reply(`> ⏳ Wait *${wait}s* before retrying.`);
    }
    const label = on ? BADGE_LABEL : '';
    let res = await setBadgeNative(ctx.sock, ctx.from, label, on);
    let via = res.mode || 'native';
    if (!res.ok) {
      logger.warn(`[ADMINBADGE] Native failed (${res.reason}) — trying legacy`);
      res = await setBadgeLegacy(ctx.sock, ctx.from, label, on);
      via = res.mode || 'legacy';
    }
    if (!res.ok) {
      await ctx.react('❌');
      return ctx.reply(`> ❌ *Admin badge failed*\n> \`${res.reason}\``);
    }
    badgeCooldowns.set(cdKey, Date.now());
    await ctx.react(on ? '🎊' : '🛑');
    return ctx.reply(on
      ? `> 🎊 *Admin badge ON*\n> 🏷️ Tag: \`${BADGE_LABEL}\`\n> ⚙️ Mode: \`${via}\``
      : `> 🛑 *Admin badge OFF*\n> 🏷️ Tag removed.\n> ⚙️ Mode: \`${via}\``);
  },
};

// ═══════════════════════════════════════════════════════════════════
// 8. PILLS — Business vCard + interaction pills
// ═══════════════════════════════════════════════════════════════════
const generateWAMessageFromContent = Baileys.generateWAMessageFromContent;
const BIZ_NAME = CONFIG.BOT_NAME || 'ARSLAN MDX';
const PILL_TYPES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const PILLS_COOLDOWN_MS = 15 * 1000;
const pillsCooldowns = new Map();
const pillsShortErr = (e) => String(e?.message || e).slice(0, 200);

function buildVCard(botNum, name) {
  return [
    'BEGIN:VCARD',
    'VERSION:3.0',
    'N:;;;;',
    'FN:' + name,
    'item1.TEL;waid=' + botNum + ':+' + botNum,
    'item1.X-ABLabel:Ponsel',
    'X-WA-BIZ-DESCRIPTION:' + name,
    'X-WA-BIZ-NAME:' + name,
    'END:VCARD',
  ].join('\n');
}

function encodePills(bizJid) {
  const v = (n) => {
    const a = [];
    let x = n;
    do {
      let b = x % 128;
      x = Math.floor(x / 128);
      if (x) b |= 128;
      a.push(b);
    } while (x);
    return Buffer.from(a);
  };
  const f = (n, b) => Buffer.concat([v(n * 8 + 2), v(b.length), b]);
  const t = (n, x) => f(n, Buffer.from(x));
  const e = (n, x) => Buffer.concat([v(n * 8), v(x)]);
  const pill = (x) => f(2, e(1, x));
  return Buffer.concat([
    t(1, bizJid),
    ...PILL_TYPES.map(pill),
    e(3, 2),
  ]);
}

async function sendBusinessCard(sock, target, bizJid, botNum, name) {
  const vcard = buildVCard(botNum, name);
  const userJid = sock.user?.id || `${botNum}@s.whatsapp.net`;
  const nativeAvailable = !!(proto?.ContextInfo?.fields?.businessInteractionPills);

  if (nativeAvailable) {
    const gen = generateWAMessageFromContent(target, {
      contactMessage: {
        displayName: name,
        vcard,
        contextInfo: {
          businessInteractionPills: {
            businessJid: bizJid,
            entryPoint: 2,
            pills: PILL_TYPES.map((pillType) => ({ pillType })),
          },
        },
      },
    }, { userJid });
    await sock.relayMessage(target, gen.message, { messageId: gen.key.id });
    return { ok: true, mode: 'native' };
  }

  const origEncode = proto?.ContextInfo?.encode;
  if (typeof origEncode !== 'function') {
    return { ok: false, reason: 'proto.ContextInfo.encode missing' };
  }
  const pillsBuf = encodePills(bizJid);
  proto.ContextInfo.encode = function (m2, w) {
    w = origEncode.call(this, m2, w);
    w.uint32(78 * 8 + 2).bytes(pillsBuf);
    return w;
  };
  try {
    const gen = generateWAMessageFromContent(target, {
      contactMessage: { displayName: name, vcard, contextInfo: {} },
    }, { userJid });
    await sock.relayMessage(target, gen.message, { messageId: gen.key.id });
    return { ok: true, mode: 'legacy-manual' };
  } catch (e) {
    return { ok: false, reason: pillsShortErr(e) };
  } finally {
    proto.ContextInfo.encode = origEncode;
  }
}

export const pills = {
  name: 'pills',
  aliases: ['bizcard', 'business'],
  ownerOnly: true,
  async run(ctx) {
    const cdKey = `${ctx.from}|${ctx.sender}`;
    const last = pillsCooldowns.get(cdKey) || 0;
    if (Date.now() - last < PILLS_COOLDOWN_MS) {
      const wait = Math.ceil((PILLS_COOLDOWN_MS - (Date.now() - last)) / 1000);
      return ctx.reply(`> ⏳ Wait *${wait}s* before retrying.`);
    }
    const botNum = String(ctx.sock.user?.id || '').split(':')[0].split('@')[0];
    if (!botNum) {
      await ctx.react('❌');
      return ctx.reply('> ❌ Bot number not available.');
    }
    let target;
    if (ctx.isGroup) {
      target = ctx.senderPn || ctx.msg.key.participantAlt || ctx.msg.key.participant;
      if (!target || target.endsWith('@g.us')) {
        await ctx.react('❌');
        return ctx.reply('> ❌ Could not determine your DM. Try again from DM.');
      }
    } else {
      target = ctx.from;
    }
    const res = await sendBusinessCard(ctx.sock, target, `${botNum}@s.whatsapp.net`, botNum, BIZ_NAME);
    if (!res.ok) {
      await ctx.react('❌');
      return ctx.reply(`> ❌ *Business card failed*\n> \`${res.reason}\``);
    }
    pillsCooldowns.set(cdKey, Date.now());
    await ctx.react('💼');
    if (ctx.isGroup) {
      return ctx.reply(
        `> 💼 *Business card sent to your DM*\n` +
        `> 📱 Open DM, tap the contact → pills dikhengi.\n` +
        `> ⚙️ Mode: \`${res.mode}\``
      );
    }
  },
};