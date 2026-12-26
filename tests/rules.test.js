import test from "node:test";
import assert from "node:assert/strict";
import * as r from "../web/rules.js";

// [rule, headline, abstract, should it fire?]
const cases = [
  [r.animalStudy, "Chocolate helps memory", "We studied 20 mice.", true],
  [r.animalStudy, "Chocolate helps memory in mice", "We studied 20 mice.", false],
  [r.animalStudy, "Survival improves", "Survival rates rose.", false],
  [r.labStudy, "Extract kills cancer", "Effects were seen in vitro.", true],
  [r.labStudy, "Extract kills cancer cells in lab", "Effects were seen in vitro.", false],
  [r.smallSample, "x", "We enrolled 18 patients.", true],
  [r.smallSample, "x", "We enrolled 1,200 patients, including 30 children.", false],
  [r.smallSample, "x", "The mean age was 30 years.", false],
  [r.earlyWork, "Diet cures diabetes", "This pilot study tested a diet.", true],
  [r.earlyWork, "Early study tests diet", "This pilot study tested a diet.", false],
  [r.shortDuration, "x", "In a 3-week trial, weight fell.", true],
  [r.shortDuration, "x", "Recurrence was lower at 12 weeks.", false],
  [r.shortDuration, "x", "We examined 10-day-old infants.", false],
  [r.notPeerReviewed, "Vaccine works", "This preprint reports results.", true],
  [r.notPeerReviewed, "Preprint: vaccine works", "This preprint reports results.", false],
  [r.funding, "x", "This work was funded by a dairy company.", true],
  [r.funding, "x", "We measured dairy intake.", false],
];

for (const [rule, headline, abstract, fires] of cases) {
  test(`${rule.name || "rule"} ${fires ? "fires" : "stays quiet"}: ${abstract}`, () => {
    assert.equal(Boolean(rule(headline, abstract)), fires);
  });
}

test("dark chocolate example raises four flags", () => {
  const flags = r.runRules("Compound in dark chocolate cures memory loss!",
    "In a 3-week pilot study of 20 mice, a dark chocolate extract was linked to slightly better maze performance.");
  assert.deepEqual(flags.map((f) => f.id), ["animal", "sample", "early", "duration"]);
});
