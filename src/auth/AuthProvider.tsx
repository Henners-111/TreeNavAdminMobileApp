import { createContext, useContext, useEffect, useMemo, useState } from "react";

import { apiLogin } from "@/src/api/client";
import { clearAccessToken, getAccessToken, setAccessToken } from "@/src/lib/secureStore";

type AuthContextValue = {
  token: string | null;
  isHydrating: boolean;
  isSigningIn: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [isHydrating, setIsHydrating] = useState(true);
  const [isSigningIn, setIsSigningIn] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const t = await getAccessToken();
        if (!alive) return;
        setToken(t);
      } finally {
        if (alive) setIsHydrating(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      token,
      isHydrating,
      isSigningIn,
      async signIn(email: string, password: string) {
        setIsSigningIn(true);
        try {
          const resp = await apiLogin(email, password);
          await setAccessToken(resp.access_token);
          setToken(resp.access_token);
        } finally {
          setIsSigningIn(false);
        }
      },
      async signOut() {
        await clearAccessToken();
        setToken(null);
      },
    }),
    [isHydrating, isSigningIn, token]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}


