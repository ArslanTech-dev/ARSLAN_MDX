/**
 * ═══════════════════════════════════════════════════════════════════
 * 🎲 FUN.JS — ARSLAN MDX · Fun / Games / Romance (Single File)
 * ═══════════════════════════════════════════════════════════════════
 * NOTE: slap / pat / cuddle anime2.js mein hain — yahan duplicate nahi.
 * ═══════════════════════════════════════════════════════════════════
 */

import logger from '../utils/logger.js';
import { cleanJid } from '../utils/helper.js';

// ═══════════════════════════════════════════════════════════════════
// 🎨 SHARED UI
// ═══════════════════════════════════════════════════════════════════
const FOOTER = '> ᴘᴏᴡᴇʀᴇᴅ ʙʏ 𝐒𝐀𝐁𝐀 𝐌𝐃࿐🌹';

const getRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function header(emoji, title) {
  return `╭─❍══ ⃟ ⃟ ⃟   ${emoji} ${title} ${emoji}   ⃟ ⃟ ⃟══⊷❍`;
}

function buildCard(emoji, title, lines) {
  const body = lines
    .map((l) => {
      if (l === '') return '│';
      return `│  ${String(l).replace(/\n/g, '\n│  ')}`;
    })
    .join('\n');
  return `${header(emoji, title)}\n│\n${body}\n│\n╰──────────────────────⊷❍\n\n${FOOTER}`;
}

// ═══════════════════════════════════════════════════════════════════
// 🎯 TARGET HELPER
// ═══════════════════════════════════════════════════════════════════
function getMentionTarget(ctx) {
  try {
    const m = ctx.msg?.message || {};
    const ci =
      m.extendedTextMessage?.contextInfo ||
      m.imageMessage?.contextInfo ||
      m.videoMessage?.contextInfo ||
      m.audioMessage?.contextInfo ||
      m.documentMessage?.contextInfo ||
      m.stickerMessage?.contextInfo;
    const mentioned = ci?.mentionedJid?.[0] || ci?.participant;
    if (mentioned) {
      return { jid: mentioned, num: cleanJid(mentioned), has: true };
    }
  } catch {}
  return { jid: ctx.sender, num: cleanJid(ctx.sender), has: false };
}

const senderNum = (ctx) => cleanJid(ctx.sender);
const prefixOf = (ctx) => ctx.prefix || '.';

// ═══════════════════════════════════════════════════════════════════
// 🎨 DETERMINISTIC HELPERS (same pair = same result)
// ═══════════════════════════════════════════════════════════════════
function hashStr(str) {
  let h = 7;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 1000003;
  return h;
}

function matchPercent(aJid, bJid) {
  const a = cleanJid(aJid);
  const b = cleanJid(bJid);
  const sorted = [a, b].sort().join('');
  return hashStr(sorted) % 101;
}

function progressBar(p) {
  const filled = Math.round((p / 100) * 10);
  return '█'.repeat(filled) + '░'.repeat(10 - filled);
}

// ═══════════════════════════════════════════════════════════════════
// 📚 CONTENT POOLS
// ═══════════════════════════════════════════════════════════════════

// ─── 💍 WIFE MODES ───
const WIFE_MODES = {
  '💕 Romantic': [
    `Tum meri jaan ho, meri duniya ho!`,
    `Tumhare bina meri zindagi adhoori hai!`,
    `Meri saari duain tumhare naam, meri har khushi tumhare saath!`,
    `Tum meri aadat, zaroorat, aur ibadat ho!`,
    `Tumse shuru, tum pe khatam — meri poori duniya tum ho!`,
  ],
  '👑 Queen': [
    `Meri biwi, meri rani, meri duniya — sab tum ho!`,
    `Tum meri Queen ho, tumhare bina mera kingdom adhoora!`,
    `Tumhari ek muskurahat pe main apni poori duniya vaar doon!`,
    `Meri taaj tumhare sar pe, meri duniya tumhare qadmon mein!`,
  ],
  '😏 Savage': [
    `Meri wife ho toh sirf meri ho — kisi aur ko dekhna bhi mana hai!`,
    `Tumhari har baat meri, tumhare har khwab mere — bas tum mere!`,
    `Mujhe koi farq nahi padta duniya kya kehti hai, tum meri ho!`,
    `Meri biwi, mera ghar, mera sab kuch — aur koi option nahi!`,
  ],
  '🥰 Sweet': [
    `Tumhari muskurahat meri sabse badi daulat hai!`,
    `Tum ho toh ghar ghar lagta hai, warna sirf makaan!`,
    `Tum meri sabse pyari aadat ho!`,
    `Tumhari hansi meri subah ki roshni hai!`,
    `Tum wo phool ho jo mere veerane mein khila hai!`,
  ],
  '🤲 Loyal': [
    `Meri har saans tumhare naam!`,
    `Tum wo ho jiske liye main har roz dua karta hoon!`,
    `Meri duniya, meri aakhirat — sab mein sirf tum!`,
    `Zindagi bhar saath dene ka wada, mera har din tumhara!`,
  ],
};

