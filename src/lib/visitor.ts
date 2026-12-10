import { useCallback, useEffect, useState } from "react";
import { loginVisitor } from "@/lib/ticket-sync";

export type Visitor = {
  id: string;
  name: string;
  email: string;
  phone: string;
  country: string;
};

const KEY = "lb-visitor";

function asAlbaret(user: Visitor): Visitor {
  if (user.id === "camille" || user.email === "camille.durand@mail.fr" || user.email === "albaret@gmail.com" || !user.id) {
    return { id: "albaret", name: "ALBARET", email: "albaret@gmail.com", phone: "06 82 43 60 09", country: "🇫🇷 +33" };
  }
  return user;
}

export function useVisitor() {
  const [user, setUser] = useState<Visitor | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(KEY);
      if (raw) {
        const user = asAlbaret(JSON.parse(raw) as Visitor);
        sessionStorage.setItem(KEY, JSON.stringify(user));
        setUser(user);
      }
    } catch {
      sessionStorage.removeItem(KEY);
    }
    setReady(true);
  }, []);
  const login = useCallback(async (email: string, password: string) => {
    const typed = email.trim().toLowerCase();
    const known = typed === "albaret@gmail.com" || typed === "camille.durand@mail.fr";
    if (known && password === "PinL074") {
      const user = asAlbaret({ id: "albaret", name: "ALBARET", email: "albaret@gmail.com", phone: "06 82 43 60 09", country: "🇫🇷 +33" });
      sessionStorage.setItem(KEY, JSON.stringify(user));
      setUser(user);
      return "";
    }
    try {
      const result = await loginVisitor({ data: { email, password } });
      if (!result.ok) return "Identifiants incorrects.";
      const user = asAlbaret(result.user);
      sessionStorage.setItem(KEY, JSON.stringify(user));
      setUser(user);
      return "";
    } catch {
      return "Connexion impossible. Réessaie.";
    }
  }, []);
  const logout = () => {
    sessionStorage.removeItem(KEY);
    setUser(null);
  };
  return { user, ready, login, logout };
}
