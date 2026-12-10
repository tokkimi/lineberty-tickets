import { mkdir, readFile, writeFile } from "node:fs/promises";
import type { Phase, Ticket } from "./tickets";

const PHASES: Phase[] = ["blue", "teal", "green", "orange", "valid"];

const legacy: Record<string, Phase> = { rdv: "blue", passage: "valid", merci: "valid" };

function asPhase(value: string): Phase {
  if ((PHASES as string[]).includes(value)) return value as Phase;
  return legacy[value] ?? "blue";
}

function phaseFromAppointment(date: string, time: string, now: number): Phase {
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

const file = "/workspace/data/tickets.json";

const seed: Ticket[] = [
  { key: "l074", number: "L074", place: "Disneyland Paris", queue: "Pin Trading 11/12", date: "11/12/2026", time: "09:30", phase: "blue", status: "active", auto: false, hold: false, owner: "albaret", phaseAt: Date.now() },
  { key: "t62", number: "62", place: "Disneyland Paris", queue: "Pin Trading 05/12", date: "05/12/2026", time: "09:27", phase: "green", status: "history", auto: false, owner: "albaret", phaseAt: Date.now() },
];

export type TicketOp =
  | { type: "save"; ticket: Ticket }
  | { type: "add"; draft: Omit<Ticket, "key" | "status" | "auto" | "phaseAt"> }
  | { type: "phase"; key: string; phase: Phase }
  | { type: "follow"; key: string }
  | { type: "status"; key: string; status: Ticket["status"] }
  | { type: "auto"; key: string; auto: boolean }
  | { type: "remove"; key: string };

async function load(): Promise<Ticket[]> {
  try {
    const raw = await readFile(file, "utf8");
    const data = JSON.parse(raw) as Ticket[];
    return Array.isArray(data) ? data.map((t) => ({ ...t, phase: asPhase(String(t.phase)) })) : seed;
  } catch {
    return seed;
  }
}

async function store(tickets: Ticket[]) {
  await mkdir("/workspace/data", { recursive: true });
  await writeFile(file, JSON.stringify(tickets));
}

function tick(tickets: Ticket[]) {
  const now = Date.now();
  let changed = false;
  const next = tickets.map((t) => {
    if (t.status !== "active" || t.hold || t.validatedAt || t.phase === "valid") return t;
    const phase = phaseFromAppointment(t.date, t.time, now);
    if (phase === t.phase) return t;
    changed = true;
    return { ...t, phase, phaseAt: now };
  });
  return { tickets: next, changed };
}

let rev = 1;

export async function readTickets() {
  const current = await load();
  const { tickets, changed } = tick(current);
  if (changed) {
    rev += 1;
    await store(tickets);
  }
  return { tickets, rev };
}

export async function applyOp(op: TicketOp) {
  const current = (await readTickets()).tickets.slice();
  const now = Date.now();
  let tickets = current;
  if (op.type === "save") tickets = current.map((t) => (t.key === op.ticket.key ? { ...op.ticket, phaseAt: now } : t));
  if (op.type === "add") tickets = [{ ...op.draft, owner: op.draft.owner ?? "albaret", key: `t${now}`, status: "active" as const, auto: true, phaseAt: now }, ...current];
  if (op.type === "phase") {
    tickets = current.map((t) =>
      t.key === op.key
        ? { ...t, phase: op.phase, hold: true, auto: false, validatedAt: op.phase === "valid" ? now : undefined, phaseAt: now }
        : t,
    );
  }
  if (op.type === "follow") {
    tickets = current.map((t) =>
      t.key === op.key ? { ...t, hold: false, validatedAt: undefined, auto: false, phase: phaseFromAppointment(t.date, t.time, now), phaseAt: now } : t,
    );
  }
  if (op.type === "status") tickets = current.map((t) => (t.key === op.key ? { ...t, status: op.status, auto: op.status === "active" ? t.auto : false, phaseAt: now } : t));
  if (op.type === "auto") tickets = current.map((t) => (t.key === op.key ? { ...t, auto: op.auto, status: op.auto ? "active" as const : t.status, phaseAt: now } : t));
  if (op.type === "remove") tickets = current.filter((t) => t.key !== op.key);
  rev += 1;
  await store(tickets);
  return { tickets, rev };
}
