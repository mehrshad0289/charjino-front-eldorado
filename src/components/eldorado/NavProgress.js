"use client";

import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { doneNavProgress } from "@/lib/nav-progress";

/* Completes the top navigation bar when the destination route commits.
   Start is fired from instrumentation-client (onRouterTransitionStart). */

export default function NavProgress() {
  const pathname = usePathname();
  const query = useSearchParams().toString();

  useEffect(() => {
    doneNavProgress();
  }, [pathname, query]);

  return null;
}
