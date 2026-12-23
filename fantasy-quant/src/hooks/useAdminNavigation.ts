'use client';

import { useEffect, useState } from 'react';

export interface AdminNavItem {
  title: string;
  href: string;
  badge: string;
  description: string;
}

interface AdminSessionState {
  isAdmin: boolean;
  adminNavItems: AdminNavItem[];
}

const DEFAULT_STATE: AdminSessionState = {
  isAdmin: false,
  adminNavItems: [],
};

let cachedSessionPromise: Promise<AdminSessionState> | null = null;
let cachedSessionResult: AdminSessionState | null = null;

async function fetchAdminSessionOnce(): Promise<AdminSessionState> {
  if (cachedSessionResult) {
    return cachedSessionResult;
  }
  if (!cachedSessionPromise) {
    cachedSessionPromise = fetch('/api/admin/session', {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
    })
      .then(async (res) => {
        if (!res.ok) return DEFAULT_STATE;
        const json = (await res.json()) as Partial<AdminSessionState>;
        const resolved: AdminSessionState = {
          isAdmin: Boolean(json.isAdmin),
          adminNavItems: Array.isArray(json.adminNavItems) ? json.adminNavItems : [],
        };
        cachedSessionResult = resolved;
        return resolved;
      })
      .catch(() => DEFAULT_STATE);
  }
  return cachedSessionPromise;
}

export function useAdminNavigation(): {
  isAdmin: boolean;
  adminNavItems: AdminNavItem[];
  isLoading: boolean;
} {
  const [state, setState] = useState<AdminSessionState>(
    cachedSessionResult ?? DEFAULT_STATE
  );
  const [isLoading, setIsLoading] = useState<boolean>(!cachedSessionResult);

  useEffect(() => {
    let active = true;
    fetchAdminSessionOnce().then((res) => {
      if (!active) return;
      setState(res);
      setIsLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  return {
    isAdmin: state.isAdmin,
    adminNavItems: state.adminNavItems,
    isLoading,
  };
}
