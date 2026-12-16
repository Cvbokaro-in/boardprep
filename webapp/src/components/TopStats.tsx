"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Icon from "@/components/Icon";
import StatOrb from "@/components/StatOrb";
import { apiCall } from "@/lib/apiAuth";
import type { LeaderboardData } from "@/functions/leaderboard";

/*
 * Two small badges in the top bar for students: the day streak and the class rank. The rank rewards consistency
 * (streak, active days, tests, daily questions, revision sheets, papers), not only marks. Tap either to open the leaderboard.
 */
export default function TopStats() {
  const router = useRouter();
  const [data, setData] = useState<LeaderboardData | null>(null);

  useEffect(() => {
    let alive = true;
    apiCall<LeaderboardData>("/api/leaderboard")
      .then((d) => alive && d && setData(d))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  const streak = data?.me?.streak ?? 0;
  const rank = data?.classRank ?? 0;
  const go = () => router.push("/student/leaderboard");

  return (
    <div className="top-stats" aria-label="Your streak and rank">
      <StatOrb
        tone="streak"
        value={streak}
        tip={streak === 1 ? "1 day streak" : `${streak} day streak`}
        onActivate={go}
      >
        <Icon name="flame" size={16} />
      </StatOrb>
      <StatOrb
        tone="xp"
        value={rank}
        tip={rank ? `Rank ${rank} of ${data?.classSize ?? 0} in Class ${data?.classLevel}` : "Study today to get ranked"}
        onActivate={go}
      >
        <Icon name="trophy" size={16} />
      </StatOrb>
    </div>
  );
}
