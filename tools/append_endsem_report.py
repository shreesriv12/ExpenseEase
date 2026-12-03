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
        PageBreak(),
        p("E.6 Detailed Feature Catalogue: Accounts, Groups, and Expenses", heading),
        p("This section records the complete delivered feature set in detail. It supersedes earlier report statements that listed password reset, receipts, recurring expenses, multi-currency, notifications, or offline support as future enhancements; these capabilities are now integrated in the end-semester implementation.", body),
        table([
            [p("Feature", small), p("Delivered behavior", small), p("Protection / validation", small)],
            [p("Registration and login", small), p("Users register with name, email, and password, then sign in with a JWT-backed session persisted in browser local storage.", small), p("bcrypt hashes passwords; safe invalid-credential messages; rate limiting and Helmet headers.", small)],
            [p("Forgot / reset password", small), p("A user requests a reset token and uses it to set a new password. SMTP delivery is used when mail settings are configured.", small), p("Reset tokens are hashed, expire, and can be used only once; reset endpoints are rate limited.", small)],
            [p("Profile and account settings", small), p("Users edit display name and E.164 phone number, and change password using the current password.", small), p("All profile actions require authentication; phone data enables optional SMS alerts.", small)],
            [p("Groups and roles", small), p("Users create, update, archive, and restore groups; administrators add/remove members and promote/demote roles.", small), p("Group membership controls data visibility; administrator checks protect settings.", small)],
            [p("Expense lifecycle", small), p("Expenses include description, amount, payer, date, category, participants, and equal/exact/percentage split choice; authorized users edit or delete entries.", small), p("Creator-or-admin permission; Zod validation; integer-paise calculations; activity records.", small)],
            [p("Search and categories", small), p("Server-side expense search combines description keyword, payer, and date-range filters. Categories feed budgets and reports.", small), p("Results remain group-scoped and return an empty state for no matches.", small)],
            [p("Balances and settlements", small), p("Dynamic balances, deterministic debt suggestions, manual settlements, and cross-group dashboard totals.", small), p("Zero-sum accounting invariant; no self-settlement; group-member restriction.", small)],
        ], [3.2 * cm, 8.0 * cm, 5.0 * cm], small),
        PageBreak(),
        p("E.7 Reports, Exports, and Visual Analytics", heading),
        p("Reporting is not limited to a single summary. The final application provides on-screen analysis and two downloadable formats so groups can inspect, share, and retain their expense information.", body),
        table([
            [p("Feature", small), p("Delivered behavior", small), p("Evidence / result", small)],
            [p("Monthly spending report", small), p("Select a month to calculate group total spending, per-category totals, daily totals, and monthly budget status.", small), p("The spending dashboard refreshes as report data changes.", small)],
            [p("Pie / doughnut chart", small), p("A Chart.js doughnut chart visualizes the proportion of spending in each category, with legends and hover tooltips.", small), p("Category amounts are presented in rupees alongside a text breakdown.", small)],
            [p("Daily bar chart", small), p("A Chart.js bar chart visualizes daily spending across the selected month.", small), p("Charts are recreated when report data changes and handle unavailable canvas support gracefully.", small)],
            [p("Monthly budgets", small), p("Administrators set category, month, and rupee limit. The report shows spent, limit, and remaining amount.", small), p("New expenses trigger budget checks and budget-exceeded notifications.", small)],
            [p("Export as PDF", small), p("The app downloads a formatted monthly spending report PDF containing total spend, category information, and budget details.", small), p("PDF is generated in the Node service with PDFKit and delivered as a browser download.", small)],
            [p("Export as CSV", small), p("The app exports the group expense ledger as a CSV file for spreadsheet analysis or archival.", small), p("Export is membership protected and downloaded as a browser file.", small)],
            [p("Report evidence", small), p("The final evidence set includes spending dashboard charts, CSV export, PDF viewer, and generated PDF screenshots.", small), p("Feature screenshots 05-09 in 03_Testing/Evidence cover this workflow.", small)],
        ], [3.3 * cm, 8.1 * cm, 4.8 * cm], small),
        PageBreak(),
        p("E.8 Detailed Feature Catalogue: Collaboration, Receipts, Payments, and Alerts", heading),
        table([
            [p("Feature", small), p("Delivered behavior", small), p("Protection / validation", small)],
            [p("Receipt upload and preview", small), p("Members upload image or PDF receipts, preview them in the expense workflow, download them separately, and remove permitted files.", small), p("Files use local storage by default or Cloudinary when configured; routes verify group membership.", small)],
            [p("Receipt SMS alerts", small), p("After a receipt upload, other members with valid saved phone numbers can receive a Twilio SMS alert.", small), p("Missing or invalid numbers are skipped; SMS failure never prevents the receipt upload.", small)],
            [p("Expense comments", small), p("Members add collaboration notes; the interface shows author and timestamp. Authors or administrators can remove comments.", small), p("Expense-group membership is required for read/write access.", small)],
            [p("Expense approvals", small), p("Members can approve or reject an expense and include a review note.", small), p("Approval records are upserted per reviewer and visible only to authorized members.", small)],
            [p("In-app notifications", small), p("Notification panel lists events for the signed-in user and supports individual or all-notification read actions.", small), p("Recipient-specific access; notifications include collaboration and budget events.", small)],
            [p("Razorpay settlements", small), p("The settlement form creates a Razorpay order, opens Checkout, verifies the payment signature, and records the completed settlement.", small), p("Key Secret and webhook secret stay on the server; optional signed webhook reconciliation is supported.", small)],
            [p("Payment evidence", small), p("The evidence set includes Razorpay loading, card payment, confirmation, success, and settlement-after-payment screens.", small), p("Feature screenshots 10-19 in 03_Testing/Evidence cover balances and payment flow.", small)],
        ], [3.3 * cm, 8.1 * cm, 4.8 * cm], small),
        PageBreak(),
        p("E.9 Automation, Currency, PWA, and Delivery", heading),
        table([
            [p("Feature", small), p("Delivered behavior", small), p("Engineering outcome", small)],
            [p("Recurring expenses", small), p("Administrators schedule daily, weekly, or monthly expenses with amount, payer, category, participants, split type, and next run time. Schedules can be paused, resumed, or deleted.", small), p("Due schedules create ordinary expense records, balances, activity, and notifications.", small)],
            [p("Currencies and exchange rates", small), p("Groups select INR, USD, EUR, or GBP. Protected endpoints configure exchange rates; converted entries retain original amount and rate metadata.", small), p("Invalid currency settings or missing conversion rates are rejected.", small)],
            [p("PWA / offline shell", small), p("Vite PWA generates a service worker, precaches application assets, and supports installation where the browser permits it.", small), p("The application shell remains available offline; financial writes still require API connectivity.", small)],
            [p("Docker deployment", small), p("Docker Compose starts PostgreSQL 16, runs Prisma migrations, retains receipt storage volume, and serves the production application.", small), p("Environment-based configuration makes the setup reproducible.", small)],
            [p("Testing and quality", small), p("Vitest, Supertest, React Testing Library, ESLint, production build, and seeded demo data are available through root scripts.", small), p("179 automated tests documented, with 38 feature-evidence screenshots in the final submission.", small)],
        ], [3.3 * cm, 8.1 * cm, 4.8 * cm], small),
        Spacer(1, 0.45 * cm),
        p("End-semester result: ExpenseEase is delivered as a complete shared-expense application, rather than only a split-and-settle prototype. The user can authenticate, reset credentials, manage groups, record and collaborate on expenses, attach evidence, understand spending through pie/doughnut and bar charts, export PDF/CSV reports, receive notifications, use Razorpay settlements, automate recurring entries, and run the system as a PWA or through Docker.", body),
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
