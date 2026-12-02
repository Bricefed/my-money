import type { DateISO } from "@/lib/db";
import { ajouterJours, enDate } from "@/lib/dates";
import type { Periode } from "@/lib/periode";

const JOURS = ["L", "M", "M", "J", "V", "S", "D"];

/** Calendrier de la période : jours de paye en couleur, point sous les jours de dépense. */
export function Calendrier({ periode, aujourdhui, joursDepense }: { periode: Periode; aujourdhui: DateISO; joursDepense: Set<DateISO> }) {
  const jours: DateISO[] = [];
  for (let d = periode.debut; d <= periode.prochainePaye; d = ajouterJours(d, 1)) jours.push(d);
  const decalage = (enDate(periode.debut).getDay() + 6) % 7; // lundi en premier

  return (
    <div className="grid grid-cols-7 gap-y-0.5 text-center">
      {JOURS.map((j, i) => (
        <span key={i} className="pb-1 text-[10px] font-medium text-faint">
          {j}
        </span>
      ))}
      {Array.from({ length: decalage }, (_, i) => (
        <span key={`vide-${i}`} />
      ))}
      {jours.map((d) => {
        const paye = d === periode.debut || d === periode.prochainePaye;
        const auj = d === aujourdhui;
        const passe = d < aujourdhui;
        const numero = Number(d.slice(8));
        return (
          <div key={d} className="flex flex-col items-center gap-0.5">
            <span
              className={`num flex h-7 w-7 items-center justify-center rounded-full text-[12px] ${
                paye ? "bg-accent font-semibold text-white" : auj ? "font-semibold ring-[1.5px] ring-fg" : passe ? "text-faint" : ""
              }`}
              aria-label={paye ? `${numero}, jour de paye` : undefined}
            >
              {numero}
            </span>
            <span aria-hidden="true" className={`h-1 w-1 rounded-full ${joursDepense.has(d) ? "bg-fg" : ""}`} />
          </div>
        );
      })}
    </div>
  );
}