// ─── 💖 GIRLFRIEND MODES ───
const GIRLFRIEND_MODES = {
  '💕 Romantic': [
    `Tum meri girlfriend ho — bas yahi meri duniya ki sabse achi baat hai!`,
    `Tumhari yaad mein din guzarta hai, tumhari baat se raat!`,
    `Tumse milne ka mann karta hai, par tumhari yaad bhi kaafi hai!`,
    `Meri har subah tumse shuru, har shaam tum pe khatam!`,
  ],
  '🥰 Sweet': [
    `Tumhari smile meri sabse favourite notification hai!`,
    `Tumhari baaton mein ek apnapan hai jo kisi aur mein nahi!`,
    `Tum ho toh sab kuch acha lagta hai!`,
    `Tumhari ek "hmm" pe main poori duniya bhool jata hoon!`,
  ],
  '😘 Flirty': [
    `Kya aap Google hain? Kyunke aap mein woh sab kuch hai jo main dhoondh raha tha.`,
    `Agar aap ek candy hoti, toh main aapko chura leta!`,
    `Kya aapka naam WiFi hai? Kyunke aapke bina connection nahi ho raha!`,
    `Tumhari aankhon mein main apni poori duniya dekh raha hoon!`,
  ],
  '😏 Savage': [
    `Meri girlfriend ho toh "seen" bhi kar lo, par reply sirf mujhe dena!`,
    `Tumhe dekhne ka haq sirf mera hai — baqi sab "view only"!`,
    `Meri gf ho toh "busy" bhi mujhe batao, dusron ko nahi!`,
    `Tumhari smile pe sirf mera copyright hai! 😏`,
  ],
  '🎀 Cute': [
    `Tum meri sabse pyari aadat ho 🎀`,
    `Tumhari hansi meri favourite ringtone hai 🎵`,
    `Tum wo cute si wajah ho jo mujhe muskura deti hai 😊`,
    `Tumhare bina sab kuch boring lagta hai 🥺`,
  ],
};

// ─── 🌸 TRUTHS ───
const TRUTHS = {
  funny: [
    `Tumne aaj tak sabse weird kya khaya hai?`,
    `Tumhari sabse embarrassing ringtone kaunsi thi?`,
    `Tumne kabhi kisi ko 'seen' karke ignore kiya hai? Kaun tha?`,
    `Tumhare phone mein sabse zyada kis app ka time waste hota hai?`,
    `Tumne kabhi exam mein cheating ki hai? Pakde gaye?`,
    `Tumhari sabse bekaar skill kya hai?`,
  ],
  deep: [
    `Tumhare hisaab se zindagi ka sabse bada sach kya hai?`,
    `Kya tum khud se kabhi jhoot bolte ho?`,
    `Tumhe kis cheez ka sabse zyada darr lagta hai?`,
    `Tumhare liye khushi ka matlab kya hai?`,
    `Kya tum kisi cheez ka pachhtawa karte ho?`,
    `Tum khud ko 5 saal baad kahan dekhna chahte ho?`,
  ],
  romantic: [
    `Tumhe pyaar kaise hota hai — pehli nazar ya baaton se?`,
    `Tumhare liye perfect date kaisa hoga?`,
    `Tumne kabhi kisi ko 'I love you' bola hai? Kya hua tha?`,
    `Tumhara crush kaun hai? (Naam batao!)`,
    `Tumhe kis cheez se pyaar ho jata hai?`,
    `Tumhara idea of romance kya hai?`,
  ],
};

// ─── 😈 DARES ───
const DARES = {
  easy: [
    `Apne status pe 'Main busy hoon 😎' lagao 10 minute ke liye.`,
    `Kisi ko bhi 'Hi' bhejo aur unka reply screenshot lo.`,
    `Apne last chat ke last message ka screenshot bhejo.`,
    `Apne phone ka wallpaper 5 second ke liye dikhao.`,
    `Kisi friend ko 'tum aaj bohot acche lag rahe ho' bhejo.`,
    `Apni ringtone sunao.`,
  ],
  medium: [
    `Apne crush ko 'tumhari smile achi hai' bhejo.`,
    `Apni sabse purani photo dikhao.`,
    `Group mein koi funny joke sunao — sabko hasna hoga.`,
    `Apne phone ka battery percentage batao, 10% se kam ho to churhao.`,
    `Kisi ko call karke 30 second rhyme mein baat karo.`,
    `Apne group mein 'Good morning' bhejo, chahe raat ho.`,
  ],
  hard: [
    `Apne kisi friend ko call karke bina hashe 30 seconds baat karo.`,
    `Group mein apna sabse embarrassing moment share karo.`,
    `Apne status pe aaj ka song laga do.`,
    `Kisi ko 'I love you' bhejo aur 10 minute tak delete mat karo.`,
    `Apne phone se koi random photo bhejo.`,
    `Group mein ek shayari sunao.`,
  ],
};

// ─── 😂 JOKES ───
const JOKES = {
  dad: [
    `Why don't scientists trust atoms? Because they make up everything!`,
    `I told my wife she was drawing her eyebrows too high. She looked surprised.`,
    `Why did the scarecrow win an award? He was outstanding in his field.`,
    `Why don't skeletons fight each other? They don't have the guts.`,
    `What do you call a fake noodle? An impasta.`,
    `Why did the math book look so sad? Too many problems.`,
  ],
  programming: [
    `There are only 10 types of people: those who understand binary, and those who don't.`,
    `A SQL query walks into a bar, walks up to two tables and asks: "Can I join you?"`,
    `Why do programmers prefer dark mode? Because light attracts bugs!`,
    `I would tell you a UDP joke, but you might not get it.`,
    `Debugging: being the detective in a crime movie where you are also the murderer.`,
    `There are 2 hard things in computer science: cache invalidation, naming things, and off-by-one errors.`,
  ],
  pun: [
    `I'm reading a book about anti-gravity. It's impossible to put down.`,
    `I used to be a banker but I lost interest.`,
    `Time flies like an arrow; fruit flies like a banana.`,
    `The past, present, and future walk into a bar. It was tense.`,
    `I'm on a seafood diet. I see food and I eat it.`,
    `Why did the bicycle fall over? It was two-tired.`,
  ],
};

