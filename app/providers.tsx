'use client';
import { Providers as AuthProviders } from '@/components/providers';
export default function Providers({ children }: { children: React.ReactNode }) { return <AuthProviders>{children}</AuthProviders>; }
