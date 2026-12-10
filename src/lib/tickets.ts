import { create } from "zustand";
import { useEffect } from "react";
import { pullTickets, pushTicketOp } from "@/lib/ticket-sync";

export const PHASES = ["blue", "teal", "green", "orange", "valid"] as const;
export type Phase = (typeof PHASES)[number];

export const PHASE_LABEL: Record<Phase, string> = {
  blue: "Obtenu (bleu, dort)",
  teal: "15 min avant (bleu canard, sourit)",
  green: "5 min avant (vert, sonne)",
  orange: "5 min après (orange, dort)",
  valid: "Validé (bleu, sonne puis sourit)",
};

export function phaseFromAppointment(date: string, time: string, now = Date.now()): Exclude<Phase, "valid"> {
  const [d, m, y] = date.split("/").map(Number);
  const [hh, mm] = (time || "00:00").split(":").map(Number);
  if (!y || !m || !d) return "blue";
  const appt = Date.UTC(y, m - 1, d, (hh || 0) - 1, mm || 0);
  const delta = appt - now;
  const min = 60_000;
  if (delta > 15 * min) return "blue";
  if (delta > 5 * min) return "teal";
  if (delta > -5 * min) return "green";
  return "orange";
}

export type Ticket = {
  key: string;
  number: string;
  place: string;
  queue: string;
  date: string;
  time: string;
  phase: Phase;
  status: "active" | "history";
  auto: boolean;
  phaseAt?: number;
  hold?: boolean;
  validatedAt?: number;
  owner?: string;
};

type Draft = Omit<Ticket, "key" | "status" | "auto" | "phaseAt">;

type State = {
  tickets: Ticket[];
  replace: (tickets: Ticket[]) => void;
  save: (ticket: Ticket) => void;
  add: (draft: Draft) => void;
  setPhase: (key: string, phase: Phase) => void;
  follow: (key: string) => void;
  setStatus: (key: string, status: Ticket["status"]) => void;
  setAuto: (key: string, auto: boolean) => void;
  remove: (key: string) => void;
};

const SEED: Ticket[] = [
  {
    key: "l074",
    number: "L074",
    place: "Disneyland Paris",
    queue: "Pin Trading 11/12",
    date: "11/12/2026",
    time: "09:30",
    phase: "blue",
    status: "active",
    auto: false,
    owner: "albaret",
  },
  {
    key: "t62",
    number: "62",
    place: "Disneyland Paris",
    queue: "Pin Trading 05/12",
    date: "05/12/2026",
    time: "09:27",
    phase: "green",
    status: "history",
    auto: false,
    owner: "albaret",
  },
];

let seen = 0;

function apply(result: { tickets: Ticket[]; rev: number }) {
  if (result.rev < seen) return;
  seen = result.rev;
  useTickets.setState({ tickets: result.tickets });
}

export const useTickets = create<State>()((set) => ({
  tickets: SEED,
  replace: (tickets) => set({ tickets }),
  save: (ticket) => {
    set((s) => ({ tickets: s.tickets.map((t) => (t.key === ticket.key ? ticket : t)) }));
    void pushTicketOp({ data: { type: "save", ticket } }).then(apply);
  },
  add: (draft) => {
    void pushTicketOp({ data: { type: "add", draft } }).then(apply);
  },
  setPhase: (key, phase) => {
    set((s) => ({
      tickets: s.tickets.map((t) =>
        t.key === key ? { ...t, phase, hold: true, auto: false, validatedAt: phase === "valid" ? Date.now() : undefined } : t,
      ),
    }));
    void pushTicketOp({ data: { type: "phase", key, phase } }).then(apply);
  },
  follow: (key) => {
    set((s) => ({
      tickets: s.tickets.map((t) => (t.key === key ? { ...t, hold: false, validatedAt: undefined, phase: phaseFromAppointment(t.date, t.time) } : t)),
    }));
    void pushTicketOp({ data: { type: "follow", key } }).then(apply);
  },
  setStatus: (key, status) => {
    set((s) => ({ tickets: s.tickets.map((t) => (t.key === key ? { ...t, status } : t)) }));
    void pushTicketOp({ data: { type: "status", key, status } }).then(apply);
  },
  setAuto: (key, auto) => {
    set((s) => ({ tickets: s.tickets.map((t) => (t.key === key ? { ...t, auto, status: auto ? "active" : t.status } : t)) }));
    void pushTicketOp({ data: { type: "auto", key, auto } }).then(apply);
  },
  remove: (key) => {
    set((s) => ({ tickets: s.tickets.filter((t) => t.key !== key) }));
    void pushTicketOp({ data: { type: "remove", key } }).then(apply);
  },
}));

export function useTicketSync() {
  const replace = useTickets((s) => s.replace);
  useEffect(() => {
    let stop = false;
    const pull = () => {
      void pullTickets()
        .then((result) => {
          if (stop || result.rev < seen) return;
          seen = result.rev;
          replace(result.tickets);
        })
        .catch(() => undefined);
    };
    pull();
    const id = window.setInterval(pull, 2000);
    return () => {
      stop = true;
      window.clearInterval(id);
    };
  }, [replace]);
}
