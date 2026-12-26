# Task 4: export the trained model to ONNX, quantize to 8-bit, compare.
# Needs claim_model/ and val.csv. pip install onnx onnxruntime
import os, shutil, sys
import numpy as np
import onnxruntime as ort
import pandas as pd
import torch
from onnxruntime.quantization import QuantType, quantize_dynamic
from sklearn.metrics import f1_score
from transformers import AutoModelForSequenceClassification, AutoTokenizer

SRC = sys.argv[1] if len(sys.argv) > 1 and os.path.isdir(sys.argv[1]) else "claim_model"
OUT = "atyukti"
os.makedirs(f"{OUT}/onnx", exist_ok=True)

tok = AutoTokenizer.from_pretrained(SRC)
model = AutoModelForSequenceClassification.from_pretrained(SRC, attn_implementation="eager")
model.config.return_dict = False
model.eval()

sample = tok(["Coffee may lower risk.", "A longer second sentence used for tracing."],
             padding=True, return_tensors="pt")
full = f"{OUT}/onnx/model.onnx"
torch.onnx.export(
    model, (sample["input_ids"], sample["attention_mask"]), full,
    input_names=["input_ids", "attention_mask"], output_names=["logits"],
    dynamic_axes={"input_ids": {0: "batch", 1: "seq"},
                  "attention_mask": {0: "batch", 1: "seq"}, "logits": {0: "batch"}},
    opset_version=17, dynamo=False)
quant = f"{OUT}/onnx/model_quantized.onnx"
quantize_dynamic(full, quant, weight_type=QuantType.QInt8)

model.config.save_pretrained(OUT)
tok.save_pretrained(OUT)

val = pd.read_csv("val.csv")
for name, path in [("Full", full), ("8-bit", quant)]:
    sess = ort.InferenceSession(path, providers=["CPUExecutionProvider"])
    preds = []
    for s in val.sentence:  # one at a time, as the web page will
        e = tok(s, truncation=True, max_length=128, return_tensors="np")
        logits = sess.run(None, {k: e[k].astype(np.int64) for k in ("input_ids", "attention_mask")})[0]
        preds.append(int(logits.argmax()))
    print(f"{name}: {os.path.getsize(path) / 1e6:.0f} MB, "
          f"macro-F1 {f1_score(val.label, preds, average='macro'):.3f}")
