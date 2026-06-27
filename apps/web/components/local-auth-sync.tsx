'use client';

import { useEffect } from 'react';
import { useAppStore } from '@/lib/store';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

export function LocalAuthSync() {
  const setUser = useAppStore((s) => s.setUser);

  useEffect(() => {
    let cancelled = false;

    async function syncLocalUser() {
      try {
        const res = await fetch(`${API_URL}/api/v1/auth/me`);
        if (!res.ok) throw new Error('Failed to fetch local user');
        const { data } = await res.json();

        if (!cancelled) {
          setUser({
            id: data.id,
            name: data.name,
            email: data.email,
            role: data.role,
            orgId: data.orgId,
            orgName: data.orgName,
          });
        }
      } catch (err) {
        console.error('[LocalAuthSync] Failed to sync local user:', err);
      }
    }

    syncLocalUser();

    return () => {
      cancelled = true;
    };
  }, [setUser]);

  return null;
}
