import assert from "node:assert/strict";
import { test } from "node:test";
import { bindUnlockPayButtonOnReturn } from "./useUnlockPayButtonOnReturn.js";

test("pageshow after gateway back clears pay-button loading", () => {
  let loading = true;
  const target = new EventTarget();
  const stop = bindUnlockPayButtonOnReturn((next) => {
    loading = next;
  }, target);
  target.dispatchEvent(new Event("pageshow"));
  assert.equal(loading, false);
  stop();
  loading = true;
  target.dispatchEvent(new Event("pageshow"));
  assert.equal(loading, true);
});
