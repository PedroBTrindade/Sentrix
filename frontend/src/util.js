export const doorText = d => (d.open ? 'Aberta' : d.locked ? 'Fechada e trancada' : 'Fechada e destrancada');
export const fmtTime = iso => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
export const fmtDay = iso => new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
export const ICON = { danger: '🚨', warn: '⚠️', ok: '✅', info: 'ℹ️', tentativa: '✋', suspeita: '🕵️' };
export const LOW = 20;
