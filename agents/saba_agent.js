import { plugins, aliases, activeAgents } from '../handlers/message.js';
import logger from '../utils/logger.js';

const BOLD = { '0':'𝟎','1':'𝟏','2':'𝟐','3':'𝟑','4':'𝟒','5':'𝟓','6':'𝟔','7':'𝟕','8':'𝟖','9':'𝟗','A':'𝐀','B':'𝐁','C':'𝐂','D':'𝐃','E':'𝐄','F':'𝐅','G':'𝐆','H':'𝐇','I':'𝐈','J':'𝐉','K':'𝐊','L':'𝐋','M':'𝐌','N':'𝐍','O':'𝐎','P':'𝐏','Q':'𝐐','R':'𝐑','S':'𝐒','T':'𝐓','U':'𝐔','V':'𝐕','W':'𝐖','X':'𝐗','Y':'𝐘','Z':'𝐙','a':'𝐚','b':'𝐛','c':'𝐜','d':'𝐝','e':'𝐞','f':'𝐟','g':'𝐠','h':'𝐡','i':'𝐢','j':'𝐣','k':'𝐤','l':'𝐥','m':'𝐦','n':'𝐧','o':'𝐨','p':'𝐩','q':'𝐪','r':'𝐫','s':'𝐬','t':'𝐭','u':'𝐮','v':'𝐯','w':'𝐰','x':'𝐱','y':'𝐲','z':'𝐳' };
const bold = (s) => String(s).replace(/[0-9A-Za-z]/g, (c) => BOLD[c] || c);

// ═══════════════════════════════════════════════════════════════════
// 🌐 AI API (Dave Tech + Pollinations Fallback)
// ═══════════════════════════════════════════════════════════════════
const DAVE_AI_URL = 'https://obitotechapis.devs.surf/ai/chat';
const POLLINATIONS_URL = 'https://text.pollinations.ai/openai';

async function callAI(prompt) {
    try {
        const res = await fetch(`${DAVE_AI_URL}?prompt=${encodeURIComponent(prompt)}`, { timeout: 10000 });
        const data = await res.json();
        const text = data?.response || data?.result || data?.answer || data?.message;
        if (text) return text;
    } catch (e) { /* ignore */ }

    try {
        const res = await fetch(POLLINATIONS_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ model: 'openai', messages: [{ role: 'user', content: prompt }] })
        });
        const data = await res.json();
        const text = data?.choices?.[0]?.message?.content;
        if (text) return text;
    } catch (e) { /* ignore */ }

    throw new Error('AI servers are busy.');
}

// ═══════════════════════════════════════════════════════════════════
// 🛠️ COMMAND HANDLER
// ═══════════════════════════════════════════════════════════════════
export const sabaAgent = {
    name: 'saba',
    aliases: ['sabaagent', 'sabamd'],
    ownerOnly: true,
    async run(ctx) {
        const action = ctx.args[0]?.toLowerCase();
        
        if (action === 'on') {
            activeAgents.set(ctx.from, 'saba');
            return ctx.reply(`> 🧠 *${bold('SABA MD: ON')}*\n> ╰─➤ Hello Arslan! Main Saba MD hoon. Saba ne mujhe banaya hai. Batao kya karna hai? ❤️`);
        } 
        if (action === 'off') {
            activeAgents.delete(ctx.from);
            return ctx.reply(`> 🧠 *${bold('SABA MD: OFF')}*\n> ╰─➤ Theek hai Arslan, main chup ho jati hoon.`);
        }

        const status = activeAgents.get(ctx.from) === 'saba' ? '✅ ON' : '❌ OFF';
        return ctx.reply(
            `┌─❍「 🧠 *${bold('SABA MD AGENT')}* 」❍─┐\n` +
            `│ Status : ${status}\n` +
            `│ ▸ \`.saba on\` (Enable)\n` +
            `│ ▸ \`.saba off\` (Disable)\n` +
            `└───────────────────────┘\n\n` +
            `> 💫 _CREATED BY SABA ❤️_ 💫`
        );
    }
};

// ═══════════════════════════════════════════════════════════════════
// 🧠 AI BRAIN (Message Handler)
// ═══════════════════════════════════════════════════════════════════
export async function handleSabaAgentMessage(ctx, text) {
    const availableCommands = [];
    plugins.forEach((p, name) => {
        if (!['shutdown', 'reboot', 'power', 'setpp'].includes(p.name)) availableCommands.push(name);
    });

    try {
        await ctx.sock.sendPresenceUpdate('composing', ctx.from);

        const systemPrompt = `You are "SABA MD", an AI agent created by Saba (Arslan's Queen). User is Arslan.
LANGUAGE: Reply in English if user speaks English. Reply in Roman Urdu if user speaks Urdu.

USER MESSAGE: "${text}"
COMMANDS: ${availableCommands.join(', ')}

TASK:
1. If the user wants a command executed, reply EXACTLY:
[EXECUTE: command_name | arguments]

2. If the user is just chatting, reply normally in the user's language. DO NOT use brackets.

EXAMPLES:
- User: "Send me Kesariya" -> [EXECUTE: play | Kesariya]
- User: "Who are you?" -> I am SABA MD, a smart AI created by Saba to help you, Arslan. ❤️
- User: "Saba kesi hai?" -> Saba bilkul theek hain! Wo aapki IT Queen hain. 😉
`;

        const aiReply = await callAI(systemPrompt);
        if (!aiReply) return false;

        const match = aiReply.match(/\[EXECUTE:\s*([a-zA-Z0-9_]+)\s*\|\s*(.*?)\]/i);
        if (match) {
            const cmdName = match[1].toLowerCase();
            const cmdArgs = match[2].trim().split(' ').filter(a => a);
            let target = plugins.get(cmdName) || plugins.get(aliases.get(cmdName));

            if (target) {
                await ctx.reply(`> 🧠 *${bold('SABA MD')}*: \`Executing .${target.name}\``);
                const newCtx = { ...ctx, args: cmdArgs, text: `.${target.name} ${cmdArgs.join(' ')}` };
                try { await target.run(newCtx); } catch (e) { await ctx.reply(`> ❌ Error: ${e.message}`); }
                return true;
            }
        }

        await ctx.reply(`> 🧠 *${bold('SABA MD')}*\n> ────────────────\n${aiReply}\n> ────────────────\n> 💫 _CREATED BY SABA ❤️_ 💫`);
        return true;

    } catch (err) {
        logger.error(`[SABA AGENT] Error: ${err.message}`);
        return false;
    }
}