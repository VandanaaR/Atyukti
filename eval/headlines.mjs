// Scores eval/headline_pairs.csv with the same model and code as the web page.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { AutoTokenizer, AutoModelForSequenceClassification, env } from "@huggingface/transformers";
import { conclusionSentences } from "../web/claim.js";

env.allowRemoteModels = false;
env.localModelPath = fileURLToPath(new URL("../web/models/", import.meta.url));

function parseCsv(text) {
  const rows = [];
  let row = [], cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (text[i + 1] === '"') { cell += '"'; i++; }
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
    else if (c !== "\r") cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [head, ...body] = rows;
  return body.filter((r) => r.length === head.length)
    .map((r) => Object.fromEntries(head.map((name, i) => [name.replace(/^\uFEFF/, ""), r[i]])));
}

const tokenizer = await AutoTokenizer.from_pretrained("atyukti");
const model = await AutoModelForSequenceClassification.from_pretrained("atyukti", { dtype: "q8" });
async function score(text) {
  const { logits } = await model(await tokenizer(text, { truncation: true }));
  const values = Array.from(logits.data);
  return values.indexOf(Math.max(...values));
}

const results = [];
for (const row of parseCsv(readFileSync(new URL("headline_pairs.csv", import.meta.url), "utf8"))) {
  const headline = await score(row.headline);
  const scores = [];
  for (const s of conclusionSentences(row.abstract_conclusion)) scores.push(await score(s));
  results.push({ text: row.headline, trueH: Number(row.headline_score), trueA: Number(row.abstract_score),
    headline, abstract: Math.max(...scores) });
}

const n = results.length;
const share = (test) => `${results.filter(test).length}/${n} (${(100 * results.filter(test).length / n).toFixed(1)}%)`;
const over = (h, a) => h > a;
console.log("Headline exact score:  ", share((r) => r.headline === r.trueH));
console.log("Abstract exact score:  ", share((r) => r.abstract === r.trueA));
console.log("Overclaim yes/no:      ", share((r) => over(r.headline, r.abstract) === over(r.trueH, r.trueA)));
console.log("Always answering 'no': ", share((r) => !over(r.trueH, r.trueA)));
const count = (truth, said) => results.filter((r) => over(r.trueH, r.trueA) === truth && over(r.headline, r.abstract) === said).length;
console.log(`Overclaims caught ${count(true, true)}, missed ${count(true, false)}, false alarms ${count(false, true)}`);

const quote = (v) => `"${String(v).replaceAll('"', '""')}"`;
writeFileSync(new URL("headline_results.csv", import.meta.url),
  ["headline,true_headline,pred_headline,true_abstract,pred_abstract",
    ...results.map((r) => [quote(r.text), r.trueH, r.headline, r.trueA, r.abstract].join(","))].join("\n"));