// ─── 🧠 FACTS ───
const FACTS = [
  `Honey never spoils — 3000-year-old honey was found still edible.`,
  `Octopuses have three hearts.`,
  `Bananas are berries, strawberries aren't.`,
  `A day on Venus is longer than its year.`,
  `Sharks existed before trees.`,
  `The Eiffel Tower can be 15 cm taller in summer.`,
  `A group of flamingos is called a "flamboyance".`,
  `Wombat poop is cube-shaped.`,
  `The human stomach lining renews every few days.`,
  `There are more possible chess games than atoms in the observable universe.`,
];

// ─── 🎱 8BALL ───
const EIGHT_BALL = [
  `Yes, definitely.`, `It is certain.`, `Without a doubt.`, `Most likely.`,
  `Ask again later.`, `Cannot predict now.`, `Don't count on it.`, `My reply is no.`,
  `Very doubtful.`, `Outlook good.`, `Outlook not so good.`, `Signs point to yes.`,
  `Better not tell you now.`, `Concentrate and ask again.`, `It is decidedly so.`,
  `Yes.`, `Reply hazy, try again.`, `My sources say no.`, `Yes — definitely.`, `Very likely.`,
];

// ─── 📜 SHAYARI ───
const SHAYARI = {
  love: [
    `Tumhari aankhon mein jo nasha hai,\nYeh nasha kabhi utarne na dena.`,
    `Muhabbat ka matlab sirf tumse hai,\nZindagi ka matlab sirf tumse hai.`,
    `Tumhare naam se shuru hoti hai meri subah,\nTumhari yaad se dhalti hai meri shaam.`,
    `Dil ne kaha dekho tumhe,\nAankhon ne kaha bas tum ho.`,
    `Tum ho toh lagta hai zindagi hai,\nWarna ye sirf saansein hain.`,
  ],
  sad: [
    `Kuch khwab adhure reh gaye,\nKuch rishte na poore reh gaye.`,
    `Tanha hoon main is duniya mein,\nBas teri yaad hai mere paas.`,
    `Dil tootta hai to awaaz nahi hoti,\nBas khamoshi reh jati hai.`,
    `Woh chale gaye apni raah,\nHum reh gaye unki yaad ke saath.`,
    `Aansu bhi poochte hain,\nKya hua tumhe?`,
  ],
  dosti: [
    `Dosti wo nahi jo har roz mile,\nDosti wo hai jo dil se mile.`,
    `Yaar wo hai jo bina bole samajh jaye,\nDosti wo hai jo har haal mein saath ho.`,
    `Zindagi mein kuch rishte khoon se nahi,\nDil se hote hain — woh dosti hai.`,
    `Sacha dost wo hai jo tumhare liye lad sake,\nBina kuch maange.`,
    `Dost kam hain par kamaal ke hain,\nBaki sab bas naam ke hain.`,
  ],
  attitude: [
    `Hum apni marzi ke baadshah hain,\nKisi ke mohtaj nahi.`,
    `Sher hoon main, akela hi kaafi hoon,\nJhunda saath chahiye kya?`,
    `Log mera naam lete hain,\nMain apni pehchaan banata hoon.`,
    `Mujhe dekhna hai to aankhein kholo,\nMain chhupa nahi.`,
    `Style wo nahi jo dikhaya jaye,\nStyle wo hai jo apne aap dikhe.`,
  ],
};

// ─── 😉 FLIRT / PICKUP LINES ───
const FLIRT_LINES = [
  `Kya aap Google hain? Kyunke aap mein woh sab kuch hai jo main dhoondh raha tha.`,
  `Agar aap ek candy hoti, toh main aapko chura leta.`,
  `Kya aapka naam WiFi hai? Kyunke aapke bina connection nahi ho raha.`,
  `Tumhari smile meri sabse favourite notification hai.`,
  `Kya aapne aaj ka mausam dekha? Main aapko dekh kar hi khush hoon.`,
  `Agar main aapko ek message bhej doon, kya aap reply karengi?`,
  `Tumhari aankhon mein main apni poori duniya dekh raha hoon.`,
  `Kya aap ek selfie bhej sakti hain? Mujhe apni khushi dobara dekhni hai.`,
  `Tum mere liye "Error 404" ho — mil nahi rahi.`,
  `Agar main aapko invite karun, toh kya aap chali aayengi?`,
];

// ─── 💍 PROPOSE ───
const PROPOSE_LINES = [
  `Tumhare bina meri duniya adhoori hai. Kya tum meri zindagi ka hissa banogi?`,
  `Main tumse pyar karta hoon. Kya tum meri girlfriend/wife banogi?`,
  `Tumhari ek muskurahat pe main apna sab kuch vaar doon. Kya tum meri banogi?`,
  `Tum meri aadat ho, zaroorat ho, aur meri duniya ho. Kya tum meri banogi?`,
  `Meri saari duayein tumhare naam hain. Kya tum meri banogi?`,
  `Tumhare bina kuch acha nahi lagta. Kya tum meri banogi?`,
];

