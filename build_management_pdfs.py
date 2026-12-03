from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (
    KeepTogether,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)


OUT_DIR = Path(".")
MEETING_OUT = OUT_DIR / "ExpenseEase_Meeting_Log.pdf"
CONTRIBUTION_OUT = OUT_DIR / "ExpenseEase_Contribution_Record.pdf"

NAVY = colors.HexColor("#102A43")
TEAL = colors.HexColor("#1F9D8B")
SLATE = colors.HexColor("#486581")
PALE = colors.HexColor("#F0F4F8")
BORDER = colors.HexColor("#CBD5E0")
AMBER = colors.HexColor("#FFF7D6")


def styles():
    base = getSampleStyleSheet()
    return {
        "title": ParagraphStyle("title", parent=base["Title"], fontName="Helvetica-Bold", fontSize=24,
                                leading=29, textColor=NAVY, alignment=TA_LEFT, spaceAfter=4),
        "subtitle": ParagraphStyle("subtitle", parent=base["Normal"], fontName="Helvetica", fontSize=10,
                                   leading=14, textColor=SLATE, spaceAfter=14),
        "section": ParagraphStyle("section", parent=base["Heading2"], fontName="Helvetica-Bold", fontSize=13,
                                  leading=17, textColor=NAVY, spaceBefore=10, spaceAfter=6),
        "body": ParagraphStyle("body", parent=base["BodyText"], fontName="Helvetica", fontSize=9,
                               leading=13, textColor=NAVY),
        "small": ParagraphStyle("small", parent=base["BodyText"], fontName="Helvetica", fontSize=8,
                                leading=11, textColor=SLATE),
        "center": ParagraphStyle("center", parent=base["BodyText"], fontName="Helvetica", fontSize=9,
                                 leading=12, textColor=NAVY, alignment=TA_CENTER),
        "callout": ParagraphStyle("callout", parent=base["BodyText"], fontName="Helvetica", fontSize=9,
                                  leading=13, textColor=NAVY),
    }


def header_footer(canvas, doc):
    canvas.saveState()
    width, height = A4
    canvas.setFillColor(NAVY)
    canvas.rect(0, height - 14 * mm, width, 14 * mm, fill=1, stroke=0)
    canvas.setFillColor(colors.white)
    canvas.setFont("Helvetica-Bold", 8)
    canvas.drawString(18 * mm, height - 9 * mm, "EXPENSEEASE | PROJECT MANAGEMENT")
    canvas.setStrokeColor(BORDER)
    canvas.setLineWidth(0.5)
    canvas.line(18 * mm, 13 * mm, width - 18 * mm, 13 * mm)
    canvas.setFillColor(SLATE)
    canvas.setFont("Helvetica", 8)
    canvas.drawString(18 * mm, 8 * mm, "SEPM project submission")
    canvas.drawRightString(width - 18 * mm, 8 * mm, f"Page {doc.page}")
    canvas.restoreState()


def doc(path):
    return SimpleDocTemplate(str(path), pagesize=A4, leftMargin=18 * mm, rightMargin=18 * mm,
                             topMargin=23 * mm, bottomMargin=19 * mm)


def paragraph_table(rows, widths, style):
    converted = [[Paragraph(str(cell), style) for cell in row] for row in rows]
    table = Table(converted, colWidths=widths, repeatRows=1, hAlign="LEFT")
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), NAVY),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("GRID", (0, 0), (-1, -1), 0.45, BORDER),
        ("BACKGROUND", (0, 1), (-1, -1), colors.white),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, PALE]),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
    ]))
    return table


def meeting_record(number, topic, agenda, decision, actions, st):
    title = Paragraph(f"Meeting {number} - {topic}", st["section"])
    info = Table([
        [Paragraph("<b>Record status</b>", st["small"]), Paragraph("Requires team confirmation", st["small"]),
        Paragraph("<b>Date / time</b>", st["small"]), Paragraph("To be confirmed", st["small"])],
        [Paragraph("<b>Attendees</b>", st["small"]), Paragraph("Shreeya Srivastava; Shraddha Sharma; Rudransh Pratap Singh; Sachit Jain", st["small"]),
        Paragraph("<b>Mode</b>", st["small"]), Paragraph("To be confirmed", st["small"])],
    ], colWidths=[25 * mm, 68 * mm, 25 * mm, 45 * mm])
    info.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (0, -1), PALE), ("BACKGROUND", (2, 0), (2, -1), PALE),
        ("GRID", (0, 0), (-1, -1), 0.45, BORDER), ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 5), ("RIGHTPADDING", (0, 0), (-1, -1), 5),
        ("TOPPADDING", (0, 0), (-1, -1), 5), ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
    ]))
    details = paragraph_table([
        ["Agenda", agenda],
        ["Recorded project decision", decision],
        ["Follow-up action", actions],
    ], [42 * mm, 121 * mm], st["body"])
    details.setStyle(TableStyle([("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#E6FFFA"))]))
    return KeepTogether([title, info, Spacer(1, 5), details, Spacer(1, 8)])


