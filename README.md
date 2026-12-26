# Atyukti

Does a health headline claim more than the study does? Paste a headline and the study's abstract. Atyukti scores how strong each claim is, shows the gap, and lists fine print the headline leaves out. It runs entirely in your browser.

**Live demo:** https://huggingface.co/spaces/r-vandanaa/Atyukti

![Demo](demo.gif)

## How it works

1. It picks the abstract's conclusion: the text under a "Conclusions" heading, or else the last two sentences, skipping funding and registration notes.
2. A fine-tuned DistilBERT scores the headline and each conclusion sentence: 0 no link, 1 linked, 2 may cause, 3 causes. The highest conclusion score is used.
3. Overclaim = headline score minus study score. Anything above zero is flagged.
4. Rules look for animal or lab studies, small samples (under 50), early work, short duration (under 12 weeks), preprints and funding notes.

## Results

**Test set:** 307 PubMed conclusion sentences, quantized model.

| Model | Macro-F1 |
|---|---|
| TF-IDF + logistic regression | 0.734 |
| DistilBERT, quantized | **0.868** |

| Class | Precision | Recall | F1 | Sentences |
|---|---|---|---|---|
| No link | 0.876 | 0.934 | 0.904 | 136 |
| Linked | 0.905 | 0.860 | 0.882 | 100 |
| May cause | 0.895 | 0.810 | 0.850 | 21 |
| Causes | 0.854 | 0.820 | 0.837 | 50 |

**News headlines:** 40 hand-labelled headline and conclusion pairs, not used in training.

| Measure | Result |
|---|---|
| Headline exact score | 27/40 (67.5%) |
| Abstract conclusion exact score | 28/40 (70.0%) |
| Overclaim yes/no | 33/40 (82.5%) |
| Baseline: always answer "no overclaim" | 28/40 (70.0%) |

It caught 8 of 12 overclaims, missed 4 and raised 3 false alarms.

**Model size:** 67.3 MB quantized (267.9 MB before).

## Known limits

- It compares wording only. It does not check whether a study is correct.
- It is much less accurate on news headlines than on PubMed sentences.
- Both evaluation sets are small. "May cause" has only 21 test sentences.
- The duration rule reads only days and weeks, so a longer follow-up given in months or years is ignored.
- Funding and preprint notes are often missing from abstracts.

## Run it yourself

```
node --test
cd web
python -m http.server 8000
```

Then open http://localhost:8000. The model files must be in `web/models/atyukti/`.

To repeat the evaluation: `python eval/test_set.py` and `node eval/headlines.mjs`. The headline script needs your own `eval/headline_pairs.csv`, because the publishers' text is not included here.

## Training, data and credit

DistilBERT (`distilbert-base-uncased`, Apache-2.0), 4 epochs, learning rate 2e-5, batch size 16, class weights, 80/10/10 stratified split.

Training data: Bei Yu, Yingya Li and Jun Wang, [Detecting Causal Language Use in Science Findings](https://aclanthology.org/D19-1473/) (2019), [data and code](https://github.com/junwang4/causal-language-use-in-science). Atyukti builds on this earlier research. It is a small in-browser implementation, not a new method.

## Licence

GPL-3.0. See `LICENSE`.
