import { CONFIG } from '../config.js';

// Clean JID
export const cleanJid = (jid) => {
    if (!jid) return '';
    return jid.split(':')[0].split('@')[0];
};

// Check if Group
export const isGroup = (jid) => jid?.endsWith('@g.us');

// Check if Owner / Super Owner
export function isOwner(jid) {
    if (!jid) return false;
    const number = String(jid).split('@')[0].split(':')[0].replace(/\D/g, '');
    
    const mainOwner = String(CONFIG.OWNER_NUMBER || '').replace(/\D/g, '');
    const superOwners = (CONFIG.SUPER_OWNERS || []).map(n => String(n).replace(/\D/g, ''));

    return number === mainOwner || superOwners.includes(number);
}

// Get Sender JID
export const getSender = (msg) => {
    return msg.key.participant || msg.key.remoteJid;
};

// Extract Text from Message
export const extractText = (msg) => {
    if (!msg?.message) return '';
    const m = msg.message;
    let inner = m.ephemeralMessage?.message || m.viewOnceMessage?.message || m.viewOnceMessageV2?.message || m;
    return (
        inner.conversation ||
        inner.extendedTextMessage?.text ||
        inner.imageMessage?.caption ||
        inner.videoMessage?.caption ||
        inner.documentMessage?.caption ||
        ''
    );
};

// Format Time
export const nowTime = () => {
    const d = new Date();
    return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
};

// 🆕 FIX: Format Uptime (Missing Export)
export const formatUptime = (ms) => {
    const d = Math.floor(ms / 86400000);
    const h = Math.floor((ms % 86400000) / 3600000);
    const m = Math.floor((ms % 3600000) / 60000);
    const s = Math.floor((ms % 60000) / 1000);
    return `${d}d ${h}h ${m}m ${s}s`;
};