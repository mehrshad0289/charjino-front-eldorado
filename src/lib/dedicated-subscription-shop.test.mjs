import assert from "node:assert/strict";
import { test } from "node:test";
import {
  dedicatedSubscriptionHub,
  dedicatedSubscriptionPath,
  giftCardPathToDedicatedShop,
} from "./dedicated-subscription-shop.js";

test("plus and game pass are dedicated shops, not gift-card region grids", () => {
  assert.equal(dedicatedSubscriptionHub("playstation-plus"), "/playstation-plus");
  assert.equal(dedicatedSubscriptionHub("ps-plus"), "/playstation-plus");
  assert.equal(dedicatedSubscriptionHub("xbox-game-pass"), "/xbox-game-pass");
  assert.equal(dedicatedSubscriptionHub("playstation"), "");
  assert.equal(dedicatedSubscriptionHub("xbox"), "");
  assert.equal(dedicatedSubscriptionHub("xbox-game-pass-eu"), "");
});

test("gift-card aliases of dedicated shops fold onto the live hub", () => {
  assert.equal(giftCardPathToDedicatedShop("/gift-card/playstation-plus"), "/playstation-plus");
  assert.equal(
    giftCardPathToDedicatedShop("/gift-card/playstation-plus/essential-1-months"),
    "/playstation-plus/essential-1-months",
  );
  assert.equal(giftCardPathToDedicatedShop("/gift-card/ps-plus"), "/playstation-plus");
  assert.equal(giftCardPathToDedicatedShop("/gift-card/xbox-game-pass"), "/xbox-game-pass");
  assert.equal(
    giftCardPathToDedicatedShop("/gift-card/xbox-game-pass/xbox-game-pass-1-months"),
    "/xbox-game-pass/xbox-game-pass-1-months",
  );
  assert.equal(giftCardPathToDedicatedShop("/gift-card/xbox-game-pass-eu"), "");
  assert.equal(giftCardPathToDedicatedShop("/gift-card/xbox-game-pass-eu/xbox-game-pass-1-months"), "");
  assert.equal(giftCardPathToDedicatedShop("/gift-card/playstation"), "");
  assert.equal(dedicatedSubscriptionPath("playstation-plus", "essential-1-months"), "/playstation-plus/essential-1-months");
});