// ─── 🌅 GM / 🌙 GN ───
const GM_LINES = [
  `Good morning! ☀️ Aaj ka din tumhare liye khushiyon se bhara ho.`,
  `Subah ki pehli roshni tumhari smile ho. Good morning! 🌅`,
  `Utho, muskurao, aur din ko apna banao. Good morning! ☕`,
  `Good morning! Aaj kuch acha hone wala hai, mujhe feel ho raha hai. 😊`,
  `Chai ki khushbu, dhoop ki roshni, aur tumhari yaad — good morning! ☕☀️`,
  `Good morning! Tumhari hansi se din shuru ho raha hai. 😄`,
];
const GN_LINES = [
  `Good night! 🌙 Sapno mein milte hain.`,
  `Raat ki khamoshi mein tumhari yaad hai. Good night! 🌙`,
  `Good night! Kal phir se ek naya din, nayi umeed.`,
  `Chandani raat hai, aur tumhari yaad. Good night! 💤`,
  `Good night! Neend achi ho, sapne acha ho.`,
  `So jao, kal phir muskuraana hai. Good night! 😴`,
];

// ─── 💔 SAD / 😎 ATTITUDE / 😳 CRUSH ───
const SAD_LINES = [
  `Kuch rishte na poore reh gaye, kuch khwab adhure reh gaye.`,
  `Dil tootta hai to awaaz nahi hoti, bas khamoshi reh jati hai.`,
  `Woh chale gaye apni raah, hum reh gaye unki yaad ke saath.`,
  `Aansu bhi poochte hain, kya hua tumhe?`,
  `Kuch baatein dil mein hi reh jati hain.`,
  `Mohabbat mein sab kuch milta hai, bas woh nahi jis se milta tha.`,
  `Zindagi mein sab kuch hai, bas woh nahi jo chahiye.`,
  `Tanha hoon main is duniya mein, bas teri yaad hai mere paas.`,
];
const ATTITUDE_LINES = [
  `Hum apni marzi ke baadshah hain, kisi ke mohtaj nahi.`,
  `Sher hoon main, akela hi kaafi hoon.`,
  `Log mera naam lete hain, main apni pehchaan banata hoon.`,
  `Mujhe dekhna hai to aankhein kholo, main chhupa nahi.`,
  `Style wo nahi jo dikhaya jaye, style wo hai jo apne aap dikhe.`,
  `Kisi ki copy nahi, apna style.`,
  `Main wo hoon jo main hoon, mujhe badalne ki zaroorat nahi.`,
  `Meri baat mein dum hai, warna main baat hi nahi karta.`,
];
const CRUSH_LINES = [
  `Tumhari smile dekh kar dil kehta hai — kuch toh hai.`,
  `Tumhe dekh kar lagta hai jaise sapna ho.`,
  `Kya tumhe pata hai tumhari aankhon mein kya hai?`,
  `Main tumse baat karna chahta hoon, par tumse milne ki himmat nahi.`,
  `Tumhari ek jhalak, aur poori duniya badal jati hai.`,
  `Tumse milne ka mann karta hai, par tumhari yaad bhi kaafi hai.`,
];

// ─── 💬 QUOTES ───
const QUOTES = [
  `Zindagi wo nahi jo hum chahte hain, wo hai jo hum banate hain.`,
  `Har mushkil ke baad ek naya din hota hai.`,
  `Khud pe bharosa rakho, duniya apne aap rasta degi.`,
  `Waqt se pehle aur naseeb se zyada kuch nahi milta.`,
  `Jo hota hai acha hota hai.`,
  `Zindagi mein sabse zaroori cheez hai — umeed.`,
  `Muskuraate raho, kyunke muskurahat sabse achi dawa hai.`,
  `Mehnat karo, phal zaroor milega.`,
  `Doosron ki raay se zyada apni soch pe bharosa karo.`,
  `Zindagi ek safar hai, manzil nahi.`,
];

// ─── 🤔 WOULD YOU RATHER ───
const WYR = [
  { a: `Be able to fly`, b: `Be invisible` },
  { a: `Never use social media again`, b: `Never eat your favorite food again` },
  { a: `Always be 10 minutes late`, b: `Always be 20 minutes early` },
  { a: `Have unlimited money`, b: `Have unlimited time` },
  { a: `Only listen to one song forever`, b: `Only watch one movie forever` },
  { a: `Live in the past`, b: `Live in the future` },
  { a: `Have no WiFi for a month`, b: `Have no phone for a month` },
  { a: `Always speak in rhymes`, b: `Always sing instead of speak` },
];

// ─── 🙈 NEVER HAVE I EVER ───
const NHIE = [
  `Never have I ever lied about my age.`,
  `Never have I ever pretended to be busy to avoid someone.`,
  `Never have I ever eaten something from someone else's plate without asking.`,
  `Never have I ever stalked someone's profile for hours.`,
  `Never have I ever sent a message to the wrong chat.`,
  `Never have I ever fallen asleep during a movie in the cinema.`,
  `Never have I ever ghosted someone.`,
  `Never have I ever sung loudly in the shower.`,
];

// ─── 🧩 RIDDLES ───
const RIDDLES = [
  { q: `Main jitna bada hota hoon, utna hi chhota dikhta hoon. Main kya hoon?`, a: `Shama (candle) — jalte jalte chhoti hoti hai.` },
  { q: `Aisa kya hai jo jitna kharch karo utna badhta hai?`, a: `Ilm (knowledge).` },
  { q: `Woh kya hai jo bina pair ke chalta hai, bina muh ke bolta hai?`, a: `Time (waqt) — ghadi ki sui.` },
  { q: `Aisa kya hai jo tootta hai par awaaz nahi karta?`, a: `Dil.` },
  { q: `Jitna share karo utna badhta hai — kya?`, a: `Khushi.` },
  { q: `Woh kya hai jo subah 4 pair, dopehar 2 pair, shaam 3 pair chalta hai?`, a: `Insaan (bachpan, jawani, budhapa).` },
  { q: `Aisa kya hai jo aap jitna dekhte ho utna kam hota hai?`, a: `Andhera (darkness) — roshni se.` },
  { q: `Bina muh ke bolta hai, bina kaan ke sunta hai — kya?`, a: `Echo (goonj).` },
];

