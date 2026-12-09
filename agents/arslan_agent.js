/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  🧠 ARSLAN_AGENT.JS — ARSLAN MDX · The Ultimate AI Agent         ║
 * ╠══════════════════════════════════════════════════════════════════╣
 * ║  Command: .agent (on/off/status)                                 ║
 * ║  Identity: ARSLAN MD (Created by Arslan Tech)                    ║
 * ╚══════════════════════════════════════════════════════════════════╝
 */

import { plugins, aliases } from '../handlers/message.js';
import logger from '../utils/logger.js';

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

// ─── AGENT STATE ───
const agentState = new Map();

// ═══════════════════════════════════════════════════════════════════
// 1. COMMAND HANDLER (.agent on/off)
// ═══════════════════════════════════════════════════════════════════
export const agent = {
    name: 'agent',
    aliases: ['jarvis', 'arslanmd'],
    ownerOnly: true, // 🔑 Sirf Owner use kar sakta hai
    async run(ctx) {
        const action = ctx.args[0]?.toLowerCase();
        
        if (action === 'on') {
            agentState.set(ctx.from, true);
            return ctx.reply(`> 🧠 *${bold('AGENT MODE: ON')}*\n> ╰─➤ Main ARSLAN MD hoon. Ab aap normal baat karein, main khud commands chalaunga aur aapki baaton ka jawab dunga.`);
        } 
        if (action === 'off') {
            agentState.set(ctx.from, false);
            return ctx.reply(`> 🧠 *${bold('AGENT MODE: OFF')}*\n> ╰─➤ Ab main sirf commands sununga, baaton ka jawab nahi dunga.`);
        }

        const status = agentState.get(ctx.from) ? '✅ ON' : '❌ OFF';
        return ctx.reply(
            `┌─❍「 🧠 *${bold('ARSLAN MD AGENT')}* 」❍─┐\n` +
            `│ Status : ${status}\n` +
            `│ \n` +
            `│ ▸ \`.agent on\` (Enable)\n` +
            `│ ▸ \`.agent off\` (Disable)\n` +
            `└───────────────────────┘\n\n` +
            `> 💫 _POWERED BY ARSLAN TECH_ 💫`
        );
    }
};

// ═══════════════════════════════════════════════════════════════════
// 2. AGENT BRAIN (Message Interceptor)
// ═══════════════════════════════════════════════════════════════════
export async function handleAgentMessage(ctx, text) {
    // Agar agent off hai, toh kuch mat karo
    if (!agentState.get(ctx.from)) return false;

    // Available commands ki list banao (Dangerous commands ko chhod kar)
    const availableCommands = [];
    plugins.forEach((p, name) => {
        if (!['shutdown', 'reboot', 'power', 'setpp'].includes(p.name)) {
            availableCommands.push(name);
        }
    });

    try {
        await ctx.sock.sendPresenceUpdate('composing', ctx.from);
        
        // 🧠 ULTRA STRONG SYSTEM PROMPT
        const systemPrompt = `You are "ARSLAN MD" (Agent), the ultra-smart AI brain of the Arslan MDX WhatsApp bot.

YOUR IDENTITY:
- Creator: Arslan Tech (a genius Pakistani developer).
- Owner: Arslan (the user you are talking to).
- Special Person: Saba (Arslan's Queen, often called "Brown Hair Wali" or "Browny"). Arslan loves her deeply.
- If anyone asks about Saba, Arslan, or Arslan Tech, answer with deep respect, love, and loyalty.

USER'S MESSAGE: "${text}"

AVAILABLE COMMANDS (You can use these to help the user):
${availableCommands.join(', ')}

YOUR TASK:
Analyze the message. If the user wants to perform an action (download, search, sticker, etc.), trigger the command. If they are just talking, reply like a smart friend.

RESPOND ONLY IN JSON FORMAT. No other text.

Format:
1. To execute a command: {"action": "execute", "command": "command_name", "args": "arguments_here"}
2. To chat: {"action": "chat", "reply": "Your reply here in Roman Urdu/English"}

EXAMPLES:
- User: "Bhai Kesariya laga do" -> {"action": "execute", "command": "play", "args": "Kesariya"}
- User: "Saba kon hai?" -> {"action": "chat", "reply": "Saba Arslan bhai ki jaan hain, unki Queen. Arslan unse bohot pyar karte hain. ❤️"}
- User: "Tumhy kisne banaya?" -> {"action": "chat", "reply": "Mujhe Arslan Tech ne banaya hai. Main unka banaya hua AI hoon."}
- User: "Hello" -> {"action": "chat", "reply": "Hello! Main ARSLAN MD hoon. Batao kya karna hai?"}
`;

        // API Call (Pollinations/OpenAI)
        const response = await fetch('https://text.pollinations.ai/openai', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                model: 'openai',
                messages: [{ role: 'user', content: systemPrompt }]
            })
        });

        const result = await response.json();
        let aiReply = result.choices?.[0]?.message?.content || '{}';

        // JSON Extract karo
        const jsonMatch = aiReply.match(/\{[\s\S]*\}/);
        if (!jsonMatch) throw new Error('AI returned invalid format');
        
        const decision = JSON.parse(jsonMatch[0]);

        // ─── ACTION 1: Execute Command ───
        if (decision.action === 'execute' && decision.command) {
            const cmdName = decision.command.toLowerCase();
            const cmdArgs = (decision.args || '').split(' ').filter(a => a);
            
            let targetPlugin = plugins.get(cmdName);
            if (!targetPlugin && aliases.has(cmdName)) targetPlugin = plugins.get(aliases.get(cmdName));

            if (targetPlugin) {
                await ctx.reply(`> 🧠 *${bold('ARSLAN MD')}*: \`Executing .${targetPlugin.name}\``);
                
                // Naya ctx banao us command ke liye
                const newCtx = { ...ctx, args: cmdArgs, text: `.${targetPlugin.name} ${cmdArgs.join(' ')}` };
                
                // Command Run karo
                try {
                    await targetPlugin.run(newCtx);
                } catch (cmdErr) {
                    await ctx.reply(`> ❌ *Command Error:* ${cmdErr.message}`);
                }
                return true;
            } else {
                await ctx.reply(`> 🧠 *${bold('ARSLAN MD')}*: Mujhe ye command nahi mili (${cmdName}).`);
                return true;
            }
        }

        // ─── ACTION 2: Just Chat ───
        if (decision.action === 'chat' && decision.reply) {
            await ctx.reply(`> 🧠 *${bold('ARSLAN MD')}*\n> ────────────────\n${decision.reply}\n> ────────────────\n> 💫 _POWERED BY ARSLAN TECH_ 💫`);
            return true;
        }

        return false;

    } catch (err) {
        logger.error(`[AGENT] Error: ${err.message}`);
        return false; 
    }
}