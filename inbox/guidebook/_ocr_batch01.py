from rapidocr_onnxruntime import RapidOCR
from PIL import Image
import os, io

ocr = RapidOCR()
base = r"C:\Users\heyma\bergberater\inbox\guidebook\conz-new-age-jpg"
files = open(r"C:\Users\heyma\bergberater\inbox\guidebook\filelist.txt", encoding="utf-8-sig").read().splitlines()[:40]
out = r"C:\Users\heyma\bergberater\inbox\guidebook\ocr-batch-01.txt"

done = set()
if os.path.exists(out):
    text = open(out, encoding="utf-8").read()
    for name in files:
        n = name.strip()
        if f"===== {n} =====" in text:
            done.add(n)
print("already", len(done), flush=True)

def ocr_downscaled(path, max_side=1800):
    im = Image.open(path)
    w, h = im.size
    scale = min(1.0, max_side / max(w, h))
    if scale < 1.0:
        im = im.resize((int(w * scale), int(h * scale)), Image.Resampling.LANCZOS)
    buf = io.BytesIO()
    im.convert("RGB").save(buf, format="JPEG", quality=90)
    buf.seek(0)
    # RapidOCR accepts ndarray or path; use temp
    tmp = path + ".__ocr.jpg"
    im.convert("RGB").save(tmp, quality=90)
    try:
        result, _ = ocr(tmp)
    finally:
        try:
            os.remove(tmp)
        except OSError:
            pass
    return result

with open(out, "a", encoding="utf-8") as f:
    for i, name in enumerate(files, 1):
        name = name.strip()
        if name in done:
            continue
        path = os.path.join(base, name)
        print(f"OCR {i}/40 {name}", flush=True)
        f.write(f"\n===== {name} =====\n")
        try:
            result = ocr_downscaled(path)
            if result:
                for line in result:
                    f.write(line[1] + "\n")
            else:
                f.write("(no text)\n")
        except Exception as e:
            f.write(f"ERROR: {e}\n")
        f.flush()
print("DONE", flush=True)
