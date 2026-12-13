export type User = { id: string; name: string; email: string; role: string; avatar?: string | null };
export function saveSession(data: any) { if (typeof window === 'undefined') return; localStorage.setItem('classroom_token', data.accessToken); localStorage.setItem('classroom_user', JSON.stringify(data.user)); }
export function getUser(): User | null { if (typeof window === 'undefined') return null; try { const raw = localStorage.getItem('classroom_user'); return raw ? JSON.parse(raw) : null; } catch { return null; } }
export function clearSession() { if (typeof window !== 'undefined') { localStorage.removeItem('classroom_token'); localStorage.removeItem('classroom_user'); } }