// ═══════════════════════════════════════════════════════════════════
// 🏭 PARTNER COMMAND FACTORY (wife / girlfriend)
// ═══════════════════════════════════════════════════════════════════
function makePartnerCommand({ name, aliases, emoji, title, modes }) {
  return {
    name,
    aliases,
    async run(ctx) {
      try { await ctx.react(emoji); } catch {}

      const target = getMentionTarget(ctx);
      const sNum = senderNum(ctx);

      const mode = getRandom(Object.keys(modes));
      const line = getRandom(modes[mode]);

      const userBlock = target.has
        ? `│  👤 *From:*  @${sNum}\n│  💖 *To:*    @${target.num}\n`
        : `│  👤 *Me:*    @${sNum}\n`;

      const text =
        `${header(emoji, title)}\n│\n${userBlock}│\n` +
        `│  🌹 *Mode:*  ${mode}\n` +
        `│  ────────────────\n` +
        `│  💌 _${line}_\n│\n` +
        `╰──────────────────────⊷❍\n\n${FOOTER}`;

      const mentions = target.has ? [ctx.sender, target.jid] : [ctx.sender];
      await ctx.reply(text, { mentions });
      logger.info(`[${name.toUpperCase()}] ${sNum} → ${target.has ? target.num : 'self'} | ${mode}`);
    }
  };
}

// ═══════════════════════════════════════════════════════════════════
// 📦 COMMANDS
// ═══════════════════════════════════════════════════════════════════

// ─── 🌸 TRUTH ───
export const truth = {
  name: 'truth',
  aliases: ['t'],
  async run(ctx) {
    try { await ctx.react('🌸'); } catch {}
    const args = ctx.args || [];
    const cats = Object.keys(TRUTHS);
    const catArg = (args[0] || '').toLowerCase();

    let pool, catLabel;
    if (catArg && cats.includes(catArg)) {
      pool = TRUTHS[catArg];
      catLabel = catArg;
    } else if (catArg) {
      return ctx.reply(buildCard('🌸', 'TRUTH', [
        `❌ *Unknown category*`,
        `Available: ${cats.join(', ')}`,
        `Example: ${prefixOf(ctx)}truth funny`,
      ]));
    } else {
      pool = Object.values(TRUTHS).flat();
      catLabel = 'random';
    }

    const q = getRandom(pool);
    await ctx.reply(buildCard('🌸', 'TRUTH', [
      `🏷️ *Category:* ${catLabel}`,
      ``,
      `❓ _${q}_`,
    ]));
  }
};

// ─── 😈 DARE ───
export const dare = {
  name: 'dare',
  aliases: ['d'],
  async run(ctx) {
    try { await ctx.react('😈'); } catch {}
    const args = ctx.args || [];
    const cats = Object.keys(DARES);
    const catArg = (args[0] || '').toLowerCase();

    let pool, catLabel;
    if (catArg && cats.includes(catArg)) {
      pool = DARES[catArg];
      catLabel = catArg;
    } else if (catArg) {
      return ctx.reply(buildCard('😈', 'DARE', [
        `❌ *Unknown category*`,
        `Available: ${cats.join(', ')}`,
        `Example: ${prefixOf(ctx)}dare medium`,
      ]));
    } else {
      pool = Object.values(DARES).flat();
      catLabel = 'random';
    }

    const q = getRandom(pool);
    await ctx.reply(buildCard('😈', 'DARE', [
      `🏷️ *Category:* ${catLabel}`,
      ``,
      `🔥 _${q}_`,
    ]));
  }
};

// ─── 🎱 8BALL ───
export const eightball = {
  name: '8ball',
  aliases: ['8b'],
  async run(ctx) {
    const q = (ctx.args || []).join(' ').trim();
    if (!q) {
      return ctx.reply(buildCard('🎱', 'EIGHT BALL', [
        `❗ *Usage:*`,
        `${prefixOf(ctx)}8ball Will I be rich?`,
      ]));
    }
    try { await ctx.react('🎱'); } catch {}
    await ctx.reply(buildCard('🎱', 'EIGHT BALL', [
      `❓ *Q:* ${q}`,
      `🎱 *A:* ${getRandom(EIGHT_BALL)}`,
    ]));
  }
};

// ─── 😂 JOKE ───
export const joke = {
  name: 'joke',
  aliases: ['j'],
  async run(ctx) {
    try { await ctx.react('😂'); } catch {}
    const args = ctx.args || [];
    const cats = Object.keys(JOKES);
    const catArg = (args[0] || '').toLowerCase();

    let pool, catLabel;
    if (catArg && cats.includes(catArg)) {
      pool = JOKES[catArg];
      catLabel = catArg;
    } else if (catArg) {
      return ctx.reply(buildCard('😂', 'JOKE', [
        `❌ *Unknown category*`,
        `Available: ${cats.join(', ')}`,
        `Example: ${prefixOf(ctx)}joke programming`,
      ]));
    } else {
      pool = Object.values(JOKES).flat();
      catLabel = 'random';
    }

    await ctx.reply(buildCard('😂', 'JOKE', [
      `🏷️ *Category:* ${catLabel}`,
      ``,
      `🤣 _${getRandom(pool)}_`,
    ]));
  }
};

