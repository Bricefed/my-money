import type { DateISO } from "@/lib/db";
import { ajouterJours, enDate } from "@/lib/dates";
import type { Periode } from "@/lib/periode";

const JOURS = ["L", "M", "M", "J", "V", "S", "D"];

/**
 * Calendrier de la période : jours de paye en couleur, points sous les jours de dépense
 * (plein) et de prélèvement (gris). Chaque jour se touche pour voir ses opérations.
 */
export function Calendrier({
  periode,
  aujourdhui,
  joursDepense,
  joursPrelevement,
  selection,
  onChoisir,
}: {
  periode: Periode;
  aujourdhui: DateISO;
  joursDepense: Set<DateISO>;
  joursPrelevement: Set<DateISO>;
  selection: DateISO | null;
  onChoisir: (d: DateISO | null) => void;
}) {
  const jours: DateISO[] = [];
  for (let d = periode.debut; d <= periode.prochainePaye; d = ajouterJours(d, 1)) jours.push(d);
  const decalage = (enDate(periode.debut).getDay() + 6) % 7; // lundi en premier

  return (
    <div>
      <div className="grid grid-cols-7 gap-y-0.5 text-center">
        {JOURS.map((j, i) => (
          <span key={i} className="pb-1 text-[11px] font-medium text-muted">
            {j}
          </span>
        ))}
        {Array.from({ length: decalage }, (_, i) => (
          <span key={`vide-${i}`} />
        ))}
        {jours.map((d) => {
          const paye = d === periode.debut || d === periode.prochainePaye;
          const choisi = d === selection;
          const numero = Number(d.slice(8));
          const couleur = paye
            ? "bg-accent font-semibold text-white"
            : choisi
              ? "bg-fg font-semibold text-bg"
              : d === aujourdhui
                ? "font-semibold ring-[1.5px] ring-fg"
                : d < aujourdhui
                  ? "text-muted"
                  : "";
          return (
            <button
              key={d}
              type="button"
              onClick={() => onChoisir(choisi ? null : d)}
              aria-pressed={choisi}
              aria-label={`${numero}${paye ? ", jour de paye" : ""}${joursDepense.has(d) ? ", dépenses" : ""}${joursPrelevement.has(d) ? ", prélèvement" : ""}`}
              className="flex flex-col items-center gap-0.5 py-0.5"
            >
              <span
                className={`num flex h-8 w-8 items-center justify-center rounded-full text-[13px] ${couleur} ${choisi && paye ? "ring-2 ring-fg ring-offset-2 ring-offset-card" : ""}`}
              >
                {numero}
              </span>
              <span aria-hidden="true" className="flex h-1 gap-0.5">
                {joursDepense.has(d) && <span className="h-1 w-1 rounded-full bg-fg" />}
                {joursPrelevement.has(d) && <span className="h-1 w-1 rounded-full bg-faint" />}
              </span>
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex justify-center gap-4 text-[12px] text-muted">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-accent" /> Paye
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-fg" /> Dépense
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-faint" /> Prélèvement
        </span>
      </div>
    </div>
  );
}
