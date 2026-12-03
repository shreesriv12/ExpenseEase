from pathlib import Path
import os
import zipfile
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.platypus import (
    PageBreak,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)
from pypdf import PdfReader, PdfWriter


ROOT = Path(__file__).resolve().parents[1]
SOURCE = Path(r"C:\Users\shree\Downloads\E_ExpenseEase_EndSem\final_submission\01_Final_Report\Final_Project_Report.pdf")
WORKING = ROOT / "output" / "pdf" / "endsem_appendix.pdf"
OUTPUT = ROOT / "output" / "pdf" / "Final_Project_Report_Updated.pdf"
SUBMISSION_ZIP = ROOT / "E_GroupNumber_ExpenseEase_EndSem.zip"
ZIP_REPORT_PATH = "01_Final_Report/Final_Project_Report.pdf"

BLUE = colors.HexColor("#2F6FB2")
NAVY = colors.HexColor("#1F2D45")
GRID = colors.HexColor("#C8D3E2")
PALE = colors.HexColor("#F4F7FB")


def p(text, style):
    return Paragraph(text, style)


def table(rows, widths, styles):
    value = Table(rows, colWidths=widths, repeatRows=1, hAlign="LEFT")
    value.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), BLUE),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("GRID", (0, 0), (-1, -1), 0.55, GRID),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 7),
        ("RIGHTPADDING", (0, 0), (-1, -1), 7),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, PALE]),
    ]))
    return value


def footer(canvas, doc):
    canvas.saveState()
    canvas.setStrokeColor(GRID)
    canvas.line(1.7 * cm, 1.45 * cm, A4[0] - 1.7 * cm, 1.45 * cm)
    canvas.setFillColor(colors.HexColor("#55657C"))
    canvas.setFont("Helvetica", 8.5)
    canvas.drawString(1.7 * cm, 0.92 * cm, "ExpenseEase - End-Semester Enhancement Appendix")
    canvas.drawRightString(A4[0] - 1.7 * cm, 0.92 * cm, f"Page {doc.page + 13}")
    canvas.restoreState()


