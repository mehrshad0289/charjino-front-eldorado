import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogCheckoutInputFields } from "./catalog-checkout-fields.js";

test("login pack checkout keeps email, password, and server from the SKU", () => {
  const fields = catalogCheckoutInputFields(
    {
      inputFields: [
        { name: "email", label: "ایمیل حساب بازی", required: true },
        { name: "password", label: "رمز عبور حساب بازی", required: true },
        { name: "server", label: "سرور", required: true },
      ],
    },
    { inputFields: [{ name: "player_id", label: "شناسه بازیکن", required: true }] },
  );
  assert.deepEqual(
    fields.map((field) => field.name),
    ["email", "password", "server"],
  );
});

test("player-id packs still use the host product fields", () => {
  const fields = catalogCheckoutInputFields(
    { inputFields: [] },
    { inputFields: [{ name: "player_id", label: "شناسه بازیکن", required: true }] },
  );
  assert.deepEqual(
    fields.map((field) => field.name),
    ["player_id"],
  );
});
