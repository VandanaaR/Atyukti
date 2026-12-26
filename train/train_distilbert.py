# Task 3: fine-tune DistilBERT. Needs train.csv and val.csv from baseline.py.
import shutil
import numpy as np
import pandas as pd
import torch
from sklearn.metrics import classification_report, confusion_matrix, f1_score
from torch.utils.data import DataLoader
from transformers import (AutoModelForSequenceClassification, AutoTokenizer,
                          get_linear_schedule_with_warmup)

BASE, EPOCHS, BATCH, LR = "distilbert-base-uncased", 4, 16, 2e-5
torch.manual_seed(42)
device = "cuda" if torch.cuda.is_available() else "cpu"
print("Device:", device)

train, val = pd.read_csv("train.csv"), pd.read_csv("val.csv")
tok = AutoTokenizer.from_pretrained(BASE)
model = AutoModelForSequenceClassification.from_pretrained(BASE, num_labels=4).to(device)

def collate(rows):
    enc = tok([r[0] for r in rows], truncation=True, max_length=128,
              padding=True, return_tensors="pt")
    return enc, torch.tensor([r[1] for r in rows])

def loader(df, shuffle):
    return DataLoader(list(zip(df.sentence, df.label)), batch_size=BATCH,
                      shuffle=shuffle, collate_fn=collate)

train_dl, val_dl = loader(train, True), loader(val, False)

counts = np.bincount(train.label, minlength=4)
weights = torch.tensor(len(train) / (4 * counts), dtype=torch.float).to(device)
loss_fn = torch.nn.CrossEntropyLoss(weight=weights)
opt = torch.optim.AdamW(model.parameters(), lr=LR, weight_decay=0.01)
steps = len(train_dl) * EPOCHS
sched = get_linear_schedule_with_warmup(opt, int(0.1 * steps), steps)

best = 0.0
for epoch in range(1, EPOCHS + 1):
    model.train()
    for enc, y in train_dl:
        loss = loss_fn(model(**enc.to(device)).logits, y.to(device))
        loss.backward()
        torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
        opt.step()
        sched.step()
        opt.zero_grad()

    model.eval()
    preds = []
    with torch.no_grad():
        for enc, _ in val_dl:
            preds += model(**enc.to(device)).logits.argmax(-1).tolist()
    f1 = f1_score(val.label, preds, average="macro")
    print(f"Epoch {epoch}: validation macro-F1 {f1:.3f}")

    if f1 > best:
        best, best_preds = f1, preds
        model.save_pretrained("claim_model")
        tok.save_pretrained("claim_model")

print("\nBest validation macro-F1:", round(best, 3), "(baseline 0.708)")
print(classification_report(val.label, best_preds, digits=3))
print("Confusion matrix (rows = true, columns = predicted):")
print(confusion_matrix(val.label, best_preds))
shutil.make_archive("claim_model", "zip", "claim_model")
print("Saved claim_model.zip")
