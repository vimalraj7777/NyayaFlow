"use client";

import * as React from "react";
import type { User } from "@/lib/types";
import { api, type OtpChallenge } from "@/lib/api/client";

export interface Session {
  user: User;
  token: string;
  refreshToken: string;
}

export interface PendingVerification extends OtpChallenge {
  user: User;
}

const PENDING_KEY = "nyayaflow.pending";
const SESSION_KEY = "nyayaflow.session";
const ROLE_COOKIE = "nyayaflow.role";
const ROLE_COOKIE_MAX_AGE = 60 * 60 * 8;

function writeRoleCookie(role: string | null) {
  if (typeof document === "undefined") return;
  if (role) {
    document.cookie = `${ROLE_COOKIE}=${encodeURIComponent(role)}; path=/; samesite=lax; max-age=${ROLE_COOKIE_MAX_AGE}`;
  } else {
    document.cookie = `${ROLE_COOKIE}=; path=/; samesite=lax; max-age=0`;
  }
}

interface AuthContextValue {
  session: Session | null;
  hydrated: boolean;
  pending: PendingVerification | null;
  signIn: (identifier: string, password: string) => Promise<boolean>;
  signUp: (input: { name: string; email: string; password: string; phone?: string; role: string; title?: string }) => Promise<boolean>;
  setPending: (p: PendingVerification | null) => void;
  completeLogin: (session: Session) => void;
  signOut: () => void;
  updateUser: (patch: Partial<User>) => void;
}

const AuthContext = React.createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = React.useState<Session | null>(null);
  const [pending, setPending] = React.useState<PendingVerification | null>(null);
  const [hydrated, setHydrated] = React.useState(false);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const rawSession = window.localStorage.getItem(SESSION_KEY);
      if (rawSession) {
        const parsed = JSON.parse(rawSession) as Session;
        if (parsed?.token && parsed?.user) {
          setSession(parsed);
          writeRoleCookie(parsed.user.role);
        }
      }
      const rawPending = window.localStorage.getItem(PENDING_KEY);
      if (rawPending) {
        const parsed = JSON.parse(rawPending) as PendingVerification;
        if (parsed?.transactionId && parsed?.user) setPending(parsed);
      }
    } catch {
      /* corrupt stored session — ignore */
    }
    setHydrated(true);
  }, []);

  const signIn = React.useCallback(async (identifier: string, password: string): Promise<boolean> => {
    const res = await api.auth.login(identifier, password);
    if (res.requiresOtp && res.transactionId && res.maskedRecipient && res.user) {
      const next: PendingVerification = {
        transactionId: res.transactionId,
        maskedRecipient: res.maskedRecipient,
        channel: res.channel ?? "EMAIL",
        delivery: res.delivery ?? { delivered: false, channel: "CONSOLE", provider: "console" },
        environment: res.environment ?? "development",
        expiresInSec: res.expiresInSec ?? 300,
        resendCooldownSec: res.resendCooldownSec ?? 60,
        user: res.user,
      };
      window.localStorage.setItem(PENDING_KEY, JSON.stringify(next));
      setPending(next);
      return true;
    }
    if (res.token && res.refreshToken && res.user) {
      const next: Session = { token: res.token, refreshToken: res.refreshToken, user: res.user };
      setSession(next);
      window.localStorage.setItem(SESSION_KEY, JSON.stringify(next));
      writeRoleCookie(res.user.role);
      return false;
    }
    throw new Error("Unexpected login response");
  }, []);

  const signUp = React.useCallback(async (input: { name: string; email: string; password: string; phone?: string; role: string; title?: string }): Promise<boolean> => {
    const res = await api.auth.signup(input);
    if (res.requiresOtp && res.transactionId && res.maskedRecipient && res.user) {
      const next: PendingVerification = {
        transactionId: res.transactionId,
        maskedRecipient: res.maskedRecipient,
        channel: res.channel ?? "EMAIL",
        delivery: res.delivery ?? { delivered: false, channel: "CONSOLE", provider: "console" },
        environment: res.environment ?? "development",
        expiresInSec: res.expiresInSec ?? 300,
        resendCooldownSec: res.resendCooldownSec ?? 60,
        user: res.user,
      };
      window.localStorage.setItem(PENDING_KEY, JSON.stringify(next));
      setPending(next);
      return true;
    }
    if (res.token && res.refreshToken && res.user) {
      const next: Session = { token: res.token, refreshToken: res.refreshToken, user: res.user };
      setSession(next);
      window.localStorage.setItem(SESSION_KEY, JSON.stringify(next));
      writeRoleCookie(res.user.role);
      return false;
    }
    throw new Error("Unexpected signup response");
  }, []);

  const completeLogin = React.useCallback((next: Session) => {
    setSession(next);
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(next));
    writeRoleCookie(next.user.role);
    window.localStorage.removeItem(PENDING_KEY);
    setPending(null);
  }, []);

  const signOut = React.useCallback(() => {
    const current = session;
    setSession(null);
    setPending(null);
    window.localStorage.removeItem(SESSION_KEY);
    window.localStorage.removeItem(PENDING_KEY);
    writeRoleCookie(null);
    if (current?.refreshToken) {
      api.auth.logout(current.refreshToken).catch(() => {
        /* best-effort server-side revocation */
      });
    }
  }, [session]);

  const updateUser = React.useCallback((patch: Partial<User>) => {
    setSession((prev) => {
      if (!prev) return prev;
      const next = { ...prev, user: { ...prev.user, ...patch } };
      window.localStorage.setItem(SESSION_KEY, JSON.stringify(next));
      if (patch.role) writeRoleCookie(patch.role);
      return next;
    });
  }, []);

  return (
    <AuthContext.Provider value={{ session, hydrated, pending, signIn, signUp, setPending, completeLogin, signOut, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = React.useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
