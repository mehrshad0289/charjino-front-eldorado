"use client";

import { useEffect, useState } from "react";
import ShopNoResults from "./ShopNoResults";
import { FA } from "./data/faCopy";
import CheckoutForm from "../../app/physical/checkout/CheckoutForm";
import {
  mapServerPhysicalCartRows,
  readPhysicalLocalCart,
  readPhysicalLocalCoupon,
  replacePhysicalLocalCart,
} from "../../lib/physical-cart-local";
import { loadPhysicalCart, syncPhysicalLocalCart } from "../../actions/physical.actions";

const LOGIN = "/login?next=/physical/checkout";

export default function PhysicalCheckoutClient({ addresses, provinces, signedIn = false }) {
  const [ready, setReady] = useState(false);
  const [rows, setRows] = useState([]);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      let local = readPhysicalLocalCart();
      if (!signedIn) {
        if (cancelled) return;
        setRows(local);
        setReady(true);
        return;
      }
      if (local.length === 0) {
        const server = await loadPhysicalCart();
        if (server?.unauthorized) {
          window.location.href = LOGIN;
          return;
        }
        if (server?.ok) {
          const mapped = mapServerPhysicalCartRows(server.data);
          if (mapped.length) {
            replacePhysicalLocalCart(mapped);
            local = mapped;
          }
        }
      }
      if (cancelled) return;
      setRows(local);
      if (local.length === 0) {
        setReady(true);
        return;
      }
      const synced = await syncPhysicalLocalCart(local, readPhysicalLocalCoupon());
      if (cancelled) return;
      if (synced?.unauthorized) {
        window.location.href = LOGIN;
        return;
      }
      if (!synced?.ok) {
        setError(synced?.message || "درخواست انجام نشد");
        setReady(true);
        return;
      }
      setPreview(synced.data);
      setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [signedIn]);

  if (!ready) {
    return (
      <main className="mx-auto w-full max-w-[1100px] px-4 py-8">
        <p className="text-start text-[14px] text-graytext">در حال آماده‌سازی تسویه...</p>
      </main>
    );
  }

  if (rows.length === 0) {
    return (
      <main className="mx-auto w-full max-w-[1100px] px-4 py-8">
        <ShopNoResults title="سبد خرید شما خالی است." text={FA.nothingFoundHint} />
      </main>
    );
  }

  if (error) {
    return (
      <main className="mx-auto w-full max-w-[1100px] px-4 py-8">
        <p className="text-start text-[14px] text-red-600">{error}</p>
      </main>
    );
  }

  return (
    <CheckoutForm
      rows={rows}
      preview={preview}
      addresses={addresses}
      provinces={provinces}
      signedIn={signedIn}
      onPreview={setPreview}
    />
  );
}
