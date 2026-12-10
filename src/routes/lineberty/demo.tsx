import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import places from "@/data/places.json";
import { TicketCard } from "@/components/ticket-card";
import { useTickets, useTicketSync } from "@/lib/tickets";
import { useVisitor } from "@/lib/visitor";

export const Route = createFileRoute("/lineberty/demo")({
  component: DisneyTicket,
  head: () => ({ meta: [{ title: "Lineberty" }] }),
});

type Screen = "home" | "lieux" | "parks" | "parc" | "adventure" | "tickets" | "profil" | "infos";

const QUEUES = {
  trading: [
    { name: "Pin Trading 12/12", state: "closed" as const, info: "Les réservations pour la vente Pin Trading du 12/12 ouvriront à 18:00 le 09/12. N'utilisez pas la navigation privée/incognito pour éviter de perdre votre ticket" },
    { name: "Last Chance Pin Trading 12/12", state: "closed" as const, info: "Les réservations pour la Last Chance du Pin Trading du 12/12 ouvriront à 12:00 le 10/12. N'utilisez pas la navigation privée/incognito pour éviter de perdre votre ticket" },
    { name: "Last Chance Pin Trading 11/12", state: "closed" as const, info: "Les réservations pour la Last Chance du Pin Trading du 11/12 ouvriront à 18:00 le 08/12. Les tickets pris lors de la Last Chance du 08/12 à 12h ont été annulés." },
    { name: "Pin Trading 11/12", state: "closed" as const, info: "Les réservations pour la vente Pin Trading du 11/12 ouvriront à 12:00 le 08/12. N'utilisez pas la navigation privée/incognito pour éviter de perdre votre ticket" },
  ],
  collectible: [
    { name: "Collectibles Disney 24/10", state: "closed" as const, info: "Les réservations pour la vente des Collectibles du 24/10 ouvriront à 18:00 le 21/10. N'utilisez pas la navigation privée/incognito pour éviter de perdre votre ticket" },
    { name: "Last Chance Collectibles 24/10", state: "closed" as const, info: "Les réservations pour la Last Chance du 24/10 ouvriront à 12:00 le 22/10. N'utilisez pas la navigation privée/incognito pour éviter de perdre votre ticket" },
  ],
};

