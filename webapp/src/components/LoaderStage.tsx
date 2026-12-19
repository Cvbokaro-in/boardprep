import Logo from "@/components/Logo";

/*
 * What the loading screen between sign-in and the dashboard shows: the owl on an orange tile (like the portraits on /team), the
 * name and a progress bar (0 to 100). Styles: panel-loader.css. The landing page has its own opening clip, EntryIntro.
 */
export default function LoaderStage({ progress }: { progress: number }) {
  const pct = Math.max(0, Math.min(100, progress));
  return (
    <div className="bp-stage">
      <div className="bp-tile">
        <Logo size="splash" words={false} />
      </div>
      <p className="bp-name" aria-hidden="true">
        Board<span>Prep</span>
      </p>
      <div
        className="bp-track"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pct)}
        aria-label="Loading progress"
      >
        <i style={{ transform: `scaleX(${pct / 100})` }} />
      </div>
    </div>
  );
}
