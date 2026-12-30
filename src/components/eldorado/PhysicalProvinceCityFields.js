"use client";

import { useEffect, useState } from "react";
import EldSelect from "./EldSelect";
import { loadPhysicalCities, loadPhysicalProvinces } from "../../actions/physical.actions";

function placeRows(rows) {
  return (Array.isArray(rows) ? rows : [])
    .map((row) => ({
      id: Number(row?.id) || 0,
      name: String(row?.name || "").trim(),
    }))
    .filter((row) => row.id && row.name);
}

function toOptions(rows) {
  return placeRows(rows).map((row) => ({ value: row.id, label: row.name }));
}

export default function PhysicalProvinceCityFields({
  provinceId = 0,
  cityId = 0,
  provinces: provincesProp = [],
  disabled = false,
  onChange,
  onUnauthorized,
}) {
  const [provinces, setProvinces] = useState(() => placeRows(provincesProp));
  const [cities, setCities] = useState([]);
  const [loadingCities, setLoadingCities] = useState(false);

  useEffect(() => {
    setProvinces(placeRows(provincesProp));
  }, [provincesProp]);

  useEffect(() => {
    if (provinces.length > 0) return undefined;
    let cancelled = false;
    (async () => {
      const result = await loadPhysicalProvinces();
      if (cancelled) return;
      if (result?.unauthorized) {
        onUnauthorized?.();
        return;
      }
      if (result?.ok) setProvinces(placeRows(result.data));
    })();
    return () => {
      cancelled = true;
    };
  }, [provinces.length, onUnauthorized]);

  useEffect(() => {
    const id = Number(provinceId) || 0;
    if (!id) {
      setCities([]);
      setLoadingCities(false);
      return undefined;
    }
    let cancelled = false;
    setLoadingCities(true);
    (async () => {
      const result = await loadPhysicalCities(id);
      if (cancelled) return;
      setLoadingCities(false);
      if (result?.unauthorized) {
        onUnauthorized?.();
        return;
      }
      setCities(result?.ok ? placeRows(result.data) : []);
    })();
    return () => {
      cancelled = true;
    };
  }, [provinceId, onUnauthorized]);

  return (
    <>
      <div>
        <span className="mb-1 block text-start text-sm font-bold text-nav">استان</span>
        <EldSelect
          options={toOptions(provinces)}
          value={provinceId || ""}
          onChange={(next) => {
            const id = Number(next) || 0;
            const name = provinces.find((row) => row.id === id)?.name || "";
            onChange?.({
              province_id: id,
              province: name,
              city_id: 0,
              city: "",
            });
          }}
          ariaLabel="استان"
          placeholder="انتخاب کن"
          disabled={disabled || provinces.length === 0}
        />
      </div>
      <div>
        <span className="mb-1 block text-start text-sm font-bold text-nav">شهر</span>
        <EldSelect
          options={toOptions(cities)}
          value={cityId || ""}
          onChange={(next) => {
            const id = Number(next) || 0;
            const name = cities.find((row) => row.id === id)?.name || "";
            onChange?.({
              city_id: id,
              city: name,
            });
          }}
          ariaLabel="شهر"
          placeholder="انتخاب کن"
          disabled={disabled || !provinceId || loadingCities}
        />
      </div>
    </>
  );
}
