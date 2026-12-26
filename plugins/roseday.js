/**
 * 🌹 ROSEDAY.JS — ARSLAN MDX · Rose Day Quote
 * ═══════════════════════════════════════════════════════════════════
 * API   : princetechn (primary) + local fallback pool
 * Fixes : ESM, native fetch, timeout, result parsing, fallback, cooldown
 */

import logger from '../utils/logger.js';

// ═══════════════════════════════════════════════════════════════════
// ⚙️ CONFIG
// ═══════════════════════════════════════════════════════════════════
const API_URL = 'https://api.princetechn.com/api/fun/roseday?apikey=prince';
const TIMEOUT_MS = 15000;
const COOLDOWN_MS = 3000; // per-user spam protection
const FOOTER = '> ᴘᴏᴡᴇʀᴇᴅ ʙʏ 𝐒𝐀𝐁𝐀 𝐌𝐃࿐🌹';

// ─── Local fallback pool (API down ho to bhi kaam kare) ───
const FALLBACK_QUOTES = [
  '🌹 Ye gulaab tumhare liye — jiski khushboo tumhari muskaan jaisi hai.',
  '🌹 Tum wo phool ho jo meri zindagi ki virani mein khila hai.',
  '🌹 Duniya ke sab gulaab ek taraf, aur tumhari ek muskurahat ek taraf.',
  '🌹 Mohabbat kya hai? Tumhe dekh kar har roz naya gulaab khilta hai.',
  '🌹 Tumhari aankhon mein wo noor hai jo hazaron gulaabon mein bhi nahi.',
  '🌹 Ye gulab tumhare liye, meri taraf se — bas ek chhota sa tohfa.',
  '🌹 Tumhare bina bahar bhi khizaan lagti hai.',
  '🌹 Har gulaab ki ek kahani hai — meri kahani tum se shuru hoti hai.',
  '🌹 Tum wo khushbu ho jo meri saanson mein bas gayi hai.',
  '🌹 Gulaab bhi sharma jaye tumhari hansi dekh kar.',
];

// ═══════════════════════════════════════════════════════════════════
// ⏱️ COOLDOWN
// ═══════════════════════════════════════════════════════════════════
const cooldown = new Map();
function onCooldown(ctx) {
  const key = ctx.sender;
  const now = Date.now();
  if (now - (cooldown.get(key) || 0) < COOLDOWN_MS) return true;
  cooldown.set(key, now);
  if (cooldown.size > 500) cooldown.delete(cooldown.keys().next().value);
  return false;
}

// ═══════════════════════════════════════════════════════════════════
// 🎨 CAPTION BUILDER (ARSLAN MD → SABA MD theme)
// ═══════════════════════════════════════════════════════════════════
function buildCaption(quote) {
  return (
    `*╭─❍══ ⃟ ⃟ ⃟   𝘼𝙍𝙎𝙇𝘼𝙉 𝙈𝘿   ⃟ ⃟ ⃟══⊷❍*\n` +
    `\n` +
    `${quote}\n` +
    `\n` +
    `> ⚡  _ARSLAN MD_ ⚡\n` +
    `${FOOTER}`
  );
}

// ═══════════════════════════════════════════════════════════════════
// 🌐 FETCH WITH TIMEOUT (native fetch + AbortController)
// ═══════════════════════════════════════════════════════════════════
async function fetchRoseQuote() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const res = await fetch(API_URL, {
      signal: controller.signal,
      headers: { 'User-Agent': 'Mozilla/5.0' }
    });

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const json = await res.json();

    // 🔑 Result ko safely extract karo (string / object / array — sab handle)
    const result = json?.result;
    if (typeof result === 'string') return result;
    if (typeof result === 'object' && result !== null) {
      return result.quote || result.text || result.message || null;
    }
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// ═══════════════════════════════════════════════════════════════════
// 🌹 MAIN COMMAND
// ═══════════════════════════════════════════════════════════════════
export const roseday = {
  name: 'roseday',
  aliases: ['rose', 'roseday', 'gulab'],
  async run(ctx) {
    if (onCooldown(ctx)) return;

    try { await ctx.react('🌹'); } catch {}

    let quote = null;

    try {
      quote = await fetchRoseQuote();
      logger.info(`[ROSE] Fetched from API ✅`);
    } catch (err) {
      logger.warn(`[ROSE] API failed: ${err.message} — using fallback`);
    }

    // API fail ho to local fallback pool se uthao
    if (!quote) {
      quote = FALLBACK_QUOTES[Math.floor(Math.random() * FALLBACK_QUOTES.length)];
      logger.info(`[ROSE] Fallback quote used`);
    }

    await ctx.reply(buildCaption(quote));
    try { await ctx.react('✅'); } catch {}
  }
};