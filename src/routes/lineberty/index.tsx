import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { LbShell } from "@/components/lineberty-chrome";

export const Route = createFileRoute("/lineberty/")({
  component: LinebertyHome,
  head: () => ({ meta: [{ title: "Lineberty digitalise l'attente, avec et sans rendez-vous !" }] }),
});

const QUOTES = [
  {
    logo: "/lineberty/logo-monoprix.png",
    quote: "« Une solution innovante qui nous a rapidement permis d’augmenter de façon significative notre satisfaction client »",
    who: "Directeur Marketing - Monoprix",
  },
  {
    logo: "/lineberty/logo-leroy.png",
    quote: "« C'est vraiment une application qui change le quotidien »",
    who: "Conseiller de vente atelier découpe",
  },
  {
    logo: "/lineberty/logo-af.png",
    quote: "« Aujourd’hui Lineberty est un outil à l’utilité quotidienne nous permettant d’étoffer sans cesse notre carnet d’adresses »",
    who: "Directeur Excellence Relationnelle - Air France",
  },
  {
    logo: "/lineberty/logo-inter.png",
    quote: "« C'est bénéfique pour les clients qui sont plus décontractés et pour nous, ça nous permet de réaliser des ventes additionnelles »",
    who: "Sociétaire - Intersport",
  },
];

const ADV = [
  ["Satisfaction client optimisée", "L’attente devient une expérience positive : plus de temps libre, moins de stress, pas d’incertitude pour vos clients."],
  ["Chiffre d'affaires additionnel", "En évitant à vos clients d'attendre inutilement, vous réduisez le nombre de clients qui renoncent à un achat. En leur redonnant du temps libre, vous augmentez leur panier moyen."],
  ["Conditions de travail améliorées", "En supprimant l'attente physique, vos clients sont plus détendus, vous libérez de l'espace et réduisez le bruit ambiant."],
  ["Meilleur pilotage du flux", "Grâce à la file d’attente digitale, les établissements ont accès à des données capitales pour analyser les flux et adapter les plannings."],
];

