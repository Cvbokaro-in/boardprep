"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { savedHome } from "@/lib/savedHome";
import Icon from "@/components/Icon";

const never = () => () => undefined;

/* "Log in", or "Open dashboard" for someone who is already signed in on this browser. */
export default function HomeLink({ className }: { className: string }) {
  const home = useSyncExternalStore(never, savedHome, () => null);
  return (
    <Link className={className} href={home ?? "/login"}>
      {home ? "Open dashboard" : "Log in"} <Icon name="chevron" size={16} />
    </Link>
  );
}
