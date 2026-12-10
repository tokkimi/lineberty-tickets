import { createFileRoute, Link } from "@tanstack/react-router";
import { LbShell } from "@/components/lineberty-chrome";

export const Route = createFileRoute("/lineberty/secteurs")({
  component: Secteurs,
  head: () => ({ meta: [{ title: "Secteurs - Lineberty" }] }),
});

const SECTORS = [
  ["Réseaux d'agences", "Files d'accueil et rendez-vous conseiller, sans queue dans l'agence."],
  ["Luxe", "Accueil sur rendez-vous, cabine et service personnalisé."],
  ["Logistique", "Quais, retraits et créneaux de chargement."],
  ["Atelier IT", "Dépôt et retrait de matériel, sans attente au comptoir."],
  ["GSS", "Ateliers découpe, retrait click & collect, corners services."],
  ["GSA", "Services en magasin et drives."],
  ["Petits commerces", "Une file digitale simple, depuis le téléphone."],
  ["Parcs", "Accès aux attractions sans faire la queue physique."],
  ["Salons / événements", "Rendez-vous exposants et conférences sans bouchon."],
];

function Secteurs() {
  return (
    <LbShell>
      <div className="mx-auto max-w-5xl px-4 py-14">
        <h1 className="font-sans text-[34px] font-extrabold text-[#16325c]">Secteurs</h1>
        <p className="mt-3 max-w-2xl">La solution est testée dans une multitude de secteurs. Choisissez un univers, ou ouvrez la démo garage.</p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SECTORS.map(([t, d]) => (
            <article key={t} className="border border-[#e4e7ee] p-5">
              <h2 className="font-sans text-[20px] font-bold text-[#1f6bff]">{t}</h2>
              <p className="mt-2 text-[15px]">{d}</p>
            </article>
          ))}
        </div>
        <Link to="/lineberty/demo" className="mt-8 inline-flex min-h-11 items-center bg-[#1f6bff] px-5 text-white">Demo garage</Link>
      </div>
    </LbShell>
  );
}
