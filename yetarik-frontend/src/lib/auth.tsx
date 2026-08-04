import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, clearToken, getToken, setToken, type ApiUser } from "./api";

type AuthContextValue = {
  user: ApiUser | null;
  token: string | null;
  booting: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (fullName: string, email: string, password: string) => Promise<boolean>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<ApiUser | null>(null);
  const [token, setTokenState] = useState<string | null>(null);
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    const existing = getToken();
    if (!existing) {
      setBooting(false);
      return;
    }
    setTokenState(existing);
    api
      .me()
      .then((u) => setUser(u))
      .catch(() => {
        clearToken();
        setTokenState(null);
      })
      .finally(() => setBooting(false));
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.login({ email, password });
    if (!res?.accessToken) throw new Error("No access token returned by the server.");
    setToken(res.accessToken);
    setTokenState(res.accessToken);
    const profile = res.user ?? (await api.me().catch(() => null));
    setUser(profile ?? { email });
  }, []);

  const signup = useCallback(
    async (fullName: string, email: string, password: string) => {
      const res = await api.signup({ fullName, email, password });
      if (res?.accessToken) {
        setToken(res.accessToken);
        setTokenState(res.accessToken);
        const profile = res.user ?? (await api.me().catch(() => null));
        setUser(profile ?? { email, fullName });
        return true;
      }
      return false;
    },
    [],
  );

  const logout = useCallback(() => {
    clearToken();
    setTokenState(null);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, token, booting, login, signup, logout }),
    [user, token, booting, login, signup, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

export function displayName(user: ApiUser | null) {
  if (!user) return "Guest";
  return user.fullName || user.name || user.email?.split("@")[0] || "Guest";
}
