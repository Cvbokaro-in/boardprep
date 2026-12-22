import type { ReactNode } from "react";

/* A number in a stat card. Until the data is here it shows a grey bar, never a 0 that looks like a real count. */
export default function StatValue({ loading, children }: { loading: boolean; children: ReactNode }) {
  return loading ? <span className="stat-skel" role="img" aria-label="Loading" /> : <>{children}</>;
}
