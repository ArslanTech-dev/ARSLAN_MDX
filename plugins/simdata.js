/**
 * ═══════════════════════════════════════════════════════════
 *  📊 SIMDATA.JS — ARSLAN MDX SIM Data Lookup
 *  ESM | ctx-based | Premium UI | wasifali API
 * ═══════════════════════════════════════════════════════════
 */

import axios from "axios";
import { logger } from "../utils/logger.js";

// ════════════════════════════════════════════════════════════
//  UI HELPERS
// ════════════════════════════════════════════════════════════
const D  = "─────────────────────";
const F  = `\n> 💫 _Powered By *ARSLAN MD* | ArslaTechs_ 💫`;

const usageUI = (prefix) =>
`> 📊 *SIM DATA LOOKUP*
> ${D}
> 📌 *Usage:*
> \`${prefix}simdata 3101234567\`
> \`${prefix}simdata 4120112345678\`
> ${D}
> • Mobile number (10-13 digits)
> • CNIC number (13 digits)
${F}`;

const errUI = (msg) =>
`> ❌ *Error*
> ${D}
> \`${msg}\`
${F}`;

const noDataUI = (num) =>
`> 📭 *No Records Found*
> ${D}
> Query: \`${num}\`
> Koi data nahi mila — number/CNIC check karo.
${F}`;

// Network emoji map
function netEmoji(network = "") {
  const n = network.toLowerCase();
  if (n.includes("jazz"))   return "🟠";
  if (n.includes("zong"))   return "🔴";
  if (n.includes("ufone"))  return "🟢";
  if (n.includes("telenor"))return "🔵";
  if (n.includes("warid"))  return "🟣";
  if (n.includes("ptcl"))   return "🟡";
  return "📶";
}

function formatCnic(c) {
  return c && c.length === 13
    ? c.replace(/(\d{5})(\d{7})(\d{1})/, "$1-$2-$3")
    : c;
}

function formatMobile(m) {
  return m && m.length === 11
    ? m.replace(/(\d{4})(\d{4})(\d{3})/, "$1-$2-$3")
    : m;
}

const NA_VALS = new Set(["N/A","NO","NO DATA","NO ADDRESS","NOT FOUND",
  "DATA NOT RECIEVED FROM NADRA","Unknown","",undefined,null]);
const isNA = (v) => NA_VALS.has(v);

function buildResult(query, records, total) {
  let out =
    `> 📊 *SIM DATA RESULT*\n` +
    `> ${D}\n` +
    `> 📱 *Query:* \`${query}\`\n` +
    `> 📊 *Total Records:* ${total}\n` +
    `> ${D}\n\n`;

  records.forEach((r, i) => {
    const name    = isNA(r.name)    ? "❌ Not Found" : r.name;
    const mobile  = isNA(r.mobile)  ? "❌ N/A"       : formatMobile(r.mobile);
    const cnic    = isNA(r.cnic)    ? "❌ N/A"       : formatCnic(r.cnic);
    const address = isNA(r.address) ? "❌ N/A"
      : r.address.length > 40 ? r.address.slice(0, 37) + "..." : r.address;
    const network = isNA(r.network) ? "❌ N/A"
      : `${netEmoji(r.network)} ${r.network}`;

    out +=
      `> 👤 *Record #${i + 1}*\n` +
      `> ${D}\n` +
      `> 👤 *Name:*    ${name}\n` +
      `> 📞 *Mobile:*  ${mobile}\n` +
      `> 🆔 *CNIC:*    ${cnic}\n` +
      `> 📍 *Address:* ${address}\n` +
      `> 📶 *Network:* ${network}\n` +
      `> ${D}\n\n`;
  });

  out += F;
  return out;
}

// ════════════════════════════════════════════════════════════
//  PLUGIN EXPORT
// ════════════════════════════════════════════════════════════
export const pluginName = {
  name: "simdata",
  aliases: ["sim", "simlookup", "siminfo"],

  async run(ctx) {
    const { prefix } = ctx;
    const raw = (ctx.args || []).join("").replace(/[\s\-+]/g, "");

    // no input
    if (!raw) {
      return ctx.reply(usageUI(prefix));
    }

    // validate — 10 to 13 digits
    if (!/^\d{10,13}$/.test(raw)) {
      return ctx.reply(
        `> ❌ *Invalid Format*\n> ${D}\n> 10-13 digits hone chahiye.\n> Mobile: \`3101234567\`\n> CNIC: \`4120112345678\`\n${F}`
      );
    }

    try {
      await ctx.react("🔄");

      const url = `https://wasifali.biz.id/public_apis/sim-info-api.php?search=${raw}`;
      logger.info(`[SIMDATA] ${url}`);

      const { data } = await axios.get(url, {
        timeout: 30000,
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
          "Accept": "application/json",
        },
      });

      if (!data?.success || !Array.isArray(data.records) || data.records.length === 0) {
        await ctx.react("❌");
        return ctx.reply(noDataUI(raw));
      }

      const result = buildResult(raw, data.records, data.count || data.records.length);
      await ctx.react("✅");
      await ctx.reply(result);
      logger.success(`[SIMDATA] ${raw} → ${data.records.length} records`);

    } catch (e) {
      logger.error(`[SIMDATA] ${e.message}`);
      await ctx.react("❌");

      let msg = e.message || "Something went wrong";
      if (e.code === "ECONNABORTED")          msg = "Request timeout — dobara try karo.";
      else if (e.response?.status === 404)    msg = "API not found.";
      else if (e.response?.status === 429)    msg = "Rate limited — thodi der baad try karo.";
      else if (e.message.includes("ENOTFOUND")) msg = "Internet connection nahi hai.";

      return ctx.reply(errUI(msg));
    }
  },
};
