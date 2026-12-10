import { useEffect, useState } from "react";
import type { Phase, Ticket } from "@/lib/tickets";

const COLORS: Record<Phase, string> = {
  blue: "#4b16e6",
  teal: "#08c9a0",
  green: "#61d12d",
  orange: "#f08b06",
  valid: "#2c52f2",
};

type Mood = "sleep" | "smile" | "ring";

export function TicketCard({ ticket, onCancel, onDelete }: { ticket: Ticket; onCancel?: () => void; onDelete?: () => void }) {
  const smiled = useValidatedSmile(ticket);
  const mood: Mood = ticket.phase === "green" || (ticket.phase === "valid" && !smiled) ? "ring" : ticket.phase === "teal" || smiled ? "smile" : "sleep";
  const showCancel = ticket.status === "active" && ticket.phase !== "valid";
  return (
    <div className="mx-auto mt-[22px] mb-[40px] w-[81%] max-w-[390px]">
      <article className="overflow-hidden rounded-[8px] shadow-md">
        <div className="h-[300px] px-[18px] pt-[22px] pb-[22px] text-white" style={{ background: COLORS[ticket.phase] ?? COLORS.blue }}>
          <h2 className="text-center text-[20px] font-bold text-white">{ticket.place}</h2>
          <p className="mt-[5px] mb-[15px] text-center text-[17px]">{ticket.queue}</p>
          <div className="mx-auto mb-[12px] h-px w-full bg-white/85" />
          <div className="flex h-[132px] items-center justify-center gap-[10px]">
            <Bell mood={mood} />
            <div className="flex min-h-[100px] max-w-[180px] flex-1 flex-col items-center justify-center text-center text-[16px] leading-snug">
              <p className="min-h-[42px] flex items-center justify-center">{ticket.phase === "valid" ? (smiled ? "Merci d’avoir utilisé notre service" : "Passage en cours") : "Vous avez un rendez-vous"}</p>
              <p className="mt-2 text-[18px] leading-tight font-bold">{ticket.date}<br />{ticket.time}</p>
            </div>
          </div>
        </div>
        <div className="min-h-[208px] bg-white px-4 pt-3 pb-4 text-center text-[#222]">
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
  const name = mood === "ring" ? "ring" : mood === "smile" ? "happy" : "sleep";
  return (
    <picture aria-hidden="true">
      <source media="(prefers-reduced-motion: reduce)" srcSet={"/lineberty/bell_" + name + ".png"} />
      <img src={"/lineberty/bell_" + name + ".gif"} alt="" className="h-[clamp(100px,36vw,140px)] w-[clamp(100px,36vw,140px)] flex-none object-contain" />
    </picture>
  );
}
