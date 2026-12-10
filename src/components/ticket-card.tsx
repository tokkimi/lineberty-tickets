import { useEffect, useState } from "react";
import type { Phase, Ticket } from "@/lib/tickets";

const COLORS: Record<Phase, string> = {
  blue: "#4a14e0",
  teal: "#12ea9c",
  green: "#66ea36",
  orange: "#f08a06",
  valid: "#2a4ef0",
};

type Mood = "sleep" | "smile" | "ring";

export function TicketCard({ ticket, onCancel, onDelete }: { ticket: Ticket; onCancel?: () => void; onDelete?: () => void }) {
  const smiled = useValidatedSmile(ticket);
  const mood: Mood = ticket.phase === "green" || (ticket.phase === "valid" && !smiled) ? "ring" : ticket.phase === "teal" || smiled ? "smile" : "sleep";
  const showCancel = ticket.status === "active" && ticket.phase !== "valid";
  const dated = ticket.phase === "blue" || ticket.phase === "teal";
  return (
    <div className="mt-4">
      <article className="overflow-hidden rounded-2xl shadow-md">
        <div className="px-4 pt-6 pb-5 text-white" style={{ background: COLORS[ticket.phase] ?? COLORS.blue }}>
          <h2 className="text-center text-[26px] font-medium text-white">{ticket.place}</h2>
          <p className="mt-1 text-center text-[20px]">{ticket.queue}</p>
          <div className="mx-auto mt-4 h-px w-4/5 bg-white/85" />
          <div className="mt-4 flex items-center justify-center gap-3">
            <Bell mood={mood} />
            <div className="max-w-[180px] text-[16px] leading-snug">
              {dated ? (
                <>
                  <p>Vous avez un<br />rendez-vous</p>
                  <p className="mt-2 text-[20px] leading-tight font-medium">{ticket.date}<br />{ticket.time}</p>
                </>
              ) : null}
              {ticket.phase === "orange" ? <p>C’est votre tour,<br />rendez-vous...</p> : null}
              {ticket.phase === "green" ? (
                <p>C’est votre tour,<br />rendez-vous à la<br /><span className="mt-1 block font-medium">{ticket.queue}</span></p>
              ) : null}
              {ticket.phase === "valid" && !smiled ? <p>Passage en<br />cours</p> : null}
              {ticket.phase === "valid" && smiled ? <p>Merci d’avoir<br />utilisé notre<br />service</p> : null}
            </div>
          </div>
        </div>
        <div className="bg-white px-4 py-5 text-center text-[#222]">
          <p className="text-[18px] text-[#555]">Ticket N°</p>
          <p className="mt-1 text-[84px] leading-none font-medium tracking-tight">{ticket.number}</p>
        </div>
      </article>
      {showCancel && onCancel ? (
        <button type="button" className="mt-4 flex min-h-11 items-center gap-2 px-1 text-[15px] font-medium text-[#5511EF]" onClick={onCancel}>
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 7h16M9 7V5h6v2M7 7l1 13h8l1-13" /></svg>
          ANNULER
        </button>
      ) : null}
      {onDelete ? (
        <button type="button" className="mt-1 flex min-h-11 items-center gap-2 px-1 text-[15px] font-medium text-[#b00020]" onClick={onDelete}>
          Supprimer
        </button>
      ) : null}
    </div>
  );
}

function useValidatedSmile(ticket: Ticket) {
  const [smile, setSmile] = useState(false);
  useEffect(() => {
    if (ticket.phase !== "valid") {
      setSmile(false);
      return;
    }
    // Polling can deliver a fresh validation after the server's first second.
    // Replay recent validations locally, but open older tickets already smiling.
    const age = Date.now() - (ticket.validatedAt ?? 0);
    if (age > 5000) {
      setSmile(true);
      return;
    }
    setSmile(false);
    const id = window.setTimeout(() => setSmile(true), 1000);
    return () => window.clearTimeout(id);
  }, [ticket.phase, ticket.validatedAt, ticket.key]);
  return smile;
}

function Bell({ mood }: { mood: Mood }) {
  const smiling = mood === "smile" || mood === "ring";
  return (
    <span className={`relative block h-[72px] w-[72px] ${mood === "ring" ? "lb-ring" : ""} ${mood === "smile" ? "lb-talk" : ""}`} aria-hidden>
      {mood === "ring" ? <span className="lb-waves" /> : null}
      {mood === "sleep" ? <span className="lb-zzz">z</span> : null}
      <svg viewBox="0 0 64 64" className="h-[72px] w-[72px]">
        <ellipse cx="32" cy="54" rx="12" ry="2.2" fill="white" opacity="0.55" />
        <path d="M32 14a2 2 0 0 1 2 2v1.2a11 11 0 0 1 9 10.8V33l2.6 4.2H18.4L21 33v-5a11 11 0 0 1 9-10.8V16a2 2 0 0 1 2-2z" fill="none" stroke="white" strokeWidth="2.4" />
        <circle cx="32" cy="40.5" r="2.2" fill="white" />
        {smiling ? (
          <>
            <g className="face-smile">
              <path d="M25 28c.5 1.4 1.3 2 2.2 2s1.7-.6 2.2-2" fill="none" stroke="white" strokeWidth="1.7" strokeLinecap="round" />
              <path d="M34.6 28c.5 1.4 1.3 2 2.2 2s1.7-.6 2.2-2" fill="none" stroke="white" strokeWidth="1.7" strokeLinecap="round" />
              <path d="M27 34c1.5 2 3 2.8 5 2.8s3.5-.8 5-2.8" fill="none" stroke="white" strokeWidth="1.7" strokeLinecap="round" />
            </g>
            {mood === "smile" ? (
              <g className="face-oh">
                <path d="M25 28.5c.6 1.2 1.4 1.6 2.2 1.6s1.6-.4 2.2-1.6" fill="none" stroke="white" strokeWidth="1.7" strokeLinecap="round" />
                <path d="M34.6 28.5c.6 1.2 1.4 1.6 2.2 1.6s1.6-.4 2.2-1.6" fill="none" stroke="white" strokeWidth="1.7" strokeLinecap="round" />
                <ellipse cx="32" cy="35" rx="2.3" ry="2.8" fill="white" />
              </g>
            ) : null}
          </>
        ) : (
          <>
            <circle cx="26.5" cy="29.5" r="1.35" fill="white" />
            <circle cx="37.5" cy="29.5" r="1.35" fill="white" />
            <ellipse cx="32" cy="34.8" rx="1.5" ry="1.9" fill="white" />
          </>
        )}
      </svg>
    </span>
  );
}
