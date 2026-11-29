"use client";

// Écran 08 « Bilan » : prévu et réel par enveloppe, et charges fixes d'après les imports.
import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { House, Upload } from "lucide-react";
import { Bulle, classesBouton } from "@/components/ui";
import { margeVariable, totalCharges } from "@/lib/budget";
import { COULEURS_JAUGE, etatsEnveloppes, joursRestants, pourcent, resteAVivre } from "@/lib/calculs";
import { aujourdhui, dateLongue, decalerMois, libelleMois, moisCourant } from "@/lib/dates";
import { db, type Mois } from "@/lib/db";
import { depensesDuMois } from "@/lib/depenses";
import { euros, eurosCourt, eurosSigne } from "@/lib/money";

export default function PageBilan() {
  return (
    <Suspense>
      <Bilan />
    </Suspense>
  );
}

function Bilan() {
  const enCours = moisCourant();
  const parametre = useSearchParams().get("mois");
  const autre = parametre && /^\d{4}-\d{2}$/.test(parametre) && parametre < enCours ? parametre : decalerMois(enCours, -1);
  const [mois, setMois] = useState<Mois>(parametre === autre ? autre : enCours);
  const estEnCours = mois === enCours;
  const jour = aujourdhui();

  const donnees = useLiveQuery(async () => {
    const [enveloppes, depenses, charges, marge, importees] = await Promise.all([
      db.enveloppes.orderBy("ordre").toArray(),
      depensesDuMois(mois),
      db.chargesFixes.toArray(),
      margeVariable(),
      db.importees.where("mois").equals(mois).toArray(),
    ]);
    return { etats: etatsEnveloppes(enveloppes, depenses, mois), charges, marge, importees };
  }, [mois]);

  if (!donnees) return null;
  const etats = donnees.etats.filter((e) => e.budget > 0 || e.depense > 0);
  const prevu = etats.reduce((s, e) => s + e.budget, 0);
  const reel = etats.reduce((s, e) => s + e.depense, 0);
  const ecart = prevu - reel;
  const depassees = etats.filter((e) => e.reste < 0);
  const proches = etats.filter((e) => e.jauge === "warn");
  const jours = joursRestants(jour);

  let titre: string;
  let sousTitre: string;
  if (etats.length === 0) {
    titre = `Pas de budget en ${libelleMois(mois).toLowerCase()}.`;
    sousTitre = estEnCours ? "Prépare ton budget du mois dans l'onglet Budget." : "Ce mois-là n'a ni budget ni dépense enregistrés.";
  } else if (estEnCours) {
    const reste = resteAVivre(prevu, reel);
    titre = reste >= 0 ? `Il te reste ${euros(reste)} pour ${jours > 1 ? `les ${jours} derniers jours` : "le dernier jour"}.` : `Tu as dépassé ton budget de ${euros(-reste)}.`;
    const parties: string[] = [];
    if (depassees.length)
      parties.push(`${depassees.map((d) => d.enveloppe.nom).join(" et ")} ${depassees.length > 1 ? "sont déjà dépassées" : "est déjà dépassée"}.`);
    if (proches.length) parties.push(`${proches.map((p) => `${p.enveloppe.nom} approche de sa limite (${pourcent(p.ratio)})`).join(", ")}.`);
    sousTitre = parties.join(" ") || "Toutes tes enveloppes sont dans le vert.";
  } else {
    titre = ecart >= 0 ? `Tu as économisé ${eurosCourt(ecart)} ce mois-ci.` : `Tu as dépassé de ${eurosCourt(-ecart)} ce mois-ci.`;
    sousTitre = depassees.length
      ? `${depassees.map((d) => `${d.enveloppe.nom} a dépassé de ${euros(-d.reste)}`).join(", ")}.${depassees.length < etats.length ? " Toutes les autres enveloppes sont restées dans le vert." : ""}`
      : "Toutes tes enveloppes sont restées dans le vert.";
  }

  // Charges fixes : prévu (jusqu'à aujourd'hui pour le mois en cours) et prélevé d'après les imports.
  const prelevements = donnees.importees.filter((i) => i.type === "charge");
  const chargesConnues = prelevements.length > 0;
  const jourDuMois = Number(jour.slice(8, 10));
  const chargesPrevues = estEnCours ? donnees.charges.filter((c) => c.jour <= jourDuMois) : donnees.charges;
  const chPrevu = totalCharges(chargesPrevues) + (estEnCours ? 0 : donnees.marge);
  const chReel = -prelevements.reduce((s, i) => s + i.montant, 0);
  const aVenir = donnees.charges.filter((c) => c.jour > jourDuMois);
  const dateJour = dateLongue(jour).split(" ").slice(1, 3).join(" ");

  const max = Math.max(1, ...etats.map((e) => Math.max(e.budget, e.depense)));
  const grille = "grid grid-cols-[minmax(0,1fr)_68px_68px_72px] gap-1.5";

  return (
    <section className="flex flex-col gap-3.5">
      <h1 className="pt-1 text-2xl font-bold tracking-tight">Bilan du mois</h1>

      <div role="group" aria-label="Mois du bilan" className="flex gap-0.5 rounded-full border border-line bg-surface2 p-1">
        {[autre, enCours].map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={m === mois}
            onClick={() => setMois(m)}
            className={`min-h-10 flex-1 rounded-full text-sm ${m === mois ? "bg-ink font-semibold text-ink-text" : "font-medium text-muted"}`}
          >
            {libelleMois(m).split(" ")[0]}
            {m === enCours ? " · en cours" : ""}
          </button>
        ))}
      </div>

      <div className="hero p-[18px]">
        <p className="text-[22px] leading-[1.28] font-semibold tracking-tight">{titre}</p>
        <p className="mt-2 text-[13.5px] leading-normal opacity-80">{sousTitre}</p>
        <div className="mt-4 mb-3 h-px bg-white/15" />
        <div className="grid grid-cols-2 gap-3">
          <div>
            <p className="text-[12.5px] opacity-70">Total prévu</p>
            <p className="num mt-[3px] text-[17px] font-semibold">{euros(prevu)}</p>
          </div>
          <div>
            <p className="text-[12.5px] opacity-70">{estEnCours ? "Dépensé à ce jour" : "Total réel"}</p>
            <p className="mt-[3px] flex items-center gap-2">
              <span className="num text-[17px] font-semibold">{euros(reel)}</span>
              <span
                className="num rounded-full px-[7px] py-0.5 text-[11.5px] font-semibold"
                style={{ background: "rgba(255,255,255,.14)", color: ecart < 0 ? "#FFB4B4" : "#9BF0BC" }}
              >
                {eurosSigne(ecart)}
              </span>
            </p>
          </div>
        </div>
      </div>

      {etats.length > 0 ? (
        <>
          <div className="card p-4">
            <div className="mb-2.5 flex items-center justify-between">
              <h2 className="text-[15px] font-semibold tracking-tight">Prévu et réel</h2>
              <div className="flex gap-3 text-xs text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-line" />
                  Prévu
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-accent" />
                  Réel
                </span>
              </div>
            </div>
            <div
              role="img"
              aria-label={etats.map((e) => `${e.enveloppe.nom} : ${euros(e.depense)} sur ${euros(e.budget)}`).join(", ")}
            >
              <div className="flex h-[150px] items-end gap-1.5 border-b border-line">
                {etats.map((e) => (
                  <div key={e.enveloppe.id} className="flex h-full flex-1 items-end justify-center gap-[3px]">
                    <div className="w-3.5 rounded-t-md bg-line" style={{ height: Math.max(2, Math.round((e.budget / max) * 136)) }} />
                    <div
                      className="w-3.5 rounded-t-md"
                      style={{
                        height: Math.max(2, Math.round((e.depense / max) * 136)),
                        background: e.jauge === "ok" ? "var(--accent)" : COULEURS_JAUGE[e.jauge].barre,
                      }}
                    />
                  </div>
                ))}
              </div>
              <div className="mt-1.5 flex gap-1.5">
                {etats.map((e) => (
                  <div key={e.enveloppe.id} className="flex-1 truncate text-center text-[11px] text-muted">
                    {e.enveloppe.nom.length > 7 ? `${e.enveloppe.nom.slice(0, 6)}.` : e.enveloppe.nom}
                  </div>
                ))}
              </div>
            </div>
            <p className="mt-2.5 text-xs text-muted">
              Les barres réelles virent à l&apos;orange puis au rouge quand une enveloppe approche ou dépasse son plafond.
            </p>
          </div>

          <div className="card px-4 py-1">
            <div className={`${grille} border-b border-line py-3 text-xs font-medium text-muted`}>
              <span>Enveloppe</span>
              <span className="text-right">Prévu</span>
              <span className="text-right">Réel</span>
              <span className="text-right">Écart</span>
            </div>
            {etats.map((e) => (
              <div key={e.enveloppe.id} className={`${grille} items-center border-b border-line py-[11px] text-[13.5px]`}>
                <span className="truncate font-semibold">{e.enveloppe.nom}</span>
                <span className="num text-right text-muted">{eurosCourt(e.budget)}</span>
                <span className="num text-right">{eurosCourt(e.depense)}</span>
                <span className="num text-right font-semibold" style={{ color: couleurEcart(e.reste) }}>
                  {eurosSigne(e.reste)}
                </span>
              </div>
            ))}
            <div className={`${grille} items-center py-[13px] text-[13.5px] font-semibold`}>
              <span>Total</span>
              <span className="num text-right">{eurosCourt(prevu)}</span>
              <span className="num text-right">{eurosCourt(reel)}</span>
              <span className="num text-right" style={{ color: couleurEcart(ecart) }}>
                {eurosSigne(ecart)}
              </span>
            </div>
          </div>
        </>
      ) : (
        <div className="card p-4 text-sm leading-normal text-muted">
          Aucun budget ni dépense en {libelleMois(mois).toLowerCase()}.
        </div>
      )}

      <div className="card flex flex-col gap-2.5 p-4">
        <div className="flex items-center gap-3">
          <Bulle Icone={House} couleur="var(--accent)" />
          <h2 className="flex-1 text-[15px] font-semibold tracking-tight">Charges fixes</h2>
          {chargesConnues && (
            <span
              className="num rounded-full px-2 py-[3px] text-xs font-semibold"
              style={{
                background: chPrevu - chReel < 0 ? "var(--over-soft)" : "var(--ok-soft)",
                color: chPrevu - chReel < 0 ? "var(--over-text)" : "var(--ok-text)",
              }}
            >
              {eurosSigne(chPrevu - chReel)}
            </span>
          )}
        </div>
        {chargesConnues ? (
          <>
            <div className="flex justify-between text-sm">
              <span className="text-muted">{estEnCours ? `Prévu au ${dateJour}` : "Prévu"}</span>
              <span className="num font-semibold">{euros(chPrevu)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted">{estEnCours ? `Prélevé au ${dateJour}` : "Prélevé"}</span>
              <span className="num font-semibold">{euros(chReel)}</span>
            </div>
            <p className="text-[12.5px] leading-snug text-muted">
              {estEnCours && aVenir.length > 0
                ? `${aVenir.length} prélèvement${aVenir.length > 1 ? "s" : ""} encore à venir (${euros(totalCharges(aVenir))}).`
                : chReel === chPrevu
                  ? "Prélèvements conformes au prévu."
                  : chReel > chPrevu
                    ? `${euros(chReel - chPrevu)} de plus que prévu : vérifie les montants dans Charges fixes.`
                    : `${euros(chPrevu - chReel)} de moins que prévu.`}
            </p>
          </>
        ) : (
          <>
            <p className="text-[13.5px] leading-snug text-muted">Les prélèvements réels apparaîtront après l&apos;import de ton relevé.</p>
            <Link href="/import/" className={classesBouton.secondaire}>
              <Upload size={18} aria-hidden="true" />
              Importer mon relevé
            </Link>
          </>
        )}
      </div>
    </section>
  );
}

const couleurEcart = (c: number) => (c < 0 ? "var(--over-text)" : c > 0 ? "var(--ok-text)" : "var(--muted)");
