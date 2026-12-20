from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
INSP = ROOT / "review" / "certs_inspect"
MEDIA = ROOT / "site" / "media"
ART = ROOT / "site" / "art"
CERTS = MEDIA / "certs"
CERTS.mkdir(parents=True, exist_ok=True)


def crop_pdf_sheet(src_path: Path, dst_name: str, rotate_ccw: int = 0):
    im = Image.open(src_path).convert("RGB")
    arr = np.array(im)
    h, w, _ = arr.shape
    # Exclude Chrome dark PDF sidebar (~250px) and top toolbar (~60px)
    roi = arr[58:h, 240:w]
    # Compute pixel difference from dark viewer bg (#181818..#383838)
    bg_dist = np.abs(roi.astype(np.float32) - np.array([36.0, 36.0, 36.0])).mean(axis=2)
    mask = bg_dist > 14
    row_ok = mask.mean(axis=1) > 0.20
    col_ok = mask.mean(axis=0) > 0.20
    ys = np.where(row_ok)[0]
    xs = np.where(col_ok)[0]
    if len(ys) == 0 or len(xs) == 0:
        print(f"SKIP (no sheet detected): {src_path.name}")
        return
    y0, y1 = 58 + ys.min(), 58 + ys.max() + 1
    x0, x1 = 240 + xs.min(), 240 + xs.max() + 1
    crop = im.crop((x0 + 2, y0 + 2, x1 - 2, y1 - 2))
    if rotate_ccw == 90:
        crop = crop.transpose(Image.Transpose.ROTATE_90)
    elif rotate_ccw == 270:
        crop = crop.transpose(Image.Transpose.ROTATE_270)
    crop.thumbnail((1120, 1120), Image.Resampling.LANCZOS)
    out = CERTS / f"{dst_name}.webp"
    crop.save(out, "WEBP", quality=90, method=6)
    print(f"Saved {dst_name}.webp ({crop.width}x{crop.height})")


def save_direct_img(src_path: Path, dst_name: str):
    im = Image.open(src_path).convert("RGB")
    im.thumbnail((1120, 1120), Image.Resampling.LANCZOS)
    im.save(CERTS / f"{dst_name}.webp", "WEBP", quality=90, method=6)
    print(f"Saved {dst_name}.webp ({im.width}x{im.height}) [direct]")


def convert_torii():
    im = Image.open(ROOT / "review" / "_blender_torii_v2.png").convert("RGBA")
    arr = np.array(im)
    ys, xs = np.where(arr[..., 3] > 10)
    pad = 12
    h, w = arr.shape[:2]
    crop = im.crop((max(0, xs.min() - pad), max(0, ys.min() - pad), min(w, xs.max() + pad), min(h, ys.max() + pad)))
    crop.thumbnail((960, 960), Image.Resampling.LANCZOS)
    crop.save(ART / "torii-3d.webp", "WEBP", quality=92, method=6)
    print(f"Saved site/art/torii-3d.webp ({crop.width}x{crop.height})")


if __name__ == "__main__":
    mapping = [
        ("01_36_JoshuaJomon_Android_Studio.pdf.png", "android-studio", 0),
        ("02_AiConclave__CORE_LEAD.pdf.png", "ai-conclave-lead", 0),
        ("03_AWS_Academy_Graduate___Cloud_Foundations___Training_Badge_Badge20261004_22_gvp4bu.pdf.png", "aws-academy", 0),
        ("04_aws_infosys_1.pdf.png", "aws-serverless-cert", 0),
        ("05_aws_infosys_2.pdf.png", "aws-serverless-arch", 0),
        ("06_aws_infosys_3.pdf.png", "aws-serverless-lambda-design", 0),
        ("07_aws_infosys_4.pdf.png", "aws-serverless-lambda-hands-on", 0),
        ("08_c_programing_certificate.pdf.png", "c-programming", 0),
        ("09_Cadre_patentClinic.pdf.png", "patent-clinic", 0),
        ("11_CLOUD_COMPUTING_INFOSYS_AZURE.pdf.png", "azure-cloud", 0),
        ("16_NASA_volunteer_certificate.pdf.png", "nasa-volunteer", 0),
        ("17_NEST_internship.pdf.png", "nest-internship", 90),
        ("18_networking_certificate.pdf.png", "networking-osi", 0),
        ("19_SIH_participation_certificate.pdf.png", "sih-participation", 0),
        ("20_SIH_shortlist_certificate.pdf.png", "sih-shortlist", 0),
        ("21__learn_REACT_certificate.pdf.png", "react-workshop", 0),
    ]
    for src, dst, rot in mapping:
        fp = INSP / src
        if fp.exists():
            crop_pdf_sheet(fp, dst, rotate_ccw=rot)
        else:
            print("MISSING:", src)
    uiux = INSP / "10_certificate_UiUx.png"
    if uiux.exists():
        save_direct_img(uiux, "uiux-workshop")
    convert_torii()
