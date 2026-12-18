// Utilitats compartides
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
export const dateStr = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayStr = () => dateStr(new Date());
export const addDays = (s, n) => { const [y, m, d] = s.split('-').map(Number); return dateStr(new Date(y, m - 1, d + n)); };
export const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
export const parseTime = s => { const [h, m] = String(s || '').split(':').map(Number); return isNaN(h) ? null : h * 60 + (m || 0); };
export const uidGen = p => p + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export const app = { render: () => { }, toast: () => { }, alert: () => { } };
export const go = h => { if (location.hash === '#' + h) app.render(); else location.hash = h; };
