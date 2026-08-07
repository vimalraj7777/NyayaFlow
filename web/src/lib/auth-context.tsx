"use client";

import * as React from "react";
import type { Role, User } from "@/lib/types";
import { api } from "@/lib/api/client";

export interface Session {
  user: User;
  token: string;
}

const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK_API !== "false";
const PENDING_KEY = "nyayaflow.pending";

const DEFAULT_SESSION: Session = {
  token: "mock.jwt.token.nyayaflow",
  user: {
    id: "u_judge_01",
    name: "Ananya Sharma",
    email: "ananya.sharma@hc.delhi.gov.in",
    role: "JUDGE",
    title: "Justice — High Court of Delhi",
    phone: "+91 98765 43210",
    twoFactorEnabled: true,
    lastActiveAt: new Date().toISOString(),
    createdAt: "2021-04-12T00:00:00.000Z",
    status: "ACTIVE",
  },
};

const ROLE_USERS: Record<Role, User> = {
  SUPER_ADMIN: {
    id: "u_admin_00",
    name: "R. Nandakumar",
    email: "registrar@nyayaflow.in",
    role: "SUPER_ADMIN",
    title: "Registrar General",
    twoFactorEnabled: true,
    lastActiveAt: new Date().toISOString(),
    createdAt: "2020-01-05T00:00:00.000Z",
    status: "ACTIVE",
  },
  ADMIN: {
    id: "u_admin_01",
    name: "Priya Deshmukh",
    email: "priya.deshmukh@nyayaflow.in",
    role: "ADMIN",
    title: "Court Administrator",
    twoFactorEnabled: true,
    lastActiveAt: new Date().toISOString(),
    createdAt: "2021-08-19T00:00:00.000Z",
    status: "ACTIVE",
  },
  JUDGE: DEFAULT_SESSION.user,
  LAWYER: {
    id: "u_law_01",
    name: "Karan Mehta",
    email: "karan.mehta@mehtalegal.in",
    role: "LAWYER",
    title: "Senior Advocate — Mehta & Associates",
    phone: "+91 98100 22334",
    twoFactorEnabled: false,
    lastActiveAt: new Date().toISOString(),
    createdAt: "2022-02-14T00:00:00.000Z",
    status: "ACTIVE",
  },
  LITIGANT: {
    id: "u_lit_01",
    name: "Rajendra Prasad",
    email: "rajendra.prasad@gmail.com",
    role: "LITIGANT",
    title: "Petitioner — WP(C) 4521/2025",
    phone: "+91 99887 76655",
    twoFactorEnabled: true,
    lastActiveAt: new Date().toISOString(),
    createdAt: "2024-11-03T00:00:00.000Z",
    status: "ACTIVE",
  },
  STAFF: {
    id: "u_staff_01",
    name: "Neha Kapoor",
    email: "neha.kapoor@nyayaflow.in",
    role: "STAFF",
    title: "Registry Officer",
    twoFactorEnabled: false,
    lastActiveAt: new Date().toISOString(),
    createdAt: "2023-05-22T00:00:00.000Z",
    status: "ACTIVE",
  },
};

interface AuthContextValue {
  session: Session | null;
  hydrated: boolean;
  signIn: (email: string, password: string) => Promise<{ requiresOtp: boolean }>;
  signUp: (input: { name: string; email: string; organization: string; password: string; role: string }) => Promise<{ requiresOtp: boolean }>;
  completeLogin: () => boolean;
  signOut: () => void;
  switchRole: (role: Role) => void;
  updateUser: (patch: Partial<User>) => void;
}

