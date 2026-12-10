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
  return (
    <div className="mx-auto mt-4 w-[81%] max-w-[390px]">
      <article className="overflow-hidden rounded-2xl shadow-md">
        <div className="h-[300px] px-4 pt-5 pb-4 text-white" style={{ background: COLORS[ticket.phase] ?? COLORS.blue }}>
          <h2 className="text-center text-[26px] font-medium text-white">{ticket.place}</h2>
          <p className="mt-1 text-center text-[20px]">{ticket.queue}</p>
          <div className="mx-auto mt-3 h-px w-full bg-white/85" />
          <div className="flex h-[132px] items-center justify-center gap-3">
            <Bell mood={mood} />
            <div className="flex min-h-[104px] max-w-[180px] flex-1 flex-col items-center justify-center text-center text-[16px] leading-snug">
              <p className="min-h-[42px] flex items-center justify-center">{ticket.phase === "valid" ? (smiled ? "Merci d’avoir utilisé notre service" : "Passage en cours") : "Vous avez un rendez-vous"}</p>
              <p className="mt-2 text-[20px] leading-tight font-medium">{ticket.date}<br />{ticket.time}</p>
            </div>
          </div>
        </div>
        <div className="min-h-[276px] bg-white px-4 py-5 text-center text-[#222]">
          <p className="text-[18px] text-[#555]">Ticket N°</p>
          <p className="mt-1 text-[clamp(100px,32vw,140px)] leading-none font-medium tracking-tight">{ticket.number}</p>
        </div>
        {showCancel && onCancel ? (
          <button type="button" className="flex min-h-[52px] w-full items-center gap-2 border-t border-[#eee] bg-white px-[18px] text-left text-[15px] font-bold text-[#35118f]" onClick={onCancel}>
            <svg viewBox="0 0 24 24" className="h-[22px] w-[22px]" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 7h16M9 7V4h6v3m3 0-.8 13H6.8L6 7m4 3v7m4-7v7" /></svg>
            ANNULER
          </button>
        ) : null}
      </article>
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