def build_appendix():
    WORKING.parent.mkdir(parents=True, exist_ok=True)
    styles = getSampleStyleSheet()
    title = ParagraphStyle("AppendixTitle", parent=styles["Title"], fontName="Helvetica-Bold", fontSize=22, leading=27, textColor=BLUE, alignment=TA_CENTER, spaceAfter=10)
    subtitle = ParagraphStyle("AppendixSubtitle", parent=styles["Normal"], fontName="Helvetica", fontSize=11, leading=16, textColor=NAVY, alignment=TA_CENTER, spaceAfter=20)
    heading = ParagraphStyle("AppendixHeading", parent=styles["Heading2"], fontName="Helvetica-Bold", fontSize=16, leading=20, textColor=BLUE, spaceBefore=5, spaceAfter=8)
    body = ParagraphStyle("AppendixBody", parent=styles["BodyText"], fontName="Helvetica", fontSize=10.2, leading=15, textColor=NAVY, spaceAfter=7)
    small = ParagraphStyle("AppendixSmall", parent=body, fontSize=8.8, leading=12)
    bullet = ParagraphStyle("AppendixBullet", parent=body, leftIndent=14, firstLineIndent=-9, bulletIndent=2, spaceAfter=4)

    story = []
    story += [
        Spacer(1, 3.0 * cm),
        p("Appendix E. End-Semester Enhancements and Validation", title),
        p("This appendix extends the existing Final Project Report. The original 13 pages are retained unchanged; the following pages document the integrated end-semester functionality and its verification evidence.", subtitle),
        p("E.1 Completion Summary", heading),
        p("The end-semester iteration completed ExpenseEase as a production-oriented shared-expense system. The original deterministic expense, balance, settlement, activity, and debt-simplification workflows were retained. New capabilities were integrated around them to improve collaboration, traceability, reporting, payment handling, and deployment readiness.", body),
        table([
            [p("Area", small), p("End-semester completion", small), p("User value", small)],
            [p("Expense evidence", small), p("Receipt upload, protected preview/download, local or Cloudinary storage, and optional Twilio receipt alerts.", small), p("Supports verifiable expense records without exposing files to non-members.", small)],
            [p("Collaboration", small), p("Expense comments plus member approval/rejection records and in-app notifications.", small), p("Makes disputed or reviewed expenses visible to the group.", small)],
            [p("Financial insight", small), p("Monthly category reports, budget status, Chart.js visualizations, CSV export, and PDF export.", small), p("Turns the expense ledger into usable spending information.", small)],
            [p("Automation", small), p("Daily, weekly, and monthly recurring-expense schedules processed into ordinary expenses.", small), p("Reduces repeated data entry while retaining the normal audit trail.", small)],
            [p("Payments", small), p("Razorpay order creation, checkout, signature verification, status recording, and optional webhook reconciliation.", small), p("Allows a settlement to be completed through a controlled payment flow.", small)],
        ], [3.0 * cm, 8.2 * cm, 5.0 * cm], small),
        Spacer(1, 0.35 * cm),
        p("The client is also configured as an installable Progressive Web App, while Docker Compose provides a reproducible PostgreSQL-backed deployment workflow.", body),
        PageBreak(),
        p("E.2 Completed Functional Scope", heading),
        table([
            [p("Module", small), p("Implemented end-semester behavior", small)],
            [p("Account and profile", small), p("JWT-protected access, bcrypt password hashing, rate-limited login and reset flows, SMTP reset email support, profile editing, phone numbers, and password changes.", small)],
            [p("Group administration", small), p("Group descriptions and currencies; archive/restore; member addition/removal; role promotion and demotion; membership-scoped authorization.", small)],
            [p("Expense lifecycle", small), p("Category, payer, date, participants, edit/delete permissions, equal/exact/percentage splits, server-side search, and activity logging.", small)],
            [p("Balances", small), p("Integer-paise accounting, automatic refresh after changes, manual settlements, and deterministic creditor/debtor suggestions.", small)],
            [p("Budgets and reports", small), p("Monthly category limits, remaining/spent values, budget-exceeded notifications, category and daily totals, charts, CSV, and PDF reports.", small)],
            [p("Currency and recurrence", small), p("Group currency settings, protected exchange-rate configuration, converted-entry metadata, and recurring daily/weekly/monthly expenses.", small)],
            [p("Evidence and exports", small), p("Expense receipts, comment/approval history, activity feed, authenticated downloads, and report/export downloads as browser files.", small)],
        ], [4.0 * cm, 12.2 * cm], small),
        Spacer(1, 0.3 * cm),
        p("All monetary calculations remain integer based. Equal-split remainders are distributed in a fixed order; exact shares must equal the total; percentage splits must use whole numbers that total 100. These rules preserve the original report's determinism and zero-sum balance invariant.", body),
        PageBreak(),
        p("E.3 Security, Data Integrity, and Architecture", heading),
        p("The final implementation follows the layered architecture described in the main report: React client, Express routes/controllers, service-layer business logic, Prisma ORM, and PostgreSQL. New integrations were added without moving financial rules into the UI.", body),
        table([
            [p("Control", small), p("Implementation", small), p("Result", small)],
            [p("Authentication", small), p("JWT middleware protects API routes; bcrypt stores password hashes; authentication endpoints are rate limited.", small), p("Unauthenticated requests cannot access protected resources.", small)],
            [p("Authorization", small), p("Membership and administrator checks are applied before group, receipt, comment, approval, payment, budget, and recurring-rule operations.", small), p("Users see and change only resources within permitted groups.", small)],
            [p("Input and errors", small), p("Zod validation, central HTTP error handling, and safe client-facing error messages.", small), p("Invalid requests are rejected without exposing internal details.", small)],
            [p("Payment security", small), p("Razorpay secrets stay on the server; checkout signatures and optional webhooks are verified before settlement completion.", small), p("A client response alone cannot create a completed payment record.", small)],
            [p("Receipt security", small), p("Receipt metadata is stored with the expense; preview and download use membership-checked API routes.", small), p("Private supporting documents are not public URLs.", small)],
        ], [3.2 * cm, 8.0 * cm, 5.0 * cm], small),
        Spacer(1, 0.35 * cm),
        p("The PostgreSQL schema now includes receipts, comments, approvals, notifications, recurring expenses, budgets, exchange rates, and payment records alongside the original user, group, membership, expense, split, settlement, and activity entities. Prisma migrations make the schema evolution repeatable in both local and Docker environments.", body),
        PageBreak(),
        p("E.4 Verification Evidence and Delivery Readiness", heading),
        p("End-semester verification combined automated tests, build checks, Docker validation, and UI evidence. The evidence folder in the end-semester submission contains 38 non-empty feature screenshots covering authentication, groups, expenses, split validation, balances, settlements, reports, receipts, payments, and account settings.", body),
        table([
            [p("Verification activity", small), p("Evidence", small), p("Outcome", small)],
            [p("Automated tests", small), p("Vitest suites for server services/routes and React client workflows.", small), p("179 automated tests documented: 157 server tests and 22 client tests.", small)],
            [p("Static and production checks", small), p("ESLint for client and server; Vite production build.", small), p("Quality gates completed before end-semester delivery.", small)],
            [p("UI feature evidence", small), p("38 screenshots in 03_Testing/Evidence, including receipt preview, dashboard charts, Razorpay success, percentage validation, group overview, and registration.", small), p("Confirms visible behavior across the complete user journey.", small)],
            [p("Deployment verification", small), p("Docker Compose launches PostgreSQL, applies Prisma migrations, and runs the production application.", small), p("Reproducible application and database startup workflow.", small)],
        ], [4.1 * cm, 7.4 * cm, 4.7 * cm], small),
        Spacer(1, 0.35 * cm),
        p("E.5 Final Outcome", heading),
        p("ExpenseEase now provides a complete end-semester shared-expense workflow: secure access, group administration, deterministic splitting and balances, expense collaboration, protected receipts, budgeting and reports, recurring entries, currency support, payment-assisted settlements, notifications, and reproducible deployment. The enhancements preserve the original system's core engineering principles: deterministic arithmetic, separation of concerns, authorization at the service boundary, and testable business logic.", body),
    ]
    doc = SimpleDocTemplate(
        str(WORKING), pagesize=A4,
        rightMargin=1.7 * cm, leftMargin=1.7 * cm,
        topMargin=1.7 * cm, bottomMargin=2.0 * cm,
    )
    doc.build(story, onFirstPage=footer, onLaterPages=footer)


