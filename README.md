# ExpenseEase

ExpenseEase is a full-stack shared-expense management application for groups. It lets members record and split expenses, understand balances, settle debts, attach receipts, collaborate on entries, manage budgets, and export spending information.

It was developed for **Software Engineering & Project Management (CSN15101), MNNIT Allahabad**.

## Team

| Member | Registration number |
| --- | --- |
| Shreeya Srivastava | 20243267 |
| Shraddha Sharma | 20243266 |
| Rudransh Pratap Singh | 20243243 |
| Sachit Jain | 20243245 |

**Instructor:** Dr. Satarupa Chakrabarti

## Contents

- [Feature guide](#feature-guide)
- [Technology and architecture](#technology-and-architecture)
- [Run locally](#run-locally)
- [Docker deployment](#docker-deployment)
- [Configuration](#configuration)
- [Testing and quality](#testing-and-quality)
- [Project materials](#project-materials)

## Feature guide

### 1. Authentication, security, and sessions

- Register an account with a name, email address, and password.
- Sign in using JWT-based authentication; protected API routes require a valid token.
- Persist the signed-in session in browser local storage and restore it when the app reloads.
- Log out from the application.
- Store passwords only as bcrypt hashes.
- Request a password reset and set a new password using the reset-token workflow.
- Deliver reset email through Nodemailer when SMTP is configured.
- Apply rate limits to authentication and other sensitive endpoints.
- Apply Helmet security headers and safe, generic error responses for invalid credentials and unknown accounts.
- Scope data access to the user's group membership; unauthorized users cannot read or change group resources.

### 2. Profile management

- View and update the signed-in user's display name.
- Save or update a phone number in international E.164 format, such as `+919876543210`.
- Change a password by confirming the current password.
- Preserve profile changes after sign-out and sign-in.

### 3. Groups and membership

- Create a group with a name, optional description, and currency.
- View every group the current user owns or has joined.
- Open a group to see members, their roles, expenses, balances, settlements, activity, reports, and recurring rules.
- Add members, remove members, and control membership access to group information.
- Promote members to administrators or demote administrators to regular members.
- Allow administrators to rename or update group details, archive a group, or restore an archived group.
- Enforce administrator-only controls for group settings, budgets, recurring rules, and other administrative operations.
- Provide cross-group dashboard summaries for money owed by and owed to the signed-in user.

### 4. Expense management

- Add an expense with a description, amount, payer, date, category, currency, and chosen participants.
- Create equal, exact-amount, or percentage splits.
- Edit or delete an expense when the user is its creator or a group administrator.
- Prevent unauthorized users from modifying expense records.
- Recalculate balances after every expense change.
- Preserve a group activity trail so financial changes remain auditable.
- Search expenses on the server by description, payer, and date range; filters can be combined and cleared.
- Show a clear empty state when a search has no results.

### 5. Expense split rules

All money is handled in integer paise, never floating-point values.

| Split type | Behavior and validation |
| --- | --- |
| Equal | Divides the total among selected participants. Any remainder paise are assigned in a fixed order so individual shares always equal the total exactly. |
| Exact amount | Lets the user enter a share for each participant. The request is rejected unless all entered shares equal the expense total. |
| Percentage | Lets the user enter whole-number percentages. The request is rejected unless they total exactly 100; calculated rounding remainders are resolved deterministically. |

### 6. Balances, settlements, and debt simplification

- Calculate each group member's net balance from amounts paid, amounts owed, and settlements.
- Display positive balances as money owed to a member and negative balances as money the member owes.
- Keep amounts in paise and refresh summaries after expense or settlement updates.
- Record manual settlements between group members with amount, recipient, and optional note.
- Reject invalid settlements, including a payment to the same member.
- Preserve original expenses when a settlement is recorded and add the settlement to activity history.
- Produce deterministic debt-settlement suggestions by matching the largest debtor with the largest creditor.
- Show member names in suggestions and prefill the first outstanding suggested transfer in the settlement workflow.

### 7. Receipts and receipt alerts

- Upload image or PDF receipts to an expense.
- Store receipts locally by default, or in Cloudinary when Cloudinary credentials are configured.
- Preview images and PDFs within the expense experience and download files through a separate authenticated action.
- Require membership in the expense's group to list, preview, download, or delete a receipt.
- Safely display upload, preview, and download errors without exposing internal details.
- Notify other group members by SMS after a receipt upload when Twilio is configured.
- Send SMS only to members with saved, valid E.164 phone numbers; a failed or unavailable SMS delivery does not prevent the receipt upload.

### 8. Expense collaboration and approvals

- Add comments or collaboration notes to an expense.
- Associate each comment with its author and creation time.
- Let authorized group members view the collaboration discussion.
- Allow a comment author or group administrator to remove a comment.
- Allow group members to approve or reject an expense, with an optional review note.
- Protect all comments and approval actions with group-membership checks.

### 9. Activity and notifications

- Maintain a group activity feed for expense creation, updates, deletion, settlements, and supported administrative changes.
- Display activity messages and timestamps only to authorized group members.
- Create in-app notifications for relevant events, including budget-exceeded conditions and collaborative activity.
- View the current user's notifications, mark individual items as read, or mark all as read.
- Restrict notification access to its intended recipient.

### 10. Budgets and monthly spending reports

- Let group administrators set or update a rupee limit for a category in a selected month.
- Calculate category spending, configured limit, and remaining amount.
- Detect when an expense takes a category beyond its budget and create budget-exceeded notifications.
- Generate a monthly spending report showing total spend, category totals, daily totals, and budget status.
- Filter report data by month.
- Show spending visually with a Chart.js category doughnut chart and daily-spending bar chart.
- Keep a text category breakdown beside the charts and handle environments where canvas rendering is unavailable.
- Export the monthly report to PDF; the Node server generates PDFs with PDFKit.
- Export group expense data to CSV.

### 11. Categories and recurring expenses

- Assign a category to every expense, such as Food or Travel.
- Use categories in searches, monthly reports, budgets, CSV exports, and PDF reports.
- Create a recurring-expense rule with description, amount, category, payer, split type, participants, frequency, and next run time.
- Support daily, weekly, and monthly schedules.
- Process due rules into normal expense records, updating balances, activity, and notifications.
- Pause, reactivate, or delete a recurring rule so stopped schedules do not generate further expenses.

### 12. Currencies and exchange rates

- Set a group currency and consistently display monetary values in that currency.
- Support INR, USD, EUR, and GBP in the application workflow.
- Store original amounts and exchange-rate information for converted entries.
- Configure exchange rates through protected server endpoints.
- Reject invalid currencies and missing or invalid exchange-rate data.

### 13. Razorpay settlements

- Start a Razorpay order for a group settlement.
- Expose only the Razorpay Key ID to the browser; order creation and signature verification stay on the server.
- Verify the payment signature before recording a successful settlement payment.
- Record provider order/payment identifiers and payment status.
- Use Razorpay test credentials for development.
- Optionally reconcile successful payments through a signed Razorpay webhook at `/api/payments/razorpay/webhook`.
- Restrict payment state and settlement actions to group members.

### 14. Progressive Web App support

- Build the React client as a Progressive Web App through Vite PWA.
- Generate a service worker and precache application assets.
- Support offline delivery of the application shell and installable web-app behavior where supported by the browser.

## Technology and architecture

| Area | Implementation |
| --- | --- |
| Client | React, Vite, React Router, Axios, Chart.js, Vite PWA |
| API | Node.js, Express, Zod request validation |
| Database | PostgreSQL 16 with Prisma ORM |
| Security | bcrypt, JWT, Helmet, CORS, rate limiting |
| Payments | Razorpay Checkout, server-side order creation and verification |
| Files and messaging | Multer, local receipt storage, optional Cloudinary, Twilio, Nodemailer |
| Reports | CSV generation and PDFKit PDF generation |
| Testing | Vitest, Supertest, React Testing Library |
| Deployment | Docker and Docker Compose |

The application uses a layered design: React UI -> Express routes/controllers -> service-layer business logic -> Prisma -> PostgreSQL. Services keep split calculation, balances, settlements, receipts, reports, notifications, and recurrence logic independent of the UI. A central error handler returns structured API failures without leaking internal details.

## Repository layout

```text
ExpenseEase/
|-- client/          React/Vite single-page application
|-- server/          Express API, Prisma schema, migrations, and seed data
|-- docker/          PostgreSQL Docker initialization
|-- docs/            Project documentation and design material
|-- sample_data/     Demo accounts, inputs, and expected outcomes
|-- submission/      Organized course-submission material
|-- docker-compose.yml
`-- README.md
```

## Run locally

### Prerequisites

- Node.js 20 or later
- npm
- PostgreSQL 16 running locally, or Docker Desktop for the Docker workflow

### Setup

```powershell
# Install workspace dependencies
npm install

# Copy the example configuration, then set a strong JWT secret
Copy-Item server/.env.example server/.env

# Apply PostgreSQL migrations and create demo data
npm run setup

# Start the API and client together
npm run dev
```

The client runs at `http://localhost:5173`; the API runs at `http://localhost:3001`. Set `DATABASE_URL` in `server/.env` to an available PostgreSQL database before running setup.

To reseed demo data independently:

```bash
npm run seed
```

See [sample_data/README.md](sample_data/README.md) for demo accounts, sample inputs, and expected outcomes.

## Docker deployment

Docker Compose starts PostgreSQL, applies production migrations, and serves the built application on port 3001.

```bash
npm run docker:up
```

Open `http://localhost:3001`. Stop the stack with:

```bash
npm run docker:down
```

## Configuration

Start from `server/.env.example`. The essential development configuration is:

```env
DATABASE_URL="postgresql://expenseease:expenseease@localhost:5432/expenseease?schema=public"
JWT_SECRET=replace-with-a-long-random-secret
PORT=3001
CORS_ORIGIN=http://localhost:5173
APP_URL=http://localhost:5173
```

Optional integrations are disabled unless their credentials are set.

| Integration | Variables | Use |
| --- | --- | --- |
| Razorpay | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | Settlement checkout, verification, and optional webhook reconciliation |
| Cloudinary | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Cloud receipt storage instead of local receipt storage |
| Twilio | `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_MESSAGING_SERVICE_SID` | SMS receipt alerts |
| SMTP | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | Password-reset email delivery |

Restart the server after changing environment values. Use Razorpay test-mode credentials in development.

## Testing and quality

Run these commands from the repository root:

```bash
npm test
npm run lint
npm run build
npm run test:coverage
```

The automated suites cover split calculation and validation, balances, settlements, authorization, expense editing and deletion, authentication, receipt access, API integrations, client workflows, and chart behavior. The latest verified project record is **179 automated tests passed**: 157 server tests and 22 client tests, alongside lint and production-build checks.

## Project materials

Course deliverables are organized under `submission/`:

```text
01_Report/                 Project report and AI-use disclosure
02_Requirements/           SRS and user stories
03_Design/                 Architecture, database, UML, and wireframes
04_Source_Code/            Source-code snapshot and sample configuration
05_Testing/                Test cases and evidence
06_Project_Management/     Plans, meetings, risks, and Git history
07_Demo/                   Demo-video link file
```

Additional references:

- [Submission checklist](SUBMISSION_CHECKLIST.md)
- [AI usage disclosure](AI_USAGE_DISCLOSURE.md)
- [Sample data guide](sample_data/README.md)
