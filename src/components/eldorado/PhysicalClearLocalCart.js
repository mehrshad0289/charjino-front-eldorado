"use client";

import { useEffect } from "react";
import { clearPhysicalLocalCart } from "../../lib/physical-cart-local";

export default function PhysicalClearLocalCart({ enabled }) {
  useEffect(() => {
    if (enabled) clearPhysicalLocalCart();
  }, [enabled]);
  return null;
}
