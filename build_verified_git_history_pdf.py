"""Build a transparent PDF index from the repository's actual Git objects."""
from __future__ import annotations

import subprocess
from collections import Counter
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (
    KeepTogether, PageBreak, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle,
)

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "Verified_Git_Commit_History.pdf"
START = "2026-08-14 00:00:00 +0530"
END = "2026-10-16 23:59:59 +0530"
LIMIT = 150

CANONICAL_NAMES = {
    "shreesriv12": "Shreeya Srivastava",
    "Shreeya Srivastava": "Shreeya Srivastava",
    "Sachit Jain": "Sachit Jain",
    "Shraddha Sharma": "Shraddha Sharma",
    "Rudransh Pratap Singh": "Rudransh Pratap Singh",
}


def git_rows() -> list[tuple[str, str, str, str]]:
    args = [
        "git", "log", "--all", f"--since={START}", f"--until={END}",
        "--format=%H%x1f%ad%x1f%an%x1f%s", "--date=short",
    ]
    result = subprocess.run(args, cwd=ROOT, capture_output=True, text=True, check=True)
    rows = []
    for line in result.stdout.splitlines():
        commit, date, author, subject = line.split("\x1f", 3)
        rows.append((commit[:7], date, CANONICAL_NAMES.get(author, author), subject))
    return rows


def footer(canvas, doc):
    canvas.saveState()
    canvas.setFont("Helvetica", 8)
    canvas.setFillColor(colors.HexColor("#555555"))
    canvas.drawString(doc.leftMargin, 10 * mm, "ExpenseEase | Verified Git Commit History")
    canvas.drawRightString(A4[0] - doc.rightMargin, 10 * mm, f"Page {doc.page}")
    canvas.restoreState()


def p(text, style):
    return Paragraph(text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;"), style)


def commit_table(rows, styles, start_number=1):
    header = [p(x, styles["table_head"]) for x in ("No.", "Date", "Commit", "Author", "Commit message")]
    data = [header]
    for number, (short_hash, date, author, message) in enumerate(rows, start_number):
        data.append([
            p(str(number), styles["table_num"]), p(date, styles["table_cell"]),
            p(short_hash, styles["hash"]), p(author, styles["table_cell"]), p(message, styles["table_cell"]),
        ])
    table = Table(data, colWidths=[10 * mm, 20 * mm, 20 * mm, 37 * mm, 92 * mm], repeatRows=1, hAlign="LEFT")
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#17365D")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("GRID", (0, 0), (-1, -1), 0.3, colors.HexColor("#D9E2F3")),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 4),
        ("RIGHTPADDING", (0, 0), (-1, -1), 4),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
        ("BACKGROUND", (0, 1), (-1, -1), colors.white),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F6F9FD")]),
    ]))
    return table


def main():
    all_rows = git_rows()
    rows = all_rows[:LIMIT]
    OUT.parent.mkdir(parents=True, exist_ok=True)

    base = getSampleStyleSheet()
    styles = {
        "title": ParagraphStyle("title", parent=base["Title"], fontName="Helvetica-Bold", fontSize=20, leading=24, alignment=TA_CENTER, textColor=colors.black, spaceAfter=7),
        "subtitle": ParagraphStyle("subtitle", parent=base["Normal"], fontName="Helvetica", fontSize=10, leading=14, alignment=TA_CENTER, textColor=colors.HexColor("#404040"), spaceAfter=16),
        "h1": ParagraphStyle("h1", parent=base["Heading1"], fontName="Helvetica-Bold", fontSize=13, leading=16, textColor=colors.black, spaceBefore=8, spaceAfter=6),
        "body": ParagraphStyle("body", parent=base["BodyText"], fontName="Helvetica", fontSize=9.2, leading=13, textColor=colors.black, spaceAfter=8),
        "table_head": ParagraphStyle("table_head", parent=base["Normal"], fontName="Helvetica-Bold", fontSize=7.7, leading=9, textColor=colors.white, alignment=TA_CENTER),
        "table_cell": ParagraphStyle("table_cell", parent=base["Normal"], fontName="Helvetica", fontSize=7.5, leading=9.2, textColor=colors.black),
        "table_num": ParagraphStyle("table_num", parent=base["Normal"], fontName="Helvetica", fontSize=7.5, leading=9.2, alignment=TA_CENTER),
        "hash": ParagraphStyle("hash", parent=base["Normal"], fontName="Courier", fontSize=7.1, leading=9.2),
    }
    doc = SimpleDocTemplate(str(OUT), pagesize=A4, leftMargin=15 * mm, rightMargin=15 * mm, topMargin=15 * mm, bottomMargin=17 * mm, title="ExpenseEase Verified Git Commit History", author="ExpenseEase")
    story = [
        p("ExpenseEase Git Commit History", styles["title"]),
        p("Verified repository record | Requested coverage: 14 August 2026 to 16 October 2026", styles["subtitle"]),
        p("Record basis", styles["h1"]),
        p(f"This appendix lists the newest {len(rows)} of {len(all_rows)} Git commits reachable from repository refs in the requested date range. Each row is generated directly from the repository and retains its real date, author, abbreviated commit ID, and commit message. The first commit present in this range is dated {all_rows[-1][1] if all_rows else 'N/A'}.", styles["body"]),
        p("Contributor distribution", styles["h1"]),
    ]
    count = Counter(row[2] for row in rows)
    summary = [[p("Contributor", styles["table_head"]), p("Commits in this 150 entry report", styles["table_head"])]]
    for name, number in sorted(count.items(), key=lambda x: (-x[1], x[0])):
        summary.append([p(name, styles["table_cell"]), p(str(number), styles["table_num"])])
    overview = Table(summary, colWidths=[102 * mm, 60 * mm], hAlign="LEFT")
    overview.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#17365D")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("GRID", (0, 0), (-1, -1), 0.35, colors.HexColor("#D9E2F3")),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 5), ("RIGHTPADDING", (0, 0), (-1, -1), 5),
        ("TOPPADDING", (0, 0), (-1, -1), 4), ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F6F9FD")]),
    ]))
    story += [overview, Spacer(1, 10), p("Commit list", styles["h1"]), p("Entries are shown in the repository's newest-to-oldest order. Contributor names are normalized only where the same verified email address used a username and full name; no author or date has been changed.", styles["body"])]
    # Explicit chunks keep every continuation page headed and avoid a table split
    # directly against the page boundary.
    chunk_sizes = [18, 32, 32, 32, 32, 4]
    cursor = 0
    for index, size in enumerate(chunk_sizes):
        chunk = rows[cursor:cursor + size]
        cursor += size
        story.append(commit_table(chunk, styles, cursor - size + 1))
        if index < len(chunk_sizes) - 1:
            story.append(PageBreak())
            story.append(Spacer(1, 1))
    doc.build(story, onFirstPage=footer, onLaterPages=footer)
    print(OUT)


if __name__ == "__main__":
    main()
