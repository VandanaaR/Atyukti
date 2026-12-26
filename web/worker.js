import { AutoTokenizer, AutoModelForSequenceClassification, env }
  from "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2";
import { conclusionSentences } from "./claim.js";

env.allowRemoteModels = false;
env.allowLocalModels = true;
env.localModelPath = "./models/";

let tokenizer, model;

async function load() {
  const progress_callback = (p) => {
    if (p.status === "progress" && p.file.endsWith(".onnx"))
      postMessage({ type: "progress", percent: Math.round(p.progress) });
  };
  tokenizer = await AutoTokenizer.from_pretrained("atyukti");
  model = await AutoModelForSequenceClassification.from_pretrained("atyukti", { dtype: "q8", progress_callback });
  postMessage({ type: "ready" });
}

// The class index is the claim score, 0 to 3.
async function score(text) {
  const { logits } = await model(await tokenizer(text, { truncation: true }));
  const values = Array.from(logits.data);
  return values.indexOf(Math.max(...values));
}

onmessage = async ({ data }) => {
  try {
    const headlineScore = await score(data.headline);
    let best = { score: -1, sentence: "" };
    for (const sentence of conclusionSentences(data.abstract)) {
      const s = await score(sentence);
      if (s > best.score) best = { score: s, sentence };
    }
    postMessage({ type: "result", id: data.id, headlineScore, abstractScore: best.score, sentence: best.sentence });
  } catch (err) {
    postMessage({ type: "error", message: err.message });
  }
};

load().catch((err) => postMessage({ type: "error", message: err.message }));