const AuthContext = React.createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = React.useState<Session | null>(null);
  const [hydrated, setHydrated] = React.useState(false);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const raw = window.localStorage.getItem("nyayaflow.session");
    if (raw) {
      try {
        setSession(JSON.parse(raw) as Session);
      } catch {
        setSession(null);
      }
    }
    setHydrated(true);
  }, []);

  const signIn = React.useCallback(async (email: string, password: string) => {
    if (!USE_MOCK) {
      const res = await api.auth.login(email, password);
      if (res.requiresOtp) {
        window.localStorage.setItem(PENDING_KEY, JSON.stringify({ token: res.token, user: res.user }));
        return { requiresOtp: true };
      }
      const next: Session = { token: res.token, user: res.user };
      setSession(next);
      window.localStorage.setItem("nyayaflow.session", JSON.stringify(next));
      return { requiresOtp: false };
    }
    await new Promise((r) => setTimeout(r, 600));
    const role = detectRole(email);
    const next: Session = { token: "mock.jwt." + Math.random().toString(36).slice(2), user: ROLE_USERS[role] };
    setSession(next);
    window.localStorage.setItem("nyayaflow.session", JSON.stringify(next));
    return { requiresOtp: ROLE_USERS[role].twoFactorEnabled };
  }, []);

  const signUp = React.useCallback(async (input: { name: string; email: string; organization: string; password: string; role: string }) => {
    if (!USE_MOCK) {
      const res = await api.auth.signup(input);
      if (res.requiresOtp) {
        window.localStorage.setItem(PENDING_KEY, JSON.stringify({ token: res.token, user: res.user }));
        return { requiresOtp: true };
      }
      const next: Session = { token: res.token, user: res.user };
      setSession(next);
      window.localStorage.setItem("nyayaflow.session", JSON.stringify(next));
      return { requiresOtp: false };
    }
    await new Promise((r) => setTimeout(r, 600));
    const next: Session = { token: "mock.jwt." + Math.random().toString(36).slice(2), user: ROLE_USERS[input.role as Role] ?? ROLE_USERS.JUDGE };
    setSession(next);
    window.localStorage.setItem("nyayaflow.session", JSON.stringify(next));
    return { requiresOtp: next.user.twoFactorEnabled };
  }, []);

  const completeLogin = React.useCallback(() => {
    const raw = window.localStorage.getItem(PENDING_KEY);
    if (!raw) return false;
    try {
      const pending = JSON.parse(raw) as Session;
      setSession(pending);
      window.localStorage.setItem("nyayaflow.session", JSON.stringify(pending));
      window.localStorage.removeItem(PENDING_KEY);
      return true;
    } catch {
      window.localStorage.removeItem(PENDING_KEY);
      return false;
    }
  }, []);

  const signOut = React.useCallback(() => {
    setSession(null);
    window.localStorage.removeItem("nyayaflow.session");
  }, []);

  const switchRole = React.useCallback(
    (role: Role) => {
      setSession((prev) => {
        const next: Session = {
          token: prev?.token ?? "mock.jwt." + Math.random().toString(36).slice(2),
          user: ROLE_USERS[role],
        };
        window.localStorage.setItem("nyayaflow.session", JSON.stringify(next));
        return next;
      });
    },
    [],
  );

  const updateUser = React.useCallback((patch: Partial<User>) => {
    setSession((prev) => {
      if (!prev) return prev;
      const next = { ...prev, user: { ...prev.user, ...patch } };
      window.localStorage.setItem("nyayaflow.session", JSON.stringify(next));
      return next;
    });
  }, []);

  return (
    <AuthContext.Provider value={{ session, hydrated, signIn, signUp, completeLogin, signOut, switchRole, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

function detectRole(email: string): Role {
  const e = email.toLowerCase();
  if (e.includes("registrar") || e.includes("super")) return "SUPER_ADMIN";
  if (e.includes("admin")) return "ADMIN";
  if (e.includes("judge") || e.includes("justice")) return "JUDGE";
  if (e.includes("law") || e.includes("advocate")) return "LAWYER";
  if (e.includes("staff") || e.includes("registry")) return "STAFF";
  return "LITIGANT";
}

export function useAuth(): AuthContextValue {
  const ctx = React.useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

export { ROLE_USERS };