def merge():
    writer = PdfWriter()
    for pdf_path in (SOURCE, WORKING):
        reader = PdfReader(str(pdf_path))
        for page in reader.pages:
            writer.add_page(page)
    with OUTPUT.open("wb") as handle:
        writer.write(handle)


def update_submission_zip():
    temporary = SUBMISSION_ZIP.with_suffix(".updating.zip")
    replaced = False
    with zipfile.ZipFile(SUBMISSION_ZIP, "r") as source, zipfile.ZipFile(
        temporary, "w", compression=zipfile.ZIP_DEFLATED
    ) as destination:
        for item in source.infolist():
            if item.filename == ZIP_REPORT_PATH:
                destination.write(OUTPUT, ZIP_REPORT_PATH)
                replaced = True
            else:
                destination.writestr(item, source.read(item.filename))
    if not replaced:
        temporary.unlink(missing_ok=True)
        raise RuntimeError(f"Missing expected ZIP entry: {ZIP_REPORT_PATH}")
    os.replace(temporary, SUBMISSION_ZIP)


if __name__ == "__main__":
    build_appendix()
    merge()
    update_submission_zip()
    with zipfile.ZipFile(SUBMISSION_ZIP, "r") as archive:
        report_data = archive.read(ZIP_REPORT_PATH)
        print(f"Updated {ZIP_REPORT_PATH}: {len(report_data)} bytes; {len(archive.infolist())} ZIP entries")
    print(OUTPUT)
