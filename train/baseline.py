# Task 2: load data, remap labels, split 80/10/10, train a baseline.
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report, f1_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline

URL = ("https://raw.githubusercontent.com/junwang4/causal-language-use-in-science/"
       "master/data/pubmed_causal_language_use.csv")

df = pd.read_csv(URL)
# Dataset: 0 none, 1 direct, 2 conditional, 3 correlational
# Atyukti: 0 none, 1 correlational, 2 conditional, 3 direct
df["label"] = df["label"].map({0: 0, 1: 3, 2: 2, 3: 1})

for score in range(4):
    print(f"\n--- Score {score} ---")
    for s in df[df.label == score].sentence.head(5):
        print(" ", s)

train, rest = train_test_split(df, test_size=0.2, stratify=df.label, random_state=42)
val, test = train_test_split(rest, test_size=0.5, stratify=rest.label, random_state=42)
train.to_csv("train.csv", index=False)
val.to_csv("val.csv", index=False)
test.to_csv("test.csv", index=False)  # do not evaluate on this until Task 7

model = make_pipeline(
    TfidfVectorizer(ngram_range=(1, 2), sublinear_tf=True),
    LogisticRegression(max_iter=2000, class_weight="balanced"),
)
model.fit(train.sentence, train.label)
pred = model.predict(val.sentence)

print("\nRows:", len(train), len(val), len(test))
print(classification_report(val.label, pred, digits=3))
print("Baseline validation macro-F1:", round(f1_score(val.label, pred, average="macro"), 3))
