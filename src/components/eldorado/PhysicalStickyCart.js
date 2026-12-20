"use client";

import { useEffect, useRef, useState } from "react";

export default function PhysicalStickyCart({ children }) {
  const sentinelRef = useRef(null);
  const [stuck, setStuck] = useState(false);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return undefined;
    const observer = new IntersectionObserver((entries) => {
      setStuck(!entries[0]?.isIntersecting);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <div ref={sentinelRef}>{children}</div>
      {stuck ? (
        <div className="fixed inset-x-0 bottom-0 z-50 bg-white p-4 shadow-[rgba(9,9,11,0.08)_0px_-4px_12px_0px] lg:hidden">
          {children}
        </div>
      ) : null}
    </>
  );
}