def build_meeting_log():
    st = styles()
    story = [
        Paragraph("Meeting Log", st["title"]),
        Paragraph("ExpenseEase | Project coordination record", st["subtitle"]),
        Table([[Paragraph("<b>Confirmation note:</b> The repository contains no verified minutes, dates, or attendance records. The entries below document the project checkpoints visible in the submitted work and must be reviewed and confirmed by the team before final submission.", st["callout"])]], colWidths=[163 * mm], style=TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), AMBER), ("BOX", (0, 0), (-1, -1), 0.7, colors.HexColor("#D69E2E")),
            ("LEFTPADDING", (0, 0), (-1, -1), 8), ("RIGHTPADDING", (0, 0), (-1, -1), 8),
            ("TOPPADDING", (0, 0), (-1, -1), 8), ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
        ])), Spacer(1, 8),
        meeting_record("01", "Requirements and solution design", "Confirm scope, requirements, roles, architecture, database design, UML diagrams, and wireframes.", "The first release focuses on local, single-currency INR group-expense management.", "Confirm the actual meeting date, attendance, discussion outcomes, and owner assignments.", st),
        meeting_record("02", "Expense workflow and calculation rules", "Review expense creation, editing, deletion, and equal, exact, and percentage split validation.", "Split calculations must preserve the original expense amount and use integer paise for monetary values.", "Confirm the actual meeting date, test results reviewed, and agreed completion status.", st),
        meeting_record("03", "Release readiness and submission", "Review balances, settlements, activity history, Docker setup, testing evidence, documentation, and demonstration materials.", "The project package is prepared for evaluation, subject to final team confirmation of outstanding submission items.", "Confirm the actual meeting date, final checklist decisions, and submission responsibilities.", st),
        Spacer(1, 4),
        Paragraph("Team confirmation", st["section"]),
        Paragraph("By signing below, each member confirms that the corrected meeting dates, attendees, and decisions accurately reflect the team meetings.", st["body"]), Spacer(1, 10),
        Table([["Member", "Signature", "Date"],
               ["Shreeya Srivastava (20243267)", "", ""],
               ["Shraddha Sharma (20243266)", "", ""],
               ["Rudransh Pratap Singh (20243243)", "", ""],
               ["Sachit Jain (20243245)", "", ""]], colWidths=[70 * mm, 62 * mm, 31 * mm], rowHeights=[8 * mm, 12 * mm, 12 * mm, 12 * mm, 12 * mm], style=TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), NAVY), ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"), ("GRID", (0, 0), (-1, -1), 0.45, BORDER),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"), ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ])),
    ]
    doc(MEETING_OUT).build(story, onFirstPage=header_footer, onLaterPages=header_footer)


def build_contribution_record():
    st = styles()
    story = [
        Paragraph("Contribution Record", st["title"]),
        Paragraph("ExpenseEase | Mid-semester deliverable", st["subtitle"]),
        Table([[Paragraph("<b>Team declaration:</b> The team declares an equal 25% contribution by each member across the current project scope. Primary ownership is listed for accountability; all members contributed to frontend and backend integration.", st["callout"])]], colWidths=[163 * mm], style=TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#E6FFFA")), ("BOX", (0, 0), (-1, -1), 0.7, TEAL),
            ("LEFTPADDING", (0, 0), (-1, -1), 8), ("RIGHTPADDING", (0, 0), (-1, -1), 8),
            ("TOPPADDING", (0, 0), (-1, -1), 8), ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
        ])), Spacer(1, 10),
        Paragraph("Contribution summary", st["section"]),
        paragraph_table([
            ["Member", "Primary responsibility", "Modules and evidence", "Share"],
            ["Shreeya Srivastava<br/>(20243267)", "Group and membership coordination; frontend and backend integration", "Group and group-data APIs, membership rules, group UI, tests, and documentation review", "25%"],
            ["Shraddha Sharma<br/>(20243266)", "Requirements and authentication coordination; frontend and backend integration", "Authentication API, validation, JWT, registration/login UI, tests, and README review", "25%"],
            ["Rudransh Pratap Singh<br/>(20243243)", "Expense and split coordination; frontend and backend integration", "Expense APIs, split validation, expense/activity UI, tests, and test-case review", "25%"],
            ["Sachit Jain<br/>(20243245)", "Balances and settlement coordination; frontend and backend integration", "Balance, debt, and settlement APIs; dashboard/balance UI; Docker verification; evidence and demo preparation", "25%"],
        ], [33 * mm, 43 * mm, 70 * mm, 17 * mm], st["small"]),
        Spacer(1, 10),
        Paragraph("Evidence of shared delivery", st["section"]),
        paragraph_table([
            ["Project area", "Evidence available in the submission"],
            ["Requirements and design", "SRS, UML diagrams, architecture and database design, wireframes, and project plan"],
            ["Implementation", "React client, Express API, Prisma schema and migrations, Docker configuration, and seed data"],
            ["Quality assurance", "Unit tests, API integration tests, client tests, lint configuration, build workflow, and test evidence"],
            ["Project delivery", "Risk register, weekly progress, task allocation, demo materials, and source-code package"],
        ], [50 * mm, 113 * mm], st["body"]),
        Spacer(1, 10),
        Paragraph("Confirmation", st["section"]),
        Paragraph("Each member should review this record and sign to confirm that it accurately represents the contribution distribution for the submitted project scope.", st["body"]), Spacer(1, 9),
        Table([["Member", "Contribution confirmed", "Signature", "Date"],
               ["Shreeya Srivastava (20243267)", "25%", "", ""],
               ["Shraddha Sharma (20243266)", "25%", "", ""],
               ["Rudransh Pratap Singh (20243243)", "25%", "", ""],
               ["Sachit Jain (20243245)", "25%", "", ""]], colWidths=[62 * mm, 32 * mm, 42 * mm, 27 * mm], rowHeights=[8 * mm, 12 * mm, 12 * mm, 12 * mm, 12 * mm], style=TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), NAVY), ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"), ("GRID", (0, 0), (-1, -1), 0.45, BORDER),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"), ("ALIGN", (1, 1), (1, -1), "CENTER"),
            ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ])),
    ]
    doc(CONTRIBUTION_OUT).build(story, onFirstPage=header_footer, onLaterPages=header_footer)


if __name__ == "__main__":
    build_meeting_log()
    build_contribution_record()
    print(MEETING_OUT.resolve())
    print(CONTRIBUTION_OUT.resolve())
