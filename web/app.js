import { runRules, funding, notPeerReviewed, SMALL_SAMPLE, SHORT_WEEKS } from "./rules.js";

const MEANING = ["No link claimed", "Linked", "May cause", "Causes"];
const EXAMPLES = {
  chocolate: ["Dark chocolate prevents high blood pressure",
    "We ran a 2-week pilot study with 24 adults. Funded by a cocoa company. Conclusions: Eating dark chocolate was associated with lower blood pressure."],
  mice: ["New compound may reverse memory loss",
    "We gave a new compound to 30 mice for 21 days and tested them in a maze. Conclusions: The compound improved memory performance in mice."],
  shifts: ["Night shifts linked to higher diabetes risk",
    "We followed 12,000 participants for eight years. Conclusions: Night-shift work was associated with a higher risk of type 2 diabetes."],
};

const $ = (id) => document.getElementById(id);
const headline = $("headline"), abstract = $("abstract"), button = $("check"), status = $("status");
let ready = false, busy = false, latest = 0, pending;

$("cutoffs").textContent =
  `A study counts as small below ${SMALL_SAMPLE} subjects and short below ${SHORT_WEEKS} weeks. These cut-offs are our own.`;

const worker = new Worker("./worker.js", { type: "module" });
const refresh = () => { button.disabled = !ready || busy; };
const fail = (message) => {
  busy = false; refresh();
  status.textContent = `The model could not run: ${message}. Reload the page to try again.`;
};
worker.onerror = () => fail("the worker did not start");
worker.onmessage = ({ data }) => {
  if (data.type === "progress") status.textContent = `Downloading the model: ${data.percent}%`;
  if (data.type === "ready") { ready = true; status.textContent = "Model ready."; refresh(); }
  if (data.type === "error") fail(data.message);
  if (data.type === "result") {
    busy = false; refresh();
    if (data.id !== latest) return; // the text changed while we were checking
    show(data);
  }
};

function element(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

function bar(id, score, from) {
  $(id + "-label").textContent = `${score} of 3: ${MEANING[score]}`;
  $(id + "-bar").replaceChildren(...[1, 2, 3].map((step) =>
    element("span", "", step > score ? "" : step > from ? "over" : "on")));
}

function show({ headlineScore, abstractScore, sentence }) {
  const gap = headlineScore - abstractScore;
  $("verdict").textContent = gap > 0
    ? `The headline claims more than the study: ${gap} ${gap === 1 ? "step" : "steps"} higher.`
    : "No overclaim detected in the wording.";
  $("verdict").className = gap > 0 ? "over" : "";
  bar("headline", headlineScore, abstractScore);
  bar("abstract", abstractScore, 3);
  $("sentence").textContent = sentence;

  const flags = runRules(pending.headline, pending.abstract);
  $("flags").replaceChildren(...flags.map((flag) => {
    const item = element("li", "");
    item.append(element("strong", flag.label), element("q", flag.sentence));
    return item;
  }));
  if (!flags.length) $("flags").append(element("li", "No fine-print flags were raised."));

  const absent = [];
  if (!funding("", pending.abstract)) absent.push("Funding note");
  if (!notPeerReviewed("", pending.abstract)) absent.push("Preprint note");
  $("absent").textContent = absent.map((name) => `${name}: not found in this text.`).join(" ");

  $("results").hidden = false;
  status.textContent = "Done.";
}

button.onclick = () => {
  pending = { id: ++latest, headline: headline.value.trim(), abstract: abstract.value.trim() };
  if (!pending.headline || !pending.abstract) {
    status.textContent = "Paste both a headline and an abstract first.";
    return;
  }
  busy = true; refresh();
  status.textContent = "Checking…";
  worker.postMessage(pending);
};

const clear = () => { latest++; $("results").hidden = true; };
headline.oninput = abstract.oninput = clear;
document.querySelectorAll("[data-example]").forEach((b) => {
  b.onclick = () => {
    [headline.value, abstract.value] = EXAMPLES[b.dataset.example];
    clear();
  };
});
