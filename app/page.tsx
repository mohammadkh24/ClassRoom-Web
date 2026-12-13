'use client';
import { useEffect } from 'react'; import { useRouter } from 'next/navigation'; import { useAuth } from '@/components/providers';
export default function Home() { const { user, loading } = useAuth(); const router = useRouter(); useEffect(() => { if (!loading) router.replace(user ? '/dashboard' : '/login'); }, [loading, user, router]); return <div className="grid min-h-screen place-items-center text-slate-400">در حال آماده‌سازی فضای کلاس‌روم…</div>; }
