"""Rebuild the public AIMEGApro 2x comparison from its pinned source and weights.

Use Python 3.11 with numpy==2.2.6 and opencv-contrib-python-headless==4.11.0.86.
Run: python scripts/build-aimegapro-sample.py
For an offline build, pass --model /path/to/FSRCNN_x2.pb.
"""

import argparse
import hashlib
import json
import math
import os
import tempfile
from pathlib import Path
from urllib.request import urlopen

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "dist/assets/amiweave-screen-1400.webp"
SOURCE_SHA256 = "4cbd68fb91a2203f4cbe76e4f9c3bbe0713c9cb1b3f76cdd315dc3ed604940d8"
CROP_XYWH = (1000, 215, 384, 256)
MODEL_URL = (
    "https://raw.githubusercontent.com/Saafke/FSRCNN_Tensorflow/"
    "6a4812c4ef1c4f5947d79beafa32a05a6eb4a94d/models/FSRCNN_x2.pb"
)
MODEL_SHA256 = "366b33f0084c7b3f2bf6724f0a2c77bca94fcec9d7b6d72389d330073b380d5c"
OUTPUT = ROOT / "dist/archive/aimegapro/assets"


def verified_bytes(path, expected):
    data = path.read_bytes()
    if hashlib.sha256(data).hexdigest() != expected:
        raise ValueError(f"Unexpected SHA-256 for {path}")
    return data


def measure(reference, candidate):
    if candidate.shape != reference.shape or candidate.dtype != np.uint8:
        raise ValueError("The result must have the same 8-bit image dimensions as the reference")
    delta = candidate.astype(np.float64) - reference.astype(np.float64)
    mse = float(np.mean(delta ** 2))
    return {"mae": float(np.mean(np.abs(delta))), "psnr_db": 10 * math.log10(255 ** 2 / mse)}


def build(model_path, destination):
    cv2.setNumThreads(1)
    cv2.setUseOptimized(False)
    cv2.ocl.setUseOpenCL(False)

    source = cv2.imdecode(np.frombuffer(verified_bytes(SOURCE, SOURCE_SHA256), np.uint8), cv2.IMREAD_COLOR)
    x, y, width, height = CROP_XYWH
    reference = source[y:y + height, x:x + width]
    low = cv2.resize(reference, (width // 2, height // 2), interpolation=cv2.INTER_AREA)
    bicubic = cv2.resize(low, (width, height), interpolation=cv2.INTER_CUBIC)

    destination.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=destination.parent) as temporary:
        stage = Path(temporary)
        if model_path is None:
            model_path = stage / "FSRCNN_x2.pb"
            with urlopen(MODEL_URL, timeout=30) as response:
                model_path.write_bytes(response.read())
        verified_bytes(model_path, MODEL_SHA256)
        net = cv2.dnn_superres.DnnSuperResImpl_create()
        net.readModel(str(model_path))
        net.setModel("fsrcnn", 2)
        net.setPreferableBackend(cv2.dnn.DNN_BACKEND_OPENCV)
        net.setPreferableTarget(cv2.dnn.DNN_TARGET_CPU)
        learned = net.upsample(low)

        report = {
            "source": {"path": SOURCE.relative_to(ROOT).as_posix(), "sha256": SOURCE_SHA256,
                       "crop_xywh": CROP_XYWH},
            "model": {"name": "FSRCNN x2", "url": MODEL_URL, "sha256": MODEL_SHA256},
            "runtime": {"opencv": cv2.__version__, "numpy": np.__version__, "target": "CPU"},
            "protocol": {
                "scale": 2, "downsampling": "OpenCV INTER_AREA", "baseline": "OpenCV INTER_CUBIC",
                "comparison": "All pixels, all three RGB channels equally weighted, range 0–255, no border crop.",
                "mae": "mean(abs(candidate - reference))",
                "psnr_db": "10 * log10(255^2 / mean((candidate - reference)^2))",
            },
            "images": {},
            "results": {"bicubic": measure(reference, bicubic), "learned": measure(reference, learned)},
        }
        images = {"reference": reference, "input": low, "bicubic": bicubic, "learned": learned}
        for name, image in images.items():
            filename = name + ".png"
            ok, encoded = cv2.imencode(".png", image, [cv2.IMWRITE_PNG_COMPRESSION, 9])
            if not ok:
                raise OSError(f"Could not encode {filename}")
            (stage / filename).write_bytes(encoded.tobytes())
            report["images"][name] = {
                "file": filename, "width": image.shape[1], "height": image.shape[0],
                "sha256": hashlib.sha256(encoded).hexdigest(),
            }
        (stage / "metrics.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n",
                                            encoding="utf-8", newline="\n")
        for item in [record["file"] for record in report["images"].values()] + ["metrics.json"]:
            os.replace(stage / item, destination / item)
    print(json.dumps(report["results"], indent=2))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--model", type=Path, help="Use a local copy of the pinned FSRCNN graph")
    parser.add_argument("--output-dir", type=Path, default=OUTPUT)
    args = parser.parse_args()
    build(args.model, args.output_dir)