// ─── 🧠 FACT ───
export const fact = {
  name: 'fact',
  aliases: ['f'],
  async run(ctx) {
    try { await ctx.react('🧠'); } catch {}
    await ctx.reply(buildCard('🧠', 'FACT', [
      `💡 _${getRandom(FACTS)}_`,
    ]));
  }
};

// ─── 🎲 ROLL ───
export const roll = {
  name: 'roll',
  aliases: ['dice'],
  async run(ctx) {
    try { await ctx.react('🎲'); } catch {}
    const arg = ((ctx.args || [])[0] || '1d6').toLowerCase().trim();
    let count = 1, sides = 6;

    const m = arg.match(/^(\d*)d(\d+)$/);
    if (m) {
      count = parseInt(m[1] || '1', 10);
      sides = parseInt(m[2], 10);
    } else if (/^\d+$/.test(arg)) {
      sides = parseInt(arg, 10);
    } else {
      return ctx.reply(buildCard('🎲', 'ROLL', [
        `❗ *Usage:*`,
        `${prefixOf(ctx)}roll 1d6`,
        `${prefixOf(ctx)}roll 3d20`,
        `${prefixOf(ctx)}roll 100`,
      ]));
    }

    count = Math.min(Math.max(count, 1), 10);
    sides = Math.min(Math.max(sides, 2), 1000);

    const rolls = Array.from({ length: count }, () => Math.floor(Math.random() * sides) + 1);
    const total = rolls.reduce((a, b) => a + b, 0);

    const lines = [];
    if (count > 1) {
      lines.push(`🎲 *Rolls:* ${rolls.join(', ')}`);
      lines.push(`📊 *Total:* *${total}*`);
    } else {
      const face = sides === 6 ? ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'][rolls[0] - 1] : '🎲';
      lines.push(`🎲 *Rolled:* *${rolls[0]}* ${face}`);
    }

    await ctx.reply(buildCard('🎲', 'ROLL', lines));
  }
};

// ─── 💘 SHIP ───
export const ship = {
  name: 'ship',
  aliases: ['lovecalc'],
  async run(ctx) {
    const target = getMentionTarget(ctx);
    if (!target.has) {
      return ctx.reply(buildCard('💘', 'SHIP', [
        `❗ *Reply / mention someone!*`,
        `Example: ${prefixOf(ctx)}ship @user`,
      ]));
    }

    try { await ctx.react('💘'); } catch {}
    const pct = matchPercent(ctx.sender, target.jid);
    const comment =
      pct > 90 ? 'Soulmates! 💍' :
      pct > 70 ? 'Love is in the air! 💕' :
      pct > 50 ? 'Good match! 💖' :
      pct > 30 ? "Something's there 👀" :
      'Just friends 🤝';

    await ctx.reply(
      buildCard('💘', 'SHIP', [
        `👤 @${senderNum(ctx)}`,
        `💘 @${target.num}`,
        ``,
        `📊 *Match:* *${pct}%*`,
        `${progressBar(pct)}`,
        `✨ _${comment}_`,
      ]),
      { mentions: [ctx.sender, target.jid] }
    );
  }
};

// ─── 💍 WIFE ───
export const wife = makePartnerCommand({
  name: 'wife',
  aliases: ['biwi', 'merijaan', 'jaan'],
  emoji: '💍',
  title: '𝙒𝙄𝙁𝙀 𝙈𝙊𝙈𝙀𝙉𝙏',
  modes: WIFE_MODES,
});

// ─── 💖 GIRLFRIEND ───
export const girlfriend = makePartnerCommand({
  name: 'girlfriend',
  aliases: ['gf', 'merigf'],
  emoji: '💖',
  title: '𝙂𝙄𝙍𝙇𝙁𝙍𝙄𝙀𝙉𝘿 𝙈𝙊𝙈𝙀𝙉𝙏',
  modes: GIRLFRIEND_MODES,
});

// ─── 💗 LOVE METER ───
export const love = {
  name: 'love',
  aliases: ['lovemeter'],
  async run(ctx) {
    const target = getMentionTarget(ctx);
    if (!target.has) {
      return ctx.reply(buildCard('💗', 'LOVE METER', [
        `❗ *Reply / mention someone!*`,
        `Example: ${prefixOf(ctx)}love @user`,
      ]));
    }

    try { await ctx.react('💗'); } catch {}
    const pct = matchPercent(ctx.sender, target.jid);
    const comment =
      pct > 90 ? 'Soulmates! 💍' :
      pct > 70 ? 'Love is in the air! 💕' :
      pct > 50 ? 'Good match! 💖' :
      'Thoda aur pyar karo! 💔';

    await ctx.reply(
      buildCard('💗', 'LOVE METER', [
        `👤 @${senderNum(ctx)}`,
        `💗 @${target.num}`,
        ``,
        `📊 *Score:* *${pct}%*`,
        `${progressBar(pct)}`,
        `💬 _${comment}_`,
      ]),
      { mentions: [ctx.sender, target.jid] }
    );
  }
};

