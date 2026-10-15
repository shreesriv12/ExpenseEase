from pathlib import Path

from pypdf import PdfReader, PdfWriter, Transformation
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor


SOURCE = Path(r"C:\Users\shree\Downloads\Class_Diagram_merged.pdf")
OUTPUT = Path("ExpenseEase_UML_Diagrams.pdf")
OVERLAY = Path("tmp/pdfs/uml_overlay.pdf")

PAGE_W, PAGE_H = 1190.55, 841.89  # A3 landscape, in points
NAVY = HexColor("#102A43")
TEAL = HexColor("#1F9D8B")
SLATE = HexColor("#627D98")

DIAGRAMS = [
    "Class Diagram",
    "Use Case Diagram",
    "Sequence Diagram",
    "Activity Diagram",
    "User Interface Diagram",
]


def make_overlay(path: Path) -> None:
    c = canvas.Canvas(str(path), pagesize=(PAGE_W, PAGE_H))
    c.setFillColor(NAVY)
    c.rect(0, 0, PAGE_W, PAGE_H, fill=1, stroke=0)
    c.setFillColor(TEAL)
    c.rect(84, 541, 9, 162, fill=1, stroke=0)
    c.setFillColor(HexColor("#FFFFFF"))
    c.setFont("Helvetica-Bold", 45)
    c.drawString(120, 655, "UML Diagrams")
    c.setFillColor(HexColor("#D9E2EC"))
    c.setFont("Helvetica", 21)
    c.drawString(122, 611, "ExpenseEase")
    c.setStrokeColor(HexColor("#486581"))
    c.setLineWidth(1)
    c.line(120, 564, 581, 564)
    c.setFillColor(HexColor("#BCCCDC"))
    c.setFont("Helvetica", 14)
    c.drawString(122, 530, "System design documentation")
    c.setFont("Helvetica", 12)
    c.drawRightString(PAGE_W - 84, 70, "ExpenseEase")
    c.showPage()

    for index, title in enumerate(DIAGRAMS, 1):
        c.setFillColor(HexColor("#F7FAFC"))
        c.rect(0, 0, PAGE_W, PAGE_H, fill=1, stroke=0)
        c.setFillColor(NAVY)
        c.setFont("Helvetica-Bold", 25)
        c.drawString(36, PAGE_H - 40, title)
        c.setStrokeColor(TEAL)
        c.setLineWidth(3)
        c.line(36, PAGE_H - 53, 245, PAGE_H - 53)
        c.setFillColor(SLATE)
        c.setFont("Helvetica", 10)
        c.drawRightString(PAGE_W - 36, PAGE_H - 40, f"ExpenseEase | {index:02d}")
        c.setStrokeColor(HexColor("#D9E2EC"))
        c.setLineWidth(0.7)
        c.line(36, 31, PAGE_W - 36, 31)
        c.setFillColor(SLATE)
        c.setFont("Helvetica", 9)
        c.drawString(36, 16, "UML Diagrams")
        c.drawRightString(PAGE_W - 36, 16, str(index + 1))
        c.showPage()
    c.save()


def build() -> None:
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OVERLAY.parent.mkdir(parents=True, exist_ok=True)
    make_overlay(OVERLAY)

    source = PdfReader(str(SOURCE))
    overlay = PdfReader(str(OVERLAY))
    if len(source.pages) != len(DIAGRAMS):
        raise ValueError(f"Expected {len(DIAGRAMS)} diagrams, found {len(source.pages)} pages")

    writer = PdfWriter()
    writer.add_page(overlay.pages[0])
    left, right, bottom, top = 36, 36, 48, 76
    content_w = PAGE_W - left - right
    content_h = PAGE_H - top - bottom
    for i, original in enumerate(source.pages):
        page = writer.add_blank_page(width=PAGE_W, height=PAGE_H)
        page.merge_page(overlay.pages[i + 1])
        box = original.mediabox
        src_w, src_h = float(box.width), float(box.height)
        scale = min(content_w / src_w, content_h / src_h)
        placed_w, placed_h = src_w * scale, src_h * scale
        x = left + (content_w - placed_w) / 2
        y = bottom + (content_h - placed_h) / 2
        page.merge_transformed_page(original, Transformation().scale(scale).translate(x, y))

    with OUTPUT.open("wb") as f:
        writer.write(f)
    print(OUTPUT.resolve())


if __name__ == "__main__":
    build()
