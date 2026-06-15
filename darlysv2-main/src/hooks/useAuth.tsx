import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from "react";
import { api, getToken, setToken } from "@/lib/api";

export type AuthUser = { id: string; email: string; display_name?: string };

interface AuthContextType {
  user: AuthUser | null;
  session: { access_token: string; user: AuthUser } | null;
  isAdmin: boolean;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: { message: string } | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [session, setSession] = useState<{ access_token: string; user: AuthUser } | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  const refreshSession = useCallback(async () => {
    if (!getToken()) {
      setUser(null);
      setSession(null);
      setIsAdmin(false);
      setLoading(false);
      return;
    }
    const { data, error } = await api.me();
    // Only clear token if it's a 401 (Unauthorized) error
    if (error?.message === "Unauthorized" || error?.message === "Invalid token") {
      setToken(null);
      setUser(null);
      setSession(null);
      setIsAdmin(false);
    } else if (data) {
      setUser(data.user);
      setSession(data.session);
      setIsAdmin(data.isAdmin);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const signIn = async (email: string, password: string) => {
    const { data, error } = await api.login(email, password);
    if (error || !data) return { error: error || { message: "Login failed" } };
    setToken(data.token);
    setUser(data.session.user);
    setSession(data.session);
    const me = await api.me();
    setIsAdmin(!!me.data?.isAdmin);
    return { error: null };
  };

  const signOut = async () => {
    await api.logout();
    setToken(null);
    setUser(null);
    setSession(null);
    setIsAdmin(false);
  };

  return (
    <AuthContext.Provider value={{ user, session, isAdmin, loading, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
};
