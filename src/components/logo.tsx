export function Logo({ light = false, compact = false }: { light?: boolean; compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className="grid size-9 place-items-center rounded-md bg-ember text-lg font-display font-extrabold text-white">
        D
      </span>
      <span className={light ? "text-white" : "text-ink"}>
        <span className={`block font-display text-[1.7rem] font-extrabold italic leading-none ${compact ? "text-2xl" : ""}`}>
          DAM<span className="text-ember-bright">CAR</span>
        </span>
        {!compact && (
          <span className={`mt-0.5 block text-[11px] font-semibold uppercase tracking-[0.18em] ${light ? "text-foam" : "text-ink-soft"}`}>
            Autopartes
          </span>
        )}
      </span>
    </span>
  );
}