function LinebertyHome() {
  const [i, setI] = useState(0);
  const [sent, setSent] = useState(false);
  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % QUOTES.length), 6000);
    return () => clearInterval(t);
  }, []);
  const q = QUOTES[i];
  return (
    <LbShell>
      <section className="bg-[#2f86ff] px-5 pb-16 pt-6 text-center text-white">
        <p className="text-[42px] font-extrabold tracking-tight md:text-[56px]">lineberty</p>
        <h1 className="mx-auto mt-8 max-w-3xl text-[28px] leading-tight font-extrabold text-white md:text-[40px]">
          DIGITALISER L'ATTENTE
          <br />
          AVEC ET SANS
          <br />
          RENDEZ-VOUS
        </h1>
      </section>

      <section id="solution" className="mx-auto max-w-3xl px-5 py-16 text-center">
        <p className="text-[13px] font-bold tracking-[0.18em] text-[#16325c]">LA SOLUTION LINEBERTY</p>
        <p className="mt-3 text-[18px] text-[#5c6570] italic">testée et approuvée dans une multitude de secteurs variés !</p>
      </section>
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-6 md:grid-cols-2 md:py-10">
        <div>
          <h2 className="font-sans text-[28px] font-extrabold text-[#16325c]">LINEBERTY TRANSFORME L'EXPÉRIENCE CLIENT</h2>
          <p className="mt-4 text-[17px] leading-relaxed">
            Lineberty permet à vos clients de prendre un ticket digital et d’éviter une file d’attente physique. Vos clients sélectionnent quand ils souhaitent passer en fonction des disponibilités du lieu équipé de la solution. Une fois leur ticket digital obtenu, ils peuvent suivre en temps réel leur temps d’attente et seront avertis en cas de retard. Ils profitent tranquillement de leur temps libre au lieu de faire la queue. Lineberty les prévient lorsque c’est leur tour en les invitant à passer sans attendre !
          </p>
          <Link to="/lineberty/produit" className="mt-6 inline-flex min-h-11 items-center bg-[#2f86ff] px-5 text-white">
            En savoir plus
          </Link>
        </div>
        <img src="/lineberty/expert.png" alt="Ticket digital sur mobile" className="mx-auto w-full max-w-sm" />
      </section>

      <section className="bg-[#f4f7fb]">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-12 md:grid-cols-3">
          {[
            ["Tickets Lineberty", "édités en 2024"],
            ["Heures d'attentes", "digitalisées"],
            ["De clients", "satisfaits"],
          ].map(([a, b]) => (
            <div key={a} className="text-center">
              <p className="text-[22px] font-extrabold text-[#16325c]">{a}</p>
              <p className="text-[#1f6bff]">{b}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-[#f0f0f0]">
        <div className="mx-auto max-w-6xl px-4 py-14">
          <h2 className="text-center font-sans text-[28px] font-extrabold text-[#16325c]">LES AVANTAGES DE LINEBERTY</h2>
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            {ADV.map(([t, d]) => (
              <article key={t} className="bg-white p-6 shadow-sm">
                <h3 className="font-sans text-[20px] font-bold text-[#1f6bff]">{t}</h3>
                <p className="mt-2 text-[16px] leading-relaxed">{d}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="livre" className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-16 md:grid-cols-2">
        <div className="bg-gradient-to-br from-[#1f6bff] to-[#6a4cff] p-8 text-white">
          <p className="text-[13px] tracking-widest">BIEN GÉRER LES</p>
          <p className="text-[32px] font-extrabold">FILES D'ATTENTE</p>
          <p className="mt-2 italic">LE LIVRE BLANC</p>
        </div>
        <div>
          <p className="text-[17px] leading-relaxed">
            Découvrez dans ce guide pourquoi une attente excessive représente l'un des principaux motifs d'insatisfaction client et quels outils mettre en place pour y remédier.
          </p>
          <a href="#expert" className="mt-6 inline-flex min-h-11 items-center bg-[#1f6bff] px-5 text-white">TÉLECHARGER</a>
        </div>
      </section>

      <section id="avis" className="bg-[#f7f8fa] px-4 py-16">
        <div className="mx-auto max-w-3xl text-center">
          <img src={q.logo} alt="" className="mx-auto h-14 w-auto object-contain" />
          <blockquote className="mt-6 text-[22px] leading-snug text-[#16325c]">{q.quote}</blockquote>
          <p className="mt-4 italic">{q.who}</p>
          <div className="mt-6 flex justify-center gap-2">
            {QUOTES.map((_, n) => (
              <button key={n} type="button" aria-label={`Avis ${n + 1}`} className={`h-3 w-3 rounded-full ${n === i ? "bg-[#1f6bff]" : "bg-[#c5c9d1]"}`} onClick={() => setI(n)} />
            ))}
          </div>
        </div>
        <img src="/lineberty/clients.jpg" alt="Clients de la solution Lineberty" className="mx-auto mt-10 max-h-24 w-full max-w-4xl object-contain" />
      </section>

      <ExpertForm sent={sent} onSent={() => setSent(true)} />
    </LbShell>
  );
}

export function ExpertForm({ sent, onSent }: { sent: boolean; onSent: () => void }) {
  return (
    <section id="expert" className="relative bg-[#123a86] bg-cover bg-center text-white" style={{ backgroundImage: "linear-gradient(rgba(10,40,90,0.72), rgba(10,40,90,0.72)), url(/lineberty/expert.png)" }}>
      <div className="mx-auto max-w-xl px-4 py-16">
        <h2 className="text-center font-sans text-[32px] font-extrabold text-white">PARLEZ À UN EXPERT</h2>
        <p className="mt-2 text-center">Nous reviendrons vers vous d'ici 2 jours ouvrés.</p>
        <p className="mt-2 text-center text-[14px]">
          Si vous êtes un particulier, inutile de remplir ce formulaire.{" "}
          <Link to="/lineberty/demo" className="underline">Rendez-vous sur cette page</Link>
        </p>
        {sent ? (
          <p className="mt-8 bg-white/95 p-6 text-center text-[#16325c]">Merci. Nous reviendrons vers vous d'ici 2 jours ouvrés.</p>
        ) : (
          <form
            className="mt-6 space-y-3 text-[#16325c]"
            onSubmit={(e) => {
              e.preventDefault();
              onSent();
            }}
          >
            <Field name="nom" label="Nom*" />
            <Field name="prenom" label="Prénom*" />
            <Field name="email" label="Email professionnel*" type="email" />
            <label className="block text-[14px] text-white">
              Avez-vous prévu d'implémenter une solution de digitalisation des files d'attente ?*
              <select required name="prevu" className="mt-1 min-h-11 w-full bg-white px-3">
                <option value="">Choisir</option>
                <option>Non</option>
                <option>Oui</option>
              </select>
            </label>
            <label className="block text-[14px] text-white">
              Société
              <input name="societe" className="mt-1 min-h-11 w-full bg-white px-3" />
            </label>
            <label className="block text-[14px] text-white">
              Secteur d'activité*
              <select required name="secteur" className="mt-1 min-h-11 w-full bg-white px-3">
                {["Grande surface spécialisée","Réseaux d'agences","Salons / événements","IT / Telecom","Cosmétique / Pharmaceutique / Santé","Luxe / Retail","Tourisme / Loisirs / Restauration","Transport / Logistique","Autres"].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <Field name="mobile" label="Mobile*" />
            <label className="block text-[14px] text-white">
              Quel est l'objet de votre demande ?
              <textarea name="objet" className="mt-1 min-h-24 w-full bg-white px-3 py-2" />
            </label>
            <p className="text-[12px] text-white/90">En continuant, vous acceptez nos CGU et Politique de confidentialité.</p>
            <button type="submit" className="min-h-11 w-full bg-white font-bold text-[#1f6bff]">Envoyer</button>
          </form>
        )}
      </div>
    </section>
  );
}

function Field({ name, label, type = "text" }: { name: string; label: string; type?: string }) {
  return (
    <label className="block text-[14px] text-white">
      {label}
      <input required name={name} type={type} className="mt-1 min-h-11 w-full bg-white px-3 text-[#16325c]" />
    </label>
  );
}
