/** Écran provisoire, remplacé au fil des étapes. */
export function EcranAVenir({ titre, etape }: { titre: string; etape: number }) {
  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold tracking-tight">{titre}</h1>
      <div className="card p-5 text-sm text-muted">Cet écran arrive à l&apos;étape {etape}.</div>
    </section>
  );
}
