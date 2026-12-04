"use client";

import { useEffect, useRef } from "react";
import { trackBeginCheckout, trackPurchase, trackViewItem } from "@/lib/ga-events";

export function GaViewItem({ item }) {
  useEffect(() => {
    if (!item?.item_id) return undefined;
    trackViewItem(item);
    return undefined;
  }, [item?.item_id, item?.price, item?.quantity, item?.item_name]);

  return null;
}

export function GaBeginCheckout({ items, valueToman, coupon }) {
  const sent = useRef(false);

  useEffect(() => {
    if (sent.current) return undefined;
    const list = Array.isArray(items) ? items.filter((row) => row?.item_id) : [];
    if (!list.length) return undefined;
    sent.current = true;
    trackBeginCheckout({ items: list, valueToman, coupon });
    return undefined;
  }, [items, valueToman, coupon]);

  return null;
}

export function GaPurchase({ enabled, transaction_id, items, valueToman, coupon }) {
  useEffect(() => {
    if (!enabled) return undefined;
    trackPurchase({ transaction_id, items, valueToman, coupon });
    return undefined;
  }, [enabled, transaction_id, items, valueToman, coupon]);

  return null;
}
