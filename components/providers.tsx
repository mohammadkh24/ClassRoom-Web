'use client';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { clearSession, User } from '@/lib/auth';
type AuthValue = { user: User | null; loading: boolean; refresh: () => Promise<void>; logout: () => void };
const AuthContext = createContext<AuthValue>({ user: null, loading: true, refresh: async () => {}, logout: () => {} });
export const useAuth = () => useContext(AuthContext);
export function Providers({ children }: { children: React.ReactNode }) {
 const [user, setUser] = useState<User | null>(null); const [loading, setLoading] = useState(true); const router = useRouter();
 const refresh = useCallback(async () => { try { const profile = await api.get('/auth/profile'); setUser(profile); localStorage.setItem('classroom_user', JSON.stringify(profile)); } catch { setUser(null); clearSession(); } finally { setLoading(false); } }, []);
 useEffect(() => { if (localStorage.getItem('classroom_token')) void refresh(); else setLoading(false); }, [refresh]);
 const logout = () => { clearSession(); setUser(null); router.push('/login'); };
 return <AuthContext.Provider value={{ user, loading, refresh, logout }}>{children}</AuthContext.Provider>;
}