function DisneyTicket() {
  useTicketSync();
  const [screen, setScreen] = useState<Screen>("home");
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [geo, setGeo] = useState(true);
  const [open, setOpen] = useState({ trading: false, collectible: false });
  const [favs, setFavs] = useState<string[]>(["Disneyland Paris"]);
  const [placeView, setPlaceView] = useState<"list" | "map">("list");
  const [ticketTab, setTicketTab] = useState<"cours" | "hist">("cours");
  const tickets = useTickets((s) => s.tickets);
  const setStatus = useTickets((s) => s.setStatus);
  const { user, login, logout } = useVisitor();
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("acces") !== "albaret") return;
    void login("albaret@gmail.com", "PinL074").then(() => setScreen("tickets"));
  }, [login]);
  const active = tickets.filter((t) => t.status === "active");
  const past = tickets.filter((t) => t.status === "history");
  const withState = (list: typeof QUEUES.trading) => list.map((q) => ({ ...q, state: active.some((t) => t.queue === q.name) ? "live" as const : "closed" as const }));
  const trading = withState(QUEUES.trading);
  const collectible = withState(QUEUES.collectible);
  const liveFirst = (list: typeof trading) => [...list].sort((a, b) => Number(b.state === "live") - Number(a.state === "live"));
  const [picked, setPicked] = useState("Disneyland Paris");
  const [info, setInfo] = useState<{ name: string; info: string } | null>(null);
  const [stack, setStack] = useState<Screen[]>([]);

  const go = (next: Screen) => {
    setStack((s) => [...s, screen]);
    setScreen(next);
  };
  const back = () => {
    const prev = stack[stack.length - 1] ?? "home";
    setStack((s) => s.slice(0, -1));
    setScreen(prev);
  };

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q ? places.filter((p) => `${p.name} ${p.address}`.toLowerCase().includes(q)) : places;
    return [...list].sort((a, b) => (a.name === "Disneyland Paris" ? -1 : b.name === "Disneyland Paris" ? 1 : 0));
  }, [query]);

  const tab = screen === "tickets" ? "tickets" : screen === "profil" ? "profil" : screen === "home" ? "home" : "search";

  return (
    <div className="lb min-h-screen bg-white text-black">
      <div className="relative mx-auto flex min-h-screen w-full max-w-[700px] flex-col bg-white">
        {screen === "home" ? (
          <section className="relative min-h-screen">
            <img src="/lineberty/home.jpg" alt="" className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 bg-black/45" />
            <div className="relative flex min-h-screen flex-col items-center px-5 pt-[84px] pb-[59px] text-center text-white">
              <h1 className="text-[64px] leading-none font-bold text-white" style={{ fontWeight: 700 }}>Lineberty</h1>
              <p className="mt-[195px] text-[32px] leading-tight font-normal text-white">La solution qui fait la queue à votre place !</p>
              <button type="button" className="mt-[222px] h-9 rounded-full bg-[#5511EF] px-[26px] text-[14px] leading-none font-medium tracking-[0.84px] text-white uppercase" onClick={() => { setGeo(true); go("lieux"); }}>
                Prendre un ticket
              </button>
              <button
                type="button"
                className="mt-4 h-11 rounded-full bg-white px-6 text-[15px] font-medium text-[#5511EF]"
                onClick={() => { void login("albaret@gmail.com", "PinL074").then(() => { setStack([]); setScreen("tickets"); }); }}
              >
                Se connecter
              </button>
            </div>
          </section>
        ) : (
          <>
            <header className="sticky top-0 z-20 bg-[#5511EF] text-white">
              <div className="grid h-14 grid-cols-[88px_1fr_44px] items-center">
                <button type="button" className="flex h-11 items-center gap-0.5 pl-1 text-[17px]" aria-label="Retour" onClick={back}><Chevron /> Back</button>
                <h1 className="truncate text-center text-[20px] font-medium text-white">
                  {screen === "lieux" ? "Lieux" : screen === "tickets" ? "Mes tickets" : screen === "profil" ? "Profil" : screen === "infos" ? info?.name : screen === "adventure" ? picked : "Disneyland Paris"}
                </h1>
                {screen === "lieux" ? (
                  <button type="button" className="flex h-11 w-11 items-center justify-center" aria-label="Ouvrir la recherche" onClick={() => setSearching((v) => !v)}>
                    <SearchIcon />
                  </button>
                ) : screen === "infos" ? (
                  <button type="button" className="h-11 w-11 text-[22px]" aria-label="Fermer" onClick={back}>×</button>
                ) : <span />}
              </div>
              {screen === "tickets" ? (
                <div className="flex justify-center px-4 pb-3">
                  <div className="flex min-h-8 overflow-hidden rounded-lg bg-white/20">
                    <button type="button" className={`min-h-8 px-5 text-[14px] text-[#171221] ${ticketTab === "cours" ? "bg-[#2b0d86]" : ""}`} onClick={() => setTicketTab("cours")}>En cours</button>
                    <button type="button" className={`min-h-8 px-5 text-[14px] text-[#171221] ${ticketTab === "hist" ? "bg-[#2b0d86]" : ""}`} onClick={() => setTicketTab("hist")}>Historique</button>
                  </div>
                </div>
              ) : null}
              {screen === "lieux" ? (
                <div className="flex items-center justify-around px-16 pb-2">
                  <button type="button" aria-label="Liste" className={placeView === "list" ? "opacity-100" : "opacity-60"} onClick={() => setPlaceView("list")}><ListIcon /></button>
                  <button type="button" aria-label="Carte" className={placeView === "map" ? "opacity-100" : "opacity-60"} onClick={() => setPlaceView("map")}><MapIcon /></button>
                </div>
              ) : null}
              {screen === "lieux" && searching ? (
                <div className="px-3 pb-3">
                  <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Rechercher un lieu" aria-label="Rechercher un lieu" className="min-h-10 w-full rounded-full bg-white px-4 text-[15px] text-[#222]" autoFocus />
                </div>
              ) : null}
            </header>

            <main className="flex-1 pb-24">
              {screen === "lieux" ? (
                placeView === "map" ? (
                  <iframe title="Carte des lieux" className="h-[calc(100vh-180px)] w-full border-0" src="https://www.openstreetmap.org/export/embed.html?bbox=2.55,48.82,2.95,48.90&layer=mapnik&marker=48.867,2.783" />
                ) : (
                <section>
                  {shown.map((place) => {
                    const near = place.name === "Disneyland Paris";
                    const loved = favs.includes(place.name);
                    return (
                      <div key={place.name + place.address} className="flex min-h-[66px] items-center border-b border-[#eee] pr-1">
                        {near ? <span className="w-14 shrink-0 pl-2 text-center text-[12px] leading-tight text-[#888]">{" > 100"}<br />km</span> : <span className="w-3" />}
                        <button type="button" className="min-w-0 flex-1 py-2 text-left" onClick={() => { setPicked(place.name); go(place.name === "Disneyland Paris" ? "parks" : "adventure"); }}>
                          <span className="block text-[16px] leading-tight font-bold">{place.name}</span>
                          <span className="mt-0.5 block truncate text-[14px] text-[#666]">{place.address}</span>
                        </button>
                        <button type="button" aria-label={`Favori ${place.name}`} className={`min-h-11 min-w-11 text-[22px] ${loved ? "text-[#ff5a7a]" : "text-[#d5d5d5]"}`} onClick={() => setFavs((f) => loved ? f.filter((n) => n !== place.name) : [...f, place.name])}>
                          {loved ? "♥" : "♡"}
                        </button>
                      </div>
                    );
                  })}
                  {shown.length === 0 ? <p className="px-4 py-8 text-[#888]">Aucun lieu</p> : null}
                </section>
                )
              ) : null}

              {screen === "parks" ? (
                <section>
                  {["Parc Disneyland", "Disney Adventure World"].map((label) => (
                    <button key={label} type="button" className="flex min-h-[52px] w-full items-center justify-between border-b border-[#ececec] px-4 text-left text-[16px] font-normal text-[#5511EF]" onClick={() => go(label === "Parc Disneyland" ? "parc" : "adventure")}>
                      {label}<span className="text-[#222]">›</span>
                    </button>
                  ))}
                </section>
              ) : null}

              {screen === "adventure" ? (
                <p className="px-4 pt-8 text-center text-[#888]">Aucune file ouverte pour ce lieu.</p>
              ) : null}

              {screen === "parc" ? (
                <section>
                  <div className="flex justify-center gap-2 pt-4">
                    <span className="h-2 w-10 rounded-full bg-[#ff9b8a]" />
                    <span className="h-2 w-10 rounded-full bg-[#dedede]" />
                  </div>
                  <p className="py-3 text-center text-[16px] text-[#5511EF]">Parc Disneyland</p>
                  <Group title="Produit Trading" open={open.trading} onToggle={() => setOpen((s) => ({ ...s, trading: !s.trading }))} queues={liveFirst(trading)} onInfo={(q) => { setInfo(q); go("infos"); }} onTicket={() => go("tickets")} />
                  <Group title="Produit Collectible" open={open.collectible} onToggle={() => setOpen((s) => ({ ...s, collectible: !s.collectible }))} queues={liveFirst(collectible)} onInfo={(q) => { setInfo(q); go("infos"); }} onTicket={() => go("tickets")} />
                </section>
              ) : null}

              {screen === "infos" && info ? (
                <section className="px-4 pt-6">
                  <p className="flex items-center gap-3 text-[16px]"><span className="text-[#5511EF]">▣</span> Prochaine Ouverture</p>
                  <p className="mt-4 text-[16px] leading-relaxed">{info.info}</p>
                  <div className="mt-4 h-px bg-[#e5e5e5]" />
                </section>
              ) : null}

              {screen === "tickets" ? (
                !user ? <LoginPanel onLogin={login} /> : ticketTab === "hist" ? (
                  past.length === 0 ? <p className="px-4 pt-16 text-center text-[#777]">Vous n’avez pas pris de ticket Lineberty pour le moment</p> : <div className="px-4">{past.map((t) => <TicketCard key={t.key} ticket={t} />)}</div>
                ) : active.length === 0 ? <p className="px-4 pt-16 text-center text-[#666]">Vous n’avez actuellement aucun ticket en cours</p> : (
                  <div className="px-4">
                    {active.map((t) => <TicketCard key={t.key} ticket={t} onCancel={() => setStatus(t.key, "history")} />)}
                  </div>
                )
              ) : null}

              {screen === "profil" ? <Profile user={user} onLogin={login} onLogout={logout} /> : null}
            </main>
          </>
        )}

        <nav className="fixed inset-x-0 bottom-0 z-30 mx-auto flex h-[59px] w-full max-w-[700px] border-t border-[#e0e0e0] bg-white text-[16px]">
          <Nav icon="search" label="Rechercher" active={tab === "search"} onClick={() => { setStack([]); setScreen("lieux"); setGeo(false); }} />
          <Nav icon="ticket" label="Mes tickets" active={tab === "tickets"} onClick={() => { setStack([]); setScreen("tickets"); }} />
          <Nav icon="user" label={user ? "Profil" : "Connexion"} active={tab === "profil"} onClick={() => { setStack([]); setScreen("profil"); }} />
        </nav>

        {screen === "lieux" && geo ? (
          <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/35 px-8">
            <div className="w-full max-w-xs rounded-md bg-white px-5 py-6 shadow-xl" role="dialog" aria-modal="true">
              <p className="text-center text-[16px] leading-snug text-[#666]">Activer votre position pour faciliter la recherche de partenaires Lineberty à proximité</p>
              <button type="button" className="mt-4 block min-h-11 w-full text-right text-[16px] font-medium text-[#5511EF]" onClick={() => setGeo(false)}>OK</button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function Profile({ user, onLogin, onLogout }: { user: { name: string; email: string; phone: string; country: string } | null; onLogin: (email: string, password: string) => Promise<string>; onLogout: () => void }) {
  if (!user) {
    return (
      <section className="px-4 py-6">
        <h2 className="text-[16px]">Connexion</h2>
        <LoginPanel onLogin={onLogin} />
      </section>
    );
  }
  return (
    <section className="px-4 py-4 text-[16px] text-[#222]">
      <h2 className="py-3 text-[16px] font-normal">Vos Informations</h2>
      <Row icon={<UserGlyph />} label="Nom" extra={<span>{user.name}</span>} />
      <Row icon={<Globe />} label="Code Pays" extra={<span className="text-[15px]">{user.country}</span>} />
      <Row icon={<Phone />} label="N° Téléphone" extra={<span>{user.phone}</span>} />
      <Row icon={<Mail />} label="E-mail" extra={<span className="text-[14px]">{user.email}</span>} />
      <h2 className="mt-6 py-3 text-[16px] font-normal">Préférence utilisateur</h2>
      <Row icon={<Flag />} label="Langue" extra={<span>Français ⌄</span>} />
      <h2 className="mt-6 py-3 text-[16px] font-normal">À propos</h2>
      {["Conditions générales d'utilisation", "Politique de confidentialité", "Contactez-nous", "Notre site internet"].map((row) => (
        <p key={row} className="border-b border-[#eee] py-3">{row}</p>
      ))}
      <div className="flex justify-center gap-8 py-6 text-[#222]">
        <Social label="Facebook" />
        <Social label="Instagram" />
        <Social label="YouTube" />
        <Social label="LinkedIn" />
      </div>
      <p className="pb-2 text-center text-[13px] text-[#999]">V.2.0.2</p>
      <p className="pb-2 text-center"><button type="button" className="text-[14px] text-[#5511EF]" onClick={onLogout}>Se déconnecter</button></p>
      <p className="pb-4 text-center"><Link to="/lineberty/admin" className="text-[13px] text-[#5511EF]">Espace admin</Link></p>
    </section>
  );
}

function LoginPanel({ onLogin }: { onLogin: (email: string, password: string) => Promise<string> }) {
  const [email, setEmail] = useState("albaret@gmail.com");
  const [password, setPassword] = useState("PinL074");
  const [error, setError] = useState("");
  return (
    <form
      className="mx-auto max-w-sm px-4 pt-8"
      onSubmit={(e) => {
        e.preventDefault();
        void onLogin(email, password).then(setError);
      }}
    >
      <p className="mb-4 text-center text-[16px]">Compte ALBARET. Les champs sont déjà remplis.</p>
      <label className="block text-[14px]">E-mail
        <input value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 min-h-11 w-full border border-[#ddd] px-3" autoComplete="username" />
      </label>
      <label className="mt-3 block text-[14px]">Mot de passe
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 min-h-11 w-full border border-[#ddd] px-3" autoComplete="current-password" />
      </label>
      {error ? <p className="mt-2 text-[14px] text-[#b00020]">{error}</p> : null}
      <button type="submit" className="mt-4 min-h-11 w-full rounded-full bg-[#5511EF] text-white">Se connecter</button>
    </form>
  );
}

function Row({ icon, label, extra }: { icon: ReactNode; label: string; extra?: ReactNode }) {
  return (
    <div className="flex min-h-12 items-center gap-4 border-b border-[#eee]">
      <span className="text-[#9a9a9a]">{icon}</span>
      <span className="flex-1">{label}</span>
      {extra}
    </div>
  );
}

function Social({ label }: { label: string }) {
  return <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#222] text-[11px]" aria-label={label}>{label[0]}</span>;
}

function Group({ title, open, onToggle, queues, onInfo, onTicket }: { title: string; open: boolean; onToggle: () => void; queues: { name: string; info: string; state: "live" | "closed" }[]; onInfo: (q: { name: string; info: string }) => void; onTicket: () => void }) {
  return (
    <div className="border-t border-[#eee]">
      <button type="button" className="flex h-12 w-full items-center gap-3 px-4 text-left" onClick={onToggle}>
        <span className={open ? "text-[#ff8c1a]" : "text-[#5511EF]"}><ClipIcon /></span>
        <span className="flex-1 text-center text-[16px] font-bold">{title}</span>
        <span>{open ? "⌃" : "⌄"}</span>
      </button>
      {open ? queues.map((q) => (
        <article key={q.name} className="border-t border-[#f2f2f2] px-4 py-3">
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-[16px] font-normal text-[#b4b4b4]">{q.name}</h2>
            <span className="flex items-center gap-1.5 text-[14px] font-normal text-[#b4b4b4]">
              {q.state === "live" ? "En cours" : "Fermé"}
              <i className="inline-block h-3 w-3 rounded-full bg-[#ff8d8d]" />
              {q.state === "live" ? <span className="text-[#5511EF]"><TicketMark /></span> : null}
            </span>
          </div>
          <div className="mt-3 flex items-center justify-between gap-3">
            <button type="button" className="inline-flex h-[25px] items-center gap-1 rounded-[4px] border border-[#5511EF] px-2 text-[12px] font-medium text-[#5511EF]" onClick={() => onInfo(q)}>
              <span className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-full border border-[#5511EF] text-[9px]">i</span> Infos
            </button>
            {q.state === "live" ? (
              <button type="button" className="inline-flex h-[25px] items-center justify-center gap-1 rounded-[4px] border border-[#c8c8c8] px-3 text-[12px] text-[#8a8a8a]" onClick={onTicket}>
                <TicketMark /> Voir mon ticket
              </button>
            ) : (
              <button type="button" className="inline-flex h-[25px] items-center justify-center gap-1 rounded-[4px] border border-[#d0d0d0] px-3 text-[12px] text-[#b4b4b4]" disabled>
                <TicketMark /> Prendre un ticket
              </button>
            )}
          </div>
        </article>
      )) : null}
    </div>
  );
}

function Nav({ label, icon, onClick, active }: { label: string; icon: "search" | "ticket" | "user"; onClick: () => void; active: boolean }) {
  const color = active ? "#ff8a80" : "#5511EF";
  return (
    <button type="button" className="flex h-full flex-1 flex-col items-center justify-center gap-0.5 leading-none" style={{ color, fontWeight: active ? 700 : 400 }} aria-current={active ? "page" : undefined} onClick={onClick}>
      {icon === "search" ? <SearchIcon /> : null}
      {icon === "ticket" ? <Bookmark /> : null}
      {icon === "user" ? <UserIcon /> : null}
      {label}
    </button>
  );
}

function SearchIcon() {
  return <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="6" /><path d="M16 16l4 4" /></svg>;
}
function Bookmark() {
  return <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor"><path d="M7 3h10a1 1 0 0 1 1 1v17l-6-3.2L6 21V4a1 1 0 0 1 1-1z" /></svg>;
}
function UserIcon() {
  return <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="9" /><circle cx="12" cy="10" r="3" /><path d="M7.5 18c1.2-2 2.7-3 4.5-3s3.3 1 4.5 3" /></svg>;
}
function ListIcon() {
  return <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor"><path d="M4 7h2v2H4zm4 0h12v2H8zM4 11h2v2H4zm4 0h12v2H8zM4 15h2v2H4zm4 0h12v2H8z" /></svg>;
}
function MapIcon() {
  return <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M9 18l-6 3V6l6-3 6 3 6-3v15l-6 3z" /><path d="M9 3v15M15 6v15" /></svg>;
}
function ClipIcon() {
  return <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M8 4h8v3H8z" /><rect x="6" y="6" width="12" height="14" rx="1.5" /></svg>;
}
function Chevron() {
  return <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 5l-7 7 7 7" /></svg>;
}
function TicketMark() {
  return <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M7 4h10a1 1 0 0 1 1 1v14l-6-2.6L6 19V5a1 1 0 0 1 1-1z" /></svg>;
}
function UserGlyph() {
  return <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6"><circle cx="12" cy="8" r="3" /><path d="M6 19c1.2-3 3.2-4.5 6-4.5S16.8 16 18 19" /></svg>;
}
function Globe() {
  return <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6"><circle cx="12" cy="12" r="8" /><path d="M4 12h16M12 4c2 2.5 2 13.5 0 16M12 4c-2 2.5-2 13.5 0 16" /></svg>;
}
function Phone() {
  return <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M7 4h3l1.5 4-2 1.5a12 12 0 0 0 5 5L16 13l4 1.5V18a2 2 0 0 1-2 2A14 14 0 0 1 4 6a2 2 0 0 1 2-2z" /></svg>;
}
function Mail() {
  return <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="4" y="6" width="16" height="12" rx="1.5" /><path d="M4 7l8 6 8-6" /></svg>;
}
function Flag() {
  return <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M6 4v16M6 5h10l-2 3 2 3H6" /></svg>;
}