// ─── 📜 SHAYARI ───
export const shayari = {
  name: 'shayari',
  aliases: ['poetry'],
  async run(ctx) {
    try { await ctx.react('📜'); } catch {}
    const args = ctx.args || [];
    const cats = Object.keys(SHAYARI);
    const catArg = (args[0] || '').toLowerCase();

    let pool, catLabel;
    if (catArg && cats.includes(catArg)) {
      pool = SHAYARI[catArg];
      catLabel = catArg;
    } else if (catArg) {
      return ctx.reply(buildCard('📜', 'SHAYARI', [
        `❌ *Unknown category*`,
        `Available: ${cats.join(', ')}`,
        `Example: ${prefixOf(ctx)}shayari love`,
      ]));
    } else {
      pool = Object.values(SHAYARI).flat();
      catLabel = 'random';
    }

    await ctx.reply(buildCard('📜', 'SHAYARI', [
      `🏷️ *Category:* ${catLabel}`,
      ``,
      `📖 _${getRandom(pool)}_`,
    ]));
  }
};

// ─── 😉 FLIRT ───
export const flirt = {
  name: 'flirt',
  aliases: ['pickupline'],
  async run(ctx) {
    try { await ctx.react('😉'); } catch {}
    await ctx.reply(buildCard('😉', 'FLIRT', [
      `💬 _${getRandom(FLIRT_LINES)}_`,
    ]));
  }
};

// ─── 💑 COUPLE ───
export const couple = {
  name: 'couple',
  aliases: ['shipname'],
  async run(ctx) {
    const target = getMentionTarget(ctx);
    if (!target.has) {
      return ctx.reply(buildCard('💑', 'COUPLE', [
        `❗ *Reply / mention someone!*`,
        `Example: ${prefixOf(ctx)}couple @user`,
      ]));
    }

    try { await ctx.react('💑'); } catch {}
    const a = senderNum(ctx).slice(-4);
    const b = target.num.slice(-4);
    const tag = `#${a}❤${b}`;

    await ctx.reply(
      buildCard('💑', 'COUPLE', [
        `👤 @${senderNum(ctx)}`,
        `👤 @${target.num}`,
        ``,
        `💞 *Couple Name:* ${tag}`,
        `🔗 _Perfect match made in heaven!_`,
      ]),
      { mentions: [ctx.sender, target.jid] }
    );
  }
};

// ─── 🪙 COIN FLIP ───
export const coinflip = {
  name: 'coinflip',
  aliases: ['flip', 'coin'],
  async run(ctx) {
    try { await ctx.react('🪙'); } catch {}
    const result = Math.random() < 0.5 ? 'Heads' : 'Tails';
    const emoji = result === 'Heads' ? '🪙' : '🌑';
    await ctx.reply(buildCard('🪙', 'COIN FLIP', [
      `${emoji} *Result:* *${result}*`,
    ]));
  }
};

// ─── ✊ ROCK PAPER SCISSORS ───
export const rps = {
  name: 'rps',
  aliases: ['rockpaperscissors'],
  async run(ctx) {
    const arg = ((ctx.args || [])[0] || '').toLowerCase();
    const map = { r: 'rock', p: 'paper', s: 'scissors', rock: 'rock', paper: 'paper', scissors: 'scissors' };
    const player = map[arg];

    if (!player) {
      return ctx.reply(buildCard('✊', 'ROCK PAPER SCISSORS', [
        `❗ *Usage:*`,
        `${prefixOf(ctx)}rps rock`,
        `${prefixOf(ctx)}rps paper`,
        `${prefixOf(ctx)}rps scissors`,
      ]));
    }

    try { await ctx.react('✊'); } catch {}

    const choices = ['rock', 'paper', 'scissors'];
    const bot = getRandom(choices);
    const emoji = { rock: '✊', paper: '✋', scissors: '✌' };
    const beats = { rock: 'scissors', paper: 'rock', scissors: 'paper' };

    let result;
    if (player === bot) result = "It's a tie! 🤝";
    else if (beats[player] === bot) result = 'You win! 🎉';
    else result = 'Bot wins! 🤖';

    await ctx.reply(buildCard('✊', 'ROCK PAPER SCISSORS', [
      `👤 *You:*  ${emoji[player]} ${player}`,
      `🤖 *Bot:*  ${emoji[bot]} ${bot}`,
      ``,
      `🏆 *Result:* ${result}`,
    ]));
  }
};

// ─── ⭐ RATE ───
export const rate = {
  name: 'rate',
  aliases: ['rating'],
  async run(ctx) {
    const text = (ctx.args || []).join(' ').trim();
    if (!text) {
      return ctx.reply(buildCard('⭐', 'RATE', [
        `❗ *Usage:*`,
        `${prefixOf(ctx)}rate <something>`,
        `Example: ${prefixOf(ctx)}rate my sense of humor`,
      ]));
    }

    try { await ctx.react('⭐'); } catch {}
    const score = hashStr(text.toLowerCase()) % 11;
    const bar = '█'.repeat(score) + '░'.repeat(10 - score);

    await ctx.reply(buildCard('⭐', 'RATE', [
      `📝 *Text:* _${text}_`,
      ``,
      `⭐ *Rating:* *${score}/10*`,
      `${bar}`,
    ]));
  }
};

