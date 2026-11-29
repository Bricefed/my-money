"use client";

// Écran 03 « Dépenses du mois » : filtre par enveloppe, toucher une dépense pour la modifier.
import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowLeftRight, ChevronLeft, Upload } from "lucide-react";
import { useActions } from "@/components/Actions";
import { Barre } from "@/components/Barre";
import { transfertPourDepassement } from "@/components/DeplacerArgent";
import { Puce } from "@/components/Feuille";
import { Bulle, classesBouton } from "@/components/ui";
import { COULEURS_JAUGE, etatsEnveloppes, pourcent } from "@/lib/calculs";
import { jourCourt, libelleMois, moisCourant } from "@/lib/dates";
import { db, type Depense } from "@/lib/db";
import { depensesDuMois } from "@/lib/depenses";
import { iconeEnveloppe } from "@/lib/icones";
import { euros } from "@/lib/money";

export default function PageDepenses() {
  // useSearchParams demande une frontière Suspense dans un export statique.
  return (
    <Suspense>
      <ListeDepenses />
    </Suspense>
  );
}

function ListeDepenses() {
  const parametres = useSearchParams();
  const [filtre, setFiltre] = useState<string | null>(parametres.get("enveloppe"));
  const { ouvrirModification, ouvrirTransfert } = useActions();
  const mois = moisCourant();

  const donnees = useLiveQuery(async () => {
    const [enveloppes, depenses] = await Promise.all([db.enveloppes.orderBy("ordre").toArray(), depensesDuMois(mois)]);
    return { enveloppes, depenses, etats: etatsEnveloppes(enveloppes, depenses, mois) };
  }, [mois]);

  if (!donnees) return null;
  const { enveloppes, depenses, etats } = donnees;
  const parId = new Map(enveloppes.map((e) => [e.id, e]));
  const etatFiltre = etats.find((e) => e.enveloppe.id === filtre);
  const visibles = etatFiltre ? depenses.filter((d) => d.enveloppeId === filtre) : depenses;
  const total = visibles.reduce((s, d) => s + d.montant, 0);

  const choisirFiltre = (id: string | null) => {
    setFiltre(id);
    // Garde le filtre dans l'adresse (retour arrière, rechargement).
    window.history.replaceState(null, "", id ? `?enveloppe=${encodeURIComponent(id)}` : window.location.pathname);
  };

  // Regroupement par jour, du plus récent au plus ancien.
  const jours = new Map<string, Depense[]>();
  for (const d of visibles) jours.set(d.date, [...(jours.get(d.date) ?? []), d]);

  return (
    <section className="flex flex-col gap-3.5">
      <header className="flex items-center justify-between">
        <Link href="/" aria-label="Retour à l'accueil" className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-surface active:scale-95">
          <ChevronLeft size={18} aria-hidden="true" />
        </Link>
        <div className="text-center">
          <h1 className="text-[17px] font-semibold tracking-tight">Dépenses</h1>
          <p className="text-[12.5px] font-medium text-muted">{libelleMois(mois)}</p>
        </div>
        <Link href="/import/" aria-label="Importer un relevé" className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-surface active:scale-95">
          <Upload size={18} aria-hidden="true" />
        </Link>
      </header>

      <div role="group" aria-label="Filtrer par enveloppe" className="-mx-4 flex gap-2 overflow-x-auto px-4 py-0.5 [scrollbar-width:none]">
        <Puce active={!etatFiltre} onClick={() => choisirFiltre(null)}>
          Toutes
        </Puce>
        {enveloppes.map((e) => (
          <Puce key={e.id} active={e.id === etatFiltre?.enveloppe.id} onClick={() => choisirFiltre(e.id)}>
            {e.nom}
          </Puce>
        ))}
      </div>

      <div className="card p-4">
        <div className="flex items-baseline justify-between">
          <span className="text-sm font-medium">{etatFiltre ? `Dépensé · ${etatFiltre.enveloppe.nom}` : "Total dépensé"}</span>
          <span className="num text-lg font-semibold">{euros(total)}</span>
        </div>
        {etatFiltre ? (
          <>
            <Barre ratio={etatFiltre.ratio} couleur={COULEURS_JAUGE[etatFiltre.jauge].barre} className="mt-3 mb-2" />
            <p className="num text-[13px] text-muted">
              {pourcent(etatFiltre.ratio)} de {euros(etatFiltre.budget)} ·{" "}
              {etatFiltre.reste < 0 ? `dépassement de ${euros(-etatFiltre.reste)}` : `${euros(etatFiltre.reste)} restants`}
            </p>
            <button
              type="button"
              onClick={() =>
                ouvrirTransfert(
                  etatFiltre.reste < 0
                    ? transfertPourDepassement(etats, etatFiltre.enveloppe.id)
                    : { depuis: etatFiltre.enveloppe.id, vers: etats.find((e) => e.reste < 0 && e !== etatFiltre)?.enveloppe.id },
                )
              }
              className={`${classesBouton.secondaire} mt-3 min-h-[42px]! text-sm!`}
            >
              <ArrowLeftRight size={18} aria-hidden="true" />
              Déplacer de l&apos;argent
            </button>
          </>
        ) : (
          total > 0 && <Repartition etats={etats.filter((e) => e.depense > 0)} total={total} />
        )}
      </div>

      {[...jours.entries()].map(([date, liste]) => (
        <div key={date} className="flex flex-col gap-1">
          <div className="flex items-center gap-2 px-0.5 py-1.5">
            <span className="num text-[17px] font-semibold">{Number(date.slice(8, 10))}</span>
            <span className="rounded-full border border-line bg-surface px-2 py-0.5 text-[11.5px] font-medium text-muted">{jourCourt(date)}</span>
            <span className="num text-[12.5px] text-muted">
              {date.slice(5, 7)}.{date.slice(0, 4)}
            </span>
            <span className="h-px flex-1 bg-line" />
          </div>
          {liste.map((d) => {
            const env = parId.get(d.enveloppeId);
            const { Icone, couleur } = iconeEnveloppe(env?.icone ?? "tag");
            return (
              <button
                key={d.id}
                type="button"
                aria-haspopup="dialog"
                onClick={() => ouvrirModification(d)}
                className="flex w-full items-center gap-3 rounded-2xl px-0.5 py-2 text-left active:bg-surface2"
              >
                <Bulle Icone={Icone} couleur={couleur} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-semibold">{d.libelle}</span>
                  <span className="block text-[12.5px] text-muted">{env?.nom ?? "Enveloppe supprimée"}</span>
                </span>
                <span className="flex-none text-right">
                  <span className="num block text-[15px] font-semibold">− {euros(d.montant)}</span>
                  <span className="block text-xs text-muted">{d.source === "import" ? "Import" : "Saisie"}</span>
                </span>
              </button>
            );
          })}
        </div>
      ))}

      {visibles.length === 0 && (
        <div className="card px-5 py-7 text-center text-sm leading-normal text-muted">
          {etatFiltre ? "Aucune dépense dans cette enveloppe pour l'instant." : "Aucune dépense ce mois-ci pour l'instant."}
          <br />
          Le bouton + en ajoute une en quelques secondes.
        </div>
      )}
    </section>
  );
}

/** Barre empilée : part de chaque enveloppe dans le total dépensé. */
function Repartition({ etats, total }: { etats: ReturnType<typeof etatsEnveloppes>; total: number }) {
  const parts = etats.map((e) => ({ nom: e.enveloppe.nom, couleur: iconeEnveloppe(e.enveloppe.icone).couleur, part: e.depense / total }));
  return (
    <>
      <div
        role="img"
        aria-label={parts.map((p) => `${p.nom} ${pourcent(p.part)}`).join(", ")}
        className="mt-3 flex h-7 gap-[3px] overflow-hidden rounded-lg"
      >
        {parts.map((p) => (
          <div key={p.nom} className="rounded-md" style={{ width: `${p.part * 100}%`, background: p.couleur }} />
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-3.5 gap-y-1.5">
        {parts.map((p) => (
          <span key={p.nom} className="inline-flex items-center gap-1.5 text-[12.5px] text-muted">
            <span className="h-2 w-2 rounded-full" style={{ background: p.couleur }} />
            {p.nom}
          </span>
        ))}
      </div>
    </>
  );
}
