import test from "node:test";
import assert from "node:assert/strict";
import { conclusionSentences } from "../web/claim.js";

test("uses the text under a conclusion heading", () => {
  assert.deepEqual(
    conclusionSentences("We tested a diet. Conclusions: It may help. Funding: A trust."),
    ["It may help."]);
});

test("falls back to the last two sentences, skipping funding", () => {
  assert.deepEqual(
    conclusionSentences("We asked adults. Coffee was linked to sleep. More work is needed. Funded by a trust."),
    ["Coffee was linked to sleep.", "More work is needed."]);
});