// ─── 🎯 CHOOSE ───
export const choose = {
  name: 'choose',
  aliases: ['pick'],
  async run(ctx) {
    const raw = (ctx.args || []).join(' ').trim();
    if (!raw) {
      return ctx.reply(buildCard('🎯', 'CHOOSE', [
        `❗ *Usage:*`,
        `${prefixOf(ctx)}choose pizza | burger | biryani`,
        `${prefixOf(ctx)}choose a, b, c`,
      ]));
    }

    try { await ctx.react('🎯'); } catch {}

    const options = raw
      .split(/\||,/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (options.length < 2) {
      return ctx.reply(buildCard('🎯', 'CHOOSE', [
        `❗ *Give at least 2 options*`,
        `Separate with "|" or ","`,
        `Example: ${prefixOf(ctx)}choose a | b | c`,
      ]));
    }

    const picked = getRandom(options);
    await ctx.reply(buildCard('🎯', 'CHOOSE', [
      `📋 *Options:* ${options.join(' | ')}`,
      ``,
      `✅ *Chosen:* *${picked}*`,
    ]));
  }
};

// ─── 💬 QUOTE ───
export const quote = {
  name: 'quote',
  aliases: ['q', 'wisdom'],
  async run(ctx) {
    try { await ctx.react('💬'); } catch {}
    await ctx.reply(buildCard('💬', 'QUOTE', [
      `✨ _${getRandom(QUOTES)}_`,
    ]));
  }
};

// ─── 🧩 RIDDLE ───
export const riddle = {
  name: 'riddle',
  aliases: ['puzzle'],
  async run(ctx) {
    try { await ctx.react('🧩'); } catch {}
    const r = getRandom(RIDDLES);

    const qMsg = await ctx.reply(buildCard('🧩', 'RIDDLE', [
      `❓ _${r.q}_`,
      ``,
      `⏳ _Answer 6 seconds mein..._`,
    ]));

    await sleep(6000);

    try {
      await ctx.send(
        { text: buildCard('💡', 'ANSWER', [`✅ _${r.a}_`]) },
        { quoted: qMsg }
      );
    } catch {
      await ctx.reply(buildCard('💡', 'ANSWER', [`✅ _${r.a}_`]));
    }
  }
};

// ─── 💍 PROPOSE ───
export const propose = {
  name: 'propose',
  aliases: ['proposal'],
  async run(ctx) {
    const target = getMentionTarget(ctx);
    try { await ctx.react('💍'); } catch {}

    const line = getRandom(PROPOSE_LINES);

    const lines = [];
    if (target.has) {
      lines.push(`👤 *From:* @${senderNum(ctx)}`);
      lines.push(`💖 *To:*   @${target.num}`);
      lines.push(``);
    }
    lines.push(`💍 _${line}_`);

    await ctx.reply(
      buildCard('💍', 'PROPOSE', lines),
      { mentions: target.has ? [ctx.sender, target.jid] : [ctx.sender] }
    );
  }
};

// ─── 🌅 GOOD MORNING ───
export const gm = {
  name: 'gm',
  aliases: ['goodmorning'],
  async run(ctx) {
    try { await ctx.react('🌅'); } catch {}
    await ctx.reply(buildCard('🌅', 'GOOD MORNING', [
      `☀️ _${getRandom(GM_LINES)}_`,
    ]));
  }
};

// ─── 🌙 GOOD NIGHT ───
export const gn = {
  name: 'gn',
  aliases: ['goodnight'],
  async run(ctx) {
    try { await ctx.react('🌙'); } catch {}
    await ctx.reply(buildCard('🌙', 'GOOD NIGHT', [
      `🌙 _${getRandom(GN_LINES)}_`,
    ]));
  }
};

// ─── 💔 SAD ───
export const sad = {
  name: 'sad',
  aliases: ['sadstatus'],
  async run(ctx) {
    try { await ctx.react('💔'); } catch {}
    await ctx.reply(buildCard('💔', 'SAD STATUS', [
      `💔 _${getRandom(SAD_LINES)}_`,
    ]));
  }
};

// ─── 😎 ATTITUDE ───
export const attitude = {
  name: 'attitude',
  aliases: ['attitudestatus'],
  async run(ctx) {
    try { await ctx.react('😎'); } catch {}
    await ctx.reply(buildCard('😎', 'ATTITUDE', [
      `😎 _${getRandom(ATTITUDE_LINES)}_`,
    ]));
  }
};

// ─── 😳 CRUSH ───
export const crush = {
  name: 'crush',
  aliases: ['crushconfession'],
  async run(ctx) {
    try { await ctx.react('😳'); } catch {}
    await ctx.reply(buildCard('😳', 'CRUSH CONFESSION', [
      `😳 _${getRandom(CRUSH_LINES)}_`,
    ]));
  }
};

// ─── 🤔 WOULD YOU RATHER ───
export const wyr = {
  name: 'wyr',
  aliases: ['wouldyourather'],
  async run(ctx) {
    try { await ctx.react('🤔'); } catch {}
    const w = getRandom(WYR);
    await ctx.reply(buildCard('🤔', 'WOULD YOU RATHER?', [
      `🅰️ ${w.a}`,
      `🅱️ ${w.b}`,
      ``,
      `_Reply with A or B_`,
    ]));
  }
};

// ─── 🙈 NEVER HAVE I EVER ───
export const nhie = {
  name: 'nhie',
  aliases: ['neverhaveiever'],
  async run(ctx) {
    try { await ctx.react('🙈'); } catch {}
    await ctx.reply(buildCard('🙈', 'NEVER HAVE I EVER', [
      `🙈 _${getRandom(NHIE)}_`,
    ]));
  }
};

// ─── 🎭 TRUTH OR DARE ───
export const tod = {
  name: 'tod',
  aliases: ['truthordare'],
  async run(ctx) {
    try { await ctx.react('🎭'); } catch {}
    const isTruth = Math.random() < 0.5;

    if (isTruth) {
      const q = getRandom(Object.values(TRUTHS).flat());
      await ctx.reply(buildCard('🌸', 'TRUTH', [
        `❓ _${q}_`,
      ]));
    } else {
      const q = getRandom(Object.values(DARES).flat());
      await ctx.reply(buildCard('😈', 'DARE', [
        `🔥 _${q}_`,
      ]));
    }
  }
};