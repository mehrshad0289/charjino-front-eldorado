const DEVICE_FIELD = new Set(["gamedevice", "game_device"]);

function asRecord(value) {
  return value && typeof value === "object" ? value : {};
}

export function catalogVisibleInputFields(fields, values) {
  const device = String(asRecord(values).gameDevice || asRecord(values).game_device || "").trim();
  return (Array.isArray(fields) ? fields : [])
    .map((raw) => asRecord(raw))
    .filter((field) => {
      const name = String(field.name || field.key || "")
        .trim()
        .toLowerCase();
      if (!name || DEVICE_FIELD.has(name)) return false;
      const forDevices = Array.isArray(field.forDevices) ? field.forDevices : [];
      if (forDevices.length === 0) return true;
      return device !== "" && forDevices.includes(device);
    });
}

export function catalogInputFields(product) {
  return catalogVisibleInputFields(product?.inputFields, {});
}

export function catalogCheckoutInputFields(sku, product) {
  const skuFields = Array.isArray(sku?.inputFields) ? sku.inputFields : [];
  if (skuFields.length > 0) {
    return catalogVisibleInputFields(skuFields, {});
  }
  return catalogInputFields(product);
}
