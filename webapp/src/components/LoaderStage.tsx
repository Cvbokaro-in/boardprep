import Logo from "@/components/Logo";

/*
 * What both loading screens show: the owl on an orange tile (like the portraits on /team), the name and a progress bar.
 * Pass `progress` (0 to 100) to drive the bar; without it the bar fills by itself in CSS. Styles: panel-loader.css.
 */
export default function LoaderStage({ progress }: { progress?: number }) {
  const driven = progress !== undefined;
  const pct = driven ? Math.max(0, Math.min(100, progress)) : 0;
  return (
    <div className="bp-stage">
      <div className="bp-tile">
        <Logo size="splash" words={false} />
      </div>
      <p className="bp-name" aria-hidden="true">
        Board<span>Prep</span>
      </p>
      <div
        className={`bp-track${driven ? "" : " is-auto"}`}
        {...(driven
          ? {
              role: "progressbar",
              "aria-valuemin": 0,
              "aria-valuemax": 100,
              "aria-valuenow": Math.round(pct),
              "aria-label": "Loading progress",
            }
          : {})}
      >
        <i style={driven ? { transform: `scaleX(${pct / 100})` } : undefined} />
      </div>
    </div>
  );
}
