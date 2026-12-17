import { test } from "node:test";
import assert from "node:assert/strict";
import {
  majority,
  winnerIndex,
  validateAmount,
  contributionMemo,
} from "../src/arisan.js";

test("majority is a strict majority", () => {
  assert.equal(majority(2), 2);
  assert.equal(majority(3), 2);
  assert.equal(majority(4), 3);
  assert.equal(majority(5), 3);
  assert.equal(majority(10), 6);
  assert.throws(() => majority(1));
});

test("rotation pays everyone exactly once per cycle", () => {
  const winners = [1, 2, 3, 4].map((r) => winnerIndex(r, 4));
  assert.deepEqual(winners, [0, 1, 2, 3]);
  assert.equal(winnerIndex(5, 4), 0); // next cycle
  assert.throws(() => winnerIndex(0, 4));
});

test("amount validation follows Stellar precision", () => {
  assert.equal(validateAmount("10"), "10");
  assert.equal(validateAmount("0.5"), "0.5");
  assert.equal(validateAmount("1.0000001"), "1.0000001");
  assert.throws(() => validateAmount("0"));
  assert.throws(() => validateAmount("-5"));
  assert.throws(() => validateAmount("1.00000001")); // 8 decimals
  assert.throws(() => validateAmount("abc"));
});

test("contribution memo fits Stellar's 28-byte limit", () => {
  assert.ok(Buffer.byteLength(contributionMemo(12)) <= 28);
});
