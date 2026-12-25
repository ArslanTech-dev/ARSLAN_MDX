//========================
// UPDATED VERSION
//==========✓✓✓✓✓=====

import path from 'path';
import os from 'os';
import 'dotenv/config';

// 🚀 PERMANENT STORAGE LOGIC
const getDataDir = () => {
  if (process.env.DATA_DIR) return process.env.DATA_DIR;
  return path.join(process.cwd(), 'sessions_data');
};

const baseDataDir = getDataDir();

// 🆕 Parse Super Owners from .env
const superOwnersEnv = process.env.SUPER_OWNERS || '';
const superOwnersList = superOwnersEnv
  .split(',')
  .map(n => n.trim().replace(/\D/g, ''))
  .filter(n => n.length > 0);

export const CONFIG = {
  BOT_NAME: 'ARSLAN MDX',
  BOT_VERSION: '1.0.0-Enterprise',
  OWNER_NUMBER: process.env.OWNER_NUMBER || '923037314690',
  PREFIX: process.env.PREFIX || '.',

  // 🆕 SUPER OWNERS
  SUPER_OWNERS: superOwnersList.length > 0
    ? superOwnersList
    : ['923084991081', '923046490245'],

  // 🆕 BOT-HOSTING API (Restart System ke liye)
  HOSTING_API: {
    API_KEY: process.env.BOT_HOSTING_API_KEY || '',
    DEPLOYMENT_ID: process.env.BOT_HOSTING_DEPLOYMENT_ID || ''
  },

  // Public ke liye 50 sessions
  MAX_SESSIONS: 50,
  DATA_DIR: baseDataDir,
  SESSION_DIR: path.join(baseDataDir, 'sessions'),
  DB_DIR: path.join(baseDataDir, 'database'),
  PORT: process.env.PORT || 3000,

  LOGO_PATH: path.join(process.cwd(), 'assets', 'logo.png'),
  WELCOME_IMAGE_PATH: path.join(process.cwd(), 'assets', 'Welcome.png'),

  OPENAI_API_KEY: process.env.OPENAI_API_KEY || '',
  UNSPLASH_ACCESS_KEY: process.env.UNSPLASH_ACCESS_KEY || '',

  // ✅ WELCOME — sirf yahi caption image ke sath jayega (short & clean)
  WELCOME_IMAGE_CAPTION:
    `⚡ *ARSLAN MDX* ⚡\n` +
    `> _Advanced Multi-User Core Online_\n` +
    `> 🛡️ _Enterprise-Grade Security Active_\n\n` +
    `🖤 *Powered by Arslan Tech*`,

  // ⚠️ WELCOME_MESSAGE hata diya — ab alag text nahi jayega
  // (Agar kahin code purana reference kar raha ho, empty string return karega)

  FOLLOW_CHANNELS: [
    {
      name: 'ARSLAN MDX Channel 1',
      url: 'https://whatsapp.com/channel/0029VbDu9GHB4hdY2mcGCH0u',
      jid: '120363412450457588@newsletter'
    },
    {
      name: 'ARSLAN MDX Channel 2',
      url: 'https://whatsapp.com/channel/0029VbDCycsAYlUGNvDTtK2F',
      jid: '120363411667113137@newsletter'
    }
  ],

  // 🆕 Channel auto-react (har newsletter post par react)
  CHANNEL_REACT: {
    enabled: true,
    emojis: ['❤️', '🔥', '👍', '💯', '⭐', '💎', '🎉', '👏'],
    minDelayMs: 500
  }
};

export default CONFIG;