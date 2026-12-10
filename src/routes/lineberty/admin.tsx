import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { TicketCard } from "@/components/ticket-card";
import { PHASE_LABEL, PHASES, useTicketSync, type Phase, type Ticket, useTickets } from "@/lib/tickets";
import { loginAdmin } from "@/lib/ticket-sync";

export const Route = createFileRoute("/lineberty/admin")({
  component: Admin,
  head: () => ({ meta: [{ title: "Admin tickets - entraînement" }] }),
});

const ACCESS = "lb-training-admin";

function Admin() {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState(false);
  useEffect(() => {
    setSession(sessionStorage.getItem(ACCESS) === "1");
    setReady(true);
  }, []);
  if (!ready) return <main className="lb min-h-screen bg-white" />;
  if (!session) return <Gate onOk={() => setSession(true)} />;
  return <Desk />;
}

function Gate({ onOk }: { onOk: () => void }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  return (
    <main className="lb mx-auto flex min-h-screen max-w-md flex-col justify-center bg-white px-6">
      <h1 className="text-center text-[28px] font-medium text-[#5511EF]">Admin tickets</h1>
      <p className="mt-3 text-center text-[15px] text-[#555]">Accès du propriétaire. Les changements apparaissent sur le profil connecté.</p>
      <form
        className="mt-8 space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          void loginAdmin({ data: { password } }).then((result) => {
            if (!result.ok) { setError("Mot de passe incorrect."); return; }
            sessionStorage.setItem(ACCESS, "1");
            onOk();
          });
        }}
      >
        <label className="block text-[14px]">Mot de passe
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 min-h-11 w-full border border-[#ddd] px-3" autoComplete="current-password" />
        </label>
        {error ? <p className="text-[14px] text-[#b00020]">{error}</p> : null}
        <button type="submit" className="min-h-11 w-full rounded-full bg-[#5511EF] text-white">Se connecter</button>
      </form>
    </main>
  );
}

function Desk() {
  useTicketSync();
  const tickets = useTickets((s) => s.tickets);
  const save = useTickets((s) => s.save);
  const add = useTickets((s) => s.add);
  const setPhase = useTickets((s) => s.setPhase);
  const follow = useTickets((s) => s.follow);
  const setStatus = useTickets((s) => s.setStatus);
  const remove = useTickets((s) => s.remove);
  return (
    <main className="lb min-h-screen bg-[#f6f6f6] pb-16">
      <header className="bg-[#5511EF] px-4 py-4 text-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between">
          <h1 className="text-[20px] font-medium text-white">Admin tickets</h1>
          <Link to="/lineberty/demo" className="text-[14px] underline">Voir le profil visiteur</Link>
        </div>
      </header>
      <div className="mx-auto max-w-3xl px-4">
        <button
          type="button"
          className="mt-4 min-h-11 rounded-full bg-[#5511EF] px-5 text-white"
          onClick={() => add({ number: "L000", place: "Disneyland Paris", queue: "Pin Trading 11/12", date: "11/12/2026", time: "09:30", phase: "blue" })}
        >
          Nouveau ticket
        </button>
        {tickets.map((ticket) => (
          <Editor key={ticket.key} ticket={ticket} onSave={save} onPhase={setPhase} onFollow={follow} onStatus={setStatus} onRemove={remove} />
        ))}
      </div>
    </main>
  );
}

function Editor({ ticket, onSave, onPhase, onFollow, onStatus, onRemove }: { ticket: Ticket; onSave: (t: Ticket) => void; onPhase: (key: string, phase: Phase) => void; onFollow: (key: string) => void; onStatus: (key: string, status: Ticket["status"]) => void; onRemove: (key: string) => void }) {
  const set = (patch: Partial<Ticket>) => onSave({ ...ticket, ...patch });
  return (
    <section className="mt-4 rounded-2xl bg-white p-4 shadow-sm">
      <p className="text-[14px] text-[#5511EF]">Propriétaire : ALBARET · albaret@gmail.com</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Field label="N° de ticket" value={ticket.number} onChange={(number) => set({ number })} />
        <Field label="File" value={ticket.queue} onChange={(queue) => set({ queue })} />
        <Field label="Lieu" value={ticket.place} onChange={(place) => set({ place })} />
        <Field label="Date" value={ticket.date} onChange={(date) => set({ date })} />
        <Field label="Heure" value={ticket.time} onChange={(time) => set({ time })} />
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {PHASES.map((phase) => (
          <button key={phase} type="button" className={`min-h-10 rounded-full px-3 text-[13px] ${ticket.phase === phase ? "bg-[#5511EF] text-white" : "bg-[#f2f2f2]"}`} onClick={() => onPhase(ticket.key, phase)}>
            {PHASE_LABEL[phase]}
          </button>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="min-h-10 rounded-full bg-[#2f6fed] px-4 text-[14px] text-white" onClick={() => onPhase(ticket.key, "valid")}>Valider le passage</button>
        <button type="button" className="min-h-10 rounded-full bg-[#eee] px-4 text-[14px]" onClick={() => onFollow(ticket.key)}>Suivre l’heure du rendez-vous</button>
        <button type="button" className="min-h-10 rounded-full bg-[#eee] px-4 text-[14px]" onClick={() => onStatus(ticket.key, ticket.status === "active" ? "history" : "active")}>
          {ticket.status === "active" ? "Mettre dans l’historique" : "Remettre en cours"}
        </button>
        <button type="button" className="min-h-10 rounded-full bg-[#b00020] px-4 text-[14px] text-white" onClick={() => onRemove(ticket.key)}>Supprimer</button>
      </div>
      <TicketCard ticket={ticket} />
    </section>
  );
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="block text-[13px] text-[#666]">{label}
      <input value={value} onChange={(e) => onChange(e.target.value)} className="mt-1 min-h-11 w-full border border-[#ddd] px-3 text-[16px] text-[#222]" />
    </label>
  );
}
