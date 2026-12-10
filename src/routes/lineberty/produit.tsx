import { createFileRoute, Link } from "@tanstack/react-router";
import { LbShell } from "@/components/lineberty-chrome";

export const Route = createFileRoute("/lineberty/produit")({
  component: Produit,
  head: () => ({ meta: [{ title: "Lineberty - Comment supprimer les files d'attente ?" }] }),
});

function Produit() {
  return (
    <LbShell>
      <article className="mx-auto max-w-3xl px-4 py-14">
        <h1 className="font-sans text-[34px] font-extrabold text-[#16325c]">Une solution simple à opérer et rapide à mettre en place !</h1>
        <p className="mt-4 text-[17px]">L'ensemble des interfaces et des applicatifs sont agnostiques du matériel et ne nécessitent aucune interaction avec le système d’information du lieu.</p>
        <h2 className="mt-10 font-sans text-[26px] font-extrabold text-[#1f6bff]">POUR VOS CLIENTS...</h2>
        <h3 className="mt-6 font-sans text-[20px] font-bold">Le visiteur peut prendre un ticket digital depuis différents types de supports</h3>
        <ul className="mt-3 list-disc space-y-2 pl-5">
          <li>L'application mobile ou web App universelle Lineberty</li>
          <li>Une borne de prise de ticket SMS et/ou papier</li>
          <li>Des applications ou sites web tiers grâce aux API Lineberty</li>
        </ul>
        <h3 className="mt-6 font-sans text-[20px] font-bold">Il a le contrôle sur son passage</h3>
        <p className="mt-2">Il choisit quand il souhaite passer et peut suivre son temps d'attente restant en temps réel. Il peut annuler ou replanifier son passage à tout moment.</p>
        <h3 className="mt-6 font-sans text-[20px] font-bold">Il est alerté au bon moment</h3>
        <p className="mt-2">Lineberty le prévient quand c'est son tour : il montre son ticket et passe sans attendre.</p>
        <h2 className="mt-10 font-sans text-[26px] font-extrabold">3 modes de gestion</h2>
        <p className="mt-3"><strong>First In, First Out.</strong> Le client s’enregistre pour le prochain créneau disponible et suit sa position en temps réel.</p>
        <p className="mt-3"><strong>Rendez-vous.</strong> Il choisit un jour et une heure, comme dans la démo garage.</p>
        <p className="mt-3"><strong>Créneaux.</strong> L'établissement ouvre des plages, le visiteur réserve celle qui lui convient.</p>
        <Link to="/lineberty/demo" className="mt-8 inline-flex min-h-11 items-center bg-[#1f6bff] px-5 text-white">Voir la démo tickets</Link>
      </article>
    </LbShell>
  );
}
