# Task 1: export an UNTRAINED DistilBERT (4 outputs) to ONNX.
# Kaggle notebook: turn Internet on. No GPU needed. Run in one cell.
import shutil, subprocess, sys
from pathlib import Path

subprocess.check_call([sys.executable, "-m", "pip", "install", "-q", "optimum-onnx[onnxruntime]"])

from transformers import AutoTokenizer, AutoModelForSequenceClassification

BASE = "distilbert-base-uncased"
AutoTokenizer.from_pretrained(BASE).save_pretrained("base")
AutoModelForSequenceClassification.from_pretrained(BASE, num_labels=4).save_pretrained("base")

subprocess.check_call(["optimum-cli", "export", "onnx", "--model", "base",
                       "--task", "text-classification", "export"])

# Folder layout that Transformers.js expects
out = Path("web/models/atyukti")
(out / "onnx").mkdir(parents=True, exist_ok=True)
for f in Path("export").iterdir():
    dest = out / "onnx" if f.name.startswith("model.onnx") else out
    shutil.copy(f, dest / f.name)

shutil.make_archive("atyukti_test", "zip", "web")
print("Download atyukti_test.zip from the Output panel")
