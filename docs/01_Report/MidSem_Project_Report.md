# ExpenseEase: Mid-Semester Project Report

> **Replace before submission:** `[Group Number]`, `[Section]`, `[Submission Date]`, and the signature/confirmation details. Insert the indicated diagrams and screenshots from the `submission` folder while exporting this document to PDF.

## Cover Page

**Project title:** ExpenseEase – Shared Expense Management System  
**Course:** Software Engineering and Project Management (CSN15101)  
**Group number:** [Group Number]  
**Section:** [Section]  
**Submitted to:** Dr. Satarupa Chakrabarti  
**Submission date:** [Submission Date]

| Member | Registration Number |
|---|---|
| Shreeya Srivastava | 20243267 |
| Shraddha Sharma | 20243266 |
| Rudransh Pratap Singh | 20243243 |
| Sachit Jain | 20243245 |

---

## Executive Summary

ExpenseEase is a web-based application for managing expenses shared by friends, roommates, travel groups, and student teams. Informal methods such as chat messages, handwritten notes, and spreadsheets often make it difficult to identify who paid, who owes money, and whether a debt has already been settled. ExpenseEase provides one consistent place to record group expenses, calculate each member’s balance, and suggest repayments.

The application allows authenticated users to create groups, add registered members, add expenses, and divide those expenses using equal, exact-amount, or percentage-based splitting. It calculates balances from stored expenses and settlements rather than relying on manually maintained totals. The application uses integer paise for monetary calculation, preventing floating-point rounding errors. A deterministic debt-simplification service produces a smaller set of suggested transfers while preserving every member’s final net balance.

The project was developed using an iterative and incremental process. Requirements, architecture, database design, wireframes, implementation, and testing were developed in connected increments. The present version includes authentication, group management, expense management, three split types, balance views, debt simplification, settlement recording, dashboard summaries, and an activity feed. The system is implemented with React and Vite on the client, Node.js and Express on the server, and PostgreSQL with Prisma ORM for persistent storage. Automated tests, linting, and production-build checks have been used to validate the implemented work.

## 1. Problem Statement and Motivation

Shared spending is common in student accommodation, trips, events, and group projects. A person may pay for food, transport, rent, supplies, or tickets on behalf of several people. In practice, these expenses are commonly tracked through chat messages or simple spreadsheets. This approach causes several problems: entries can be forgotten, participants may disagree on a split, calculations are often done manually, and circular debts make final settlement confusing.

For example, if A pays for dinner, B pays for transport, and C pays for supplies, every member must determine the total amount paid, the total amount owed, and the final set of repayments. Manual calculation becomes error-prone as the number of people and expenses increases. Even a one-paise rounding error can produce balances that do not add up correctly. A system is therefore required to record expenses accurately, calculate balances consistently, and present a clear settlement plan.

ExpenseEase addresses this problem by providing a controlled group-expense workflow. Each expense records its payer, amount, date, category, participants, and split type. The system verifies that splits are valid before saving the expense. It then calculates net balances and simplified debts automatically. This reduces calculation errors, improves transparency, and gives members an auditable history of expenses and settlements.

## 2. Project Objectives

The objectives of ExpenseEase are:

1. To provide secure registration and login for users.
2. To allow users to create groups and manage group membership.
3. To record shared expenses with equal, exact-amount, and percentage split methods.
4. To preserve monetary accuracy by storing and calculating money in integer paise.
5. To calculate the net balance of every group member from expenses and settlements.
6. To simplify debt settlements while preserving the final balance of each member.
7. To allow members to record settlements without modifying historic expense records.
8. To provide an activity history and dashboard summary for transparency.
9. To build a maintainable system with separation between user interface, API, business logic, and persistence.
10. To validate important business rules through automated testing.

## 3. Scope of the Project

### 3.1 Included Features

The current scope includes the following features:

- User registration and JWT-protected login.
- Group creation and membership management.
- Administrator-controlled addition of registered members to groups.
- Viewing groups, members, and expense history.
- Creating expenses with equal, exact, and percentage splits.
- Editing and deleting authorised expenses.
- Accurate balance calculation based on expense shares and settlements.
- Deterministic debt simplification.
- Settlement recording between two group members.
- Activity records for important group actions.
- Dashboard-level summaries across groups.
- Automated unit and API-oriented tests.

### 3.2 Excluded Features

The following features are intentionally outside the mid-semester scope:

- Online payment gateway integration.
- Bank account, UPI, card, or wallet integration.
- OCR-based receipt scanning.
- Multi-currency conversion.
- Native Android or iOS applications.
- Social-media login.
- Push notifications, email reminders, and recurring expenses.
- Advanced reporting or tax calculation.

These exclusions keep the project achievable within the semester while allowing the team to focus on accurate expense processing, security, and testable core functionality.

### 3.3 Assumptions and Constraints

The system assumes that users enter truthful expense details and that all participants in an expense are already registered group members. The current version supports Indian Rupees and represents currency as paise. Internet access is required for a deployed version; however, development is supported locally through Docker and PostgreSQL. The project is constrained by the academic semester timeline, the availability of four team members, and the need to demonstrate working functionality during evaluation.

## 4. Stakeholder Identification

| Stakeholder | Interest in the System | Influence | Expectations |
|---|---|---|---|
| Group members | Accurate recording of shared expenses and balances | High | Simple expense entry, correct balances, privacy |
| Group administrators | Group membership and data oversight | High | Ability to add members and manage group information |
| Development team | Delivery of a reliable academic project | High | Clear requirements, maintainable code, testing evidence |
| Course evaluator | Assessment of engineering process and progress | High | Traceable requirements, design, working feature, tests |
| Future maintainer | Understanding and extending the codebase | Medium | Modular architecture, documentation, readable code |

## 5. Requirements Specification

### 5.1 Functional Requirements

| ID | Functional Requirement | Priority |
|---|---|---|
| FR-01 | The system shall allow a visitor to register with valid details. | Must |
| FR-02 | The system shall authenticate registered users and protect private routes. | Must |
| FR-03 | The system shall allow an authenticated user to create a group. | Must |
| FR-04 | The system shall allow a group administrator to add registered users to a group. | Must |
| FR-05 | The system shall allow group members to view their groups and group data. | Must |
| FR-06 | The system shall allow group members to create equal-split expenses. | Must |
| FR-07 | The system shall support exact-amount and percentage-based expense splits. | Must |
| FR-08 | The system shall reject an expense when participant shares do not equal its total. | Must |
| FR-09 | The system shall allow authorised users to edit or delete an expense. | Should |
| FR-10 | The system shall calculate and display the net balance of every group member. | Must |
| FR-11 | The system shall generate deterministic debt-simplification suggestions. | Must |
| FR-12 | The system shall record settlements and update computed balances. | Should |
| FR-13 | The system shall display group activity and dashboard totals. | Should |

### 5.2 Non-Functional Requirements

| ID | Requirement | Verification Method |
|---|---|---|
| NFR-01 | Passwords shall never be stored as plain text. | Review bcrypt password-hashing implementation and auth tests. |
| NFR-02 | Protected resources shall require a valid JWT. | API integration tests for authenticated and unauthenticated requests. |
| NFR-03 | Monetary values shall be processed as integer paise. | Unit tests for equal, exact, and percentage split calculation. |
| NFR-04 | The sum of all group net balances shall be zero. | Balance-service automated tests. |
| NFR-05 | Invalid input shall be rejected before persistence. | Zod validation and API tests. |
| NFR-06 | The application shall be maintainable through layered modules. | Architecture and code review. |
| NFR-07 | Development setup shall be reproducible. | Docker Compose, Prisma migrations, README instructions. |
| NFR-08 | The application shall provide clear error responses without exposing internal details. | Error middleware and API test review. |

### 5.3 Requirements Prioritisation

Must-have requirements are needed for a usable expense-sharing workflow: authentication, groups, expenses, exact balance calculations, and debt simplification. Should-have requirements improve operational usability: settlements, editing, deletion, activity, and dashboard summaries. Features such as payment gateway integration, receipt scanning, reminders, and multi-currency support are treated as future enhancements because they are not necessary to prove the core problem solution.

## 6. Requirements Model

### 6.1 Actors

- **Visitor:** an unauthenticated person who can register or log in.
- **Registered Member:** an authenticated user who belongs to one or more groups.
- **Group Administrator:** a group member with authority to add members and manage relevant group data.
- **System:** performs validation, calculation, storage, balance generation, and activity recording.

### 6.2 Use-Case Description

The project includes a separate use-case diagram and user-story document in `02_Requirements`. The central use cases are registration/login, create group, add members, add expense, view expenses, edit/delete expense, view balances, simplify debts, record settlement, and view dashboard/activity history.

**UC-04: Add Expense**

**Primary actor:** Registered Member  
**Preconditions:** The actor is authenticated and belongs to the selected group.  
**Trigger:** The actor selects the Add Expense option.

**Main success scenario:**

1. The member selects the group and opens the expense form.
2. The member enters a description, amount, payer, date, category, participants, and split method.
3. The member submits the form.
4. The system validates the data and confirms that all participants are group members.
5. The system calculates shares in paise and verifies that they total the entered expense amount.
6. The system stores the expense and associated shares.
7. The system records activity and recalculates balances when requested.

**Alternative scenarios:** Invalid totals, invalid percentages, unauthorised access, missing input, or non-membership cause the request to be rejected with a clear error message.  
**Postcondition:** A valid expense becomes part of the group history and affects subsequent balance calculations.

**UC-09: Record Settlement**

**Primary actor:** Registered Member  
**Preconditions:** Both payer and receiver are members of the selected group.  
**Main success scenario:** The member selects payer, receiver, amount, and note; the system validates and stores the settlement; then balances and activity history reflect the recorded payment.  
**Postcondition:** The settlement is preserved as an auditable record without changing the original expense data.

### 6.3 User Stories

| ID | User Story | Acceptance Criterion |
|---|---|---|
| US-01 | As a visitor, I want to register so that I can use the system. | Given valid details, when registration is submitted, then an account is created. |
| US-02 | As a member, I want to log in so that my groups are protected. | Given valid credentials, when I log in, then I receive access to my dashboard. |
| US-03 | As a member, I want to create a group so that I can share costs. | Given I am authenticated, when I enter a valid name, then a group is created and I become its admin. |
| US-04 | As an admin, I want to add registered people so that they can participate. | Given I am the admin, when I select a registered user, then the user joins the group. |
| US-05 | As a member, I want to add an equal-split expense so that everyone pays fairly. | Given valid participants, when I save an equal split, then all shares total the expense amount. |
| US-06 | As a member, I want exact and percentage splits so that custom contributions are supported. | Given valid exact totals or 100% percentages, when I save, then the expense is stored. |
| US-07 | As a member, I want accurate net balances so that I know whether I owe money. | Given group records exist, when I view balances, then each member’s net amount is shown. |
| US-08 | As a member, I want simplified debts so that fewer repayments are needed. | Given calculated balances, when I request simplification, then suggested transfers preserve final balances. |
| US-09 | As a member, I want to record a settlement so that paid amounts are reflected. | Given valid group members, when a settlement is recorded, then balances update. |

## 7. System Design

### 7.1 Architectural Design

**Insert Figure 1 here: Architecture Diagram (`submission/03_Design/Achitechtural Diagram.pdf`).**

ExpenseEase uses a layered client-server architecture. The React single-page application presents screens and sends JSON requests through Axios. The Express REST API receives requests, applies authentication and validation, and directs work to controllers. Controllers coordinate the request and invoke service modules. Services contain business rules such as split calculation, balances, settlement effects, and debt simplification. Prisma ORM connects the service layer to PostgreSQL.

This separation provides high cohesion and low coupling. The user interface does not directly access the database. The debt simplifier and split logic are deliberately separated from HTTP and database operations, making them easier to test. The architecture also allows a future mobile client to use the same API.

### 7.2 Module Description

| Module | Responsibilities |
|---|---|
| Client UI | Login, registration, group views, expense forms, balance/dashboard screens, user feedback. |
| Authentication | Password hashing, JWT creation, protected-route verification. |
| Groups | Group creation, membership management, authorisation checks. |
| Expenses | Expense creation, editing, deletion, participant and split validation. |
| Split Service | Equal, exact, and percentage share calculation with deterministic rounding. |
| Balance Service | Computes paid and owed values to derive net balances. |
| Debt Simplifier | Produces settlement suggestions from creditors and debtors. |
| Settlement Service | Stores recorded repayments and ensures they affect balances. |
| Activity Service | Creates a readable audit trail for group actions. |
| Persistence | Prisma schema, migrations, PostgreSQL database access. |

### 7.3 Database Design

**Insert Figure 2 here: Database Design / ER Diagram (`submission/03_Design/Database Design.pdf`).**

The core database entities are User, Group, GroupMember, Expense, ExpenseSplit, Settlement, and Activity. A user can belong to multiple groups through GroupMember. A group can contain multiple expenses, settlements, and activities. Every expense has one payer and multiple ExpenseSplit records. This design supports different split methods while retaining the exact share allocated to each participant.

The many-to-many relationship between users and groups is represented by GroupMember, which stores the role of a member. ExpenseSplit records link an expense to each participating user and store the share in paise. This normalised structure reduces duplicate data and supports accurate recalculation of balances.

### 7.4 Important Design Decisions

**Integer paise instead of floating point:** Currency values are stored as integers in the smallest unit. For example, ₹100.50 is stored as 10,050 paise. This eliminates common floating-point errors.

**Deterministic rounding:** Equal and percentage splits may leave a remainder. Remaining paise are allocated in a fixed user-ID order. The same input therefore always produces the same split and the total always equals the expense amount.

**Computed balances:** Balances are calculated from expenses and settlements, rather than stored as a mutable cached total. This approach avoids stale balance values and supports auditability.

**Authorisation checks:** Only authenticated group members can access group data. Edit and delete operations are restricted to the expense creator or group administrator according to the applicable rules.

**Pure business services:** The splitting and debt-simplification modules are independent of web requests and database access. This improves testability and reduces the risk of logic being duplicated in controllers.

### 7.5 UML and Interface Design

**Insert Figure 3 here: UML diagrams (`submission/03_Design/UML_Diagrams.pdf`).**  
**Insert Figure 4 here: Wireframes (`submission/03_Design/Wireframes.pdf`).**

The wireframes guided the implementation of the authentication, dashboard, group details, expense entry, balances, settlement, and activity-history screens. Their purpose was to validate the expected user flow before completing the frontend. The user interface aims to minimise the number of actions required to add an expense and to make balance information understandable at a glance.

## 8. Technology Stack and Justification

| Layer | Technology | Justification |
|---|---|---|
| Frontend | React, Vite, Axios | Component-based SPA development, fast local build process, simple API integration. |
| Backend | Node.js, Express | Lightweight REST API framework with clear routing and middleware. |
| Validation | Zod | Declarative validation of incoming request data. |
| Database | PostgreSQL 16 | Reliable relational data storage for users, groups, and financial records. |
| ORM | Prisma | Type-safe schema management, migrations, and structured data access. |
| Security | bcrypt, JWT, Helmet | Password hashing, authenticated access, and safer HTTP headers. |
| Testing | Vitest, Supertest | Fast unit testing and API integration testing. |
| Environment | Docker Compose | Reproducible PostgreSQL and application setup. |

## 9. Implementation Progress

The implementation is organised into completed increments. The first increment established authentication and basic group workflows. Users can register, log in, create groups, and manage membership. The second increment implemented expense recording and all required split modes. Validation rejects inconsistent exact shares and invalid percentage totals.

The third increment implemented balance calculation, debt simplification, settlements, the activity feed, and dashboard summaries. The current user interface supports a complete workflow from registration to creating a group, recording an expense, viewing balances, and recording a settlement. This satisfies the mid-semester requirement to demonstrate a meaningful working end-to-end feature.

**Insert Figure 5 here: Screenshot of registration/login screen.**  
**Insert Figure 6 here: Screenshot of group creation or group detail screen.**  
**Insert Figure 7 here: Screenshot of add-expense screen.**  
**Insert Figure 8 here: Screenshot of balances/settlement screen.**

The screenshots should be selected from `submission/05_Testing/Test_Evidence` and labelled with short captions such as “Figure 5: Authenticated user dashboard” and “Figure 8: Recorded settlement and updated balances.”

## 10. Testing Performed

Testing has been applied at several levels. Unit tests verify pure business rules, especially split calculation, balance calculation, and debt simplification. API integration tests verify routes, authentication, input validation, and protected access against an isolated test database. Client tests verify important UI utilities and interactions. In addition, static analysis and production builds were used as quality gates.

On 30 September 2026, the repository-level test command completed successfully with **157 server tests and 22 client tests**, giving **179 passing tests** in total. The lint and production-build commands also completed successfully. The server suite uses an isolated `expenseease_test` PostgreSQL database so that test data does not affect the development database.

| Test ID | Feature | Input / Condition | Expected Result | Status |
|---|---|---|---|---|
| TC-01 | Equal split | 10,000 paise split among three users | Shares total 10,000; remainder allocation is deterministic | Pass |
| TC-02 | Exact split validation | Entered shares do not equal total | Validation error; expense not persisted | Pass |
| TC-03 | Percentage split validation | Percentages do not equal 100 | Validation error; expense not persisted | Pass |
| TC-04 | Balance calculation | Paid amount and owed shares | Net balances are correct and total zero | Pass |
| TC-05 | Debt simplification | Two debtors and one creditor | Suggested transfers settle all balances | Pass |
| TC-06 | Authentication | Request protected endpoint without JWT | Request is rejected | Pass |
| TC-07 | Settlement | Valid transfer between group members | Settlement stored and balances updated | Pass |
| TC-08 | Group authorisation | Non-member requests group data | Request is denied | Pass |

**Insert Figure 9 here: Screenshot of successful automated test output.**  
**Insert Figure 10 here: Screenshot of a tested browser workflow.**

## 11. Project Management Status

### 11.1 Development Process

The team followed an iterative and incremental software development lifecycle. Requirements and design were prepared first to establish a baseline. The implementation then progressed through small, usable increments. Each increment was integrated with the existing system, tested, and reviewed before the next increment was completed. This approach reduced integration risk and provided demonstrable functionality early in the project.

| Increment | Main Deliverable | Status |
|---|---|---|
| 1 | Requirements, user stories, architecture, data model, wireframes | Complete |
| 2 | Authentication, groups, membership workflow | Complete |
| 3 | Expense CRUD and equal/exact/percentage split logic | Complete |
| 4 | Balances, debt simplification, settlements, dashboard, activity | Complete |
| 5 | Docker setup, documentation, tests, screenshots, final packaging | In final verification |

### 11.2 Current Progress and Pending Work

Core development and automated quality checks are complete. The remaining submission-oriented tasks are confirmation of group number and section, recording and publishing an accessible demonstration video, finalising signed/confirmed meeting and contribution evidence, and packaging the verified ZIP submission. Accessibility improvements, responsive refinements, and optional future features may be considered after the mid-semester evaluation.

### 11.3 Risk Management

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Incorrect rounding in splits | Medium | High | Integer paise arithmetic, deterministic rules, unit tests. |
| Scope creep | Medium | Medium | Keep excluded features outside the current release. |
| Integration defects | Medium | High | Incremental integration and API tests. |
| Security issue | Low | High | JWT, bcrypt, validation, protected routes. |
| Member unavailability | Medium | High | Shared knowledge, task allocation, weekly tracking. |
| Deadline pressure | High | High | Defined milestones, checklist, early evidence collection. |
| Demo failure | Medium | High | Seed data, rehearsal, and final checklist. |

## 12. Individual Contribution

| Member | Main Contribution | Evidence / Modules | Contribution |
|---|---|---|---|
| Shreeya Srivastava | Group and membership integration | Group/group-data APIs, membership rules, group UI, tests, documentation review | 25% |
| Shraddha Sharma | Authentication integration | Auth API, validation, JWT, registration/login UI, tests, README review | 25% |
| Rudransh Pratap Singh | Expense and split integration | Expense APIs, split validation, expense/activity UI, tests, test-case review | 25% |
| Sachit Jain | Balance and settlement integration | Balance/debt/settlement APIs, dashboard/balance UI, Docker verification, evidence and demo preparation | 25% |

The contribution table is supported by the project task-allocation record, contribution record, and Git commit history. Every member should review and confirm this table before the final submission.

## 13. Challenges Faced and Solutions Attempted

The most significant technical challenge was monetary precision. Splitting an amount equally or by percentage can produce fractions of a paise. Floating-point arithmetic could lead to totals that are one or more paise different from the stored expense amount. The team addressed this by storing money as integer paise and allocating remainders in a fixed user-ID order.

Another challenge was debt simplification. A simple display of balances does not necessarily show the easiest payment sequence. The implemented service divides members into creditors and debtors, matches the largest outstanding positions, and creates transfers until all balances are settled. The method is deterministic and keeps the number of transfers low while preserving the final net balance of every user.

Authorisation was also important because financial data must not be visible or editable by unrelated users. JWT middleware protects private routes, while group membership and creator/admin checks are applied before sensitive operations. Finally, database and Prisma setup issues were controlled through Docker-based PostgreSQL setup, migration scripts, and isolated test-database configuration.

## 14. Work Planned for the Remaining Semester

The team plans to complete the following tasks after the mid-semester evaluation:

1. Record a 5–7 minute demo video showing registration, group creation, expense splitting, balances, and settlement.
2. Verify that the demo link works without requiring access approval.
3. Finalise group administration details, meeting confirmations, and contribution declarations.
4. Add final screenshots of successful tests and browser workflows.
5. Improve accessibility, responsiveness, validation messages, and error feedback where required.
6. Review the complete submission against the Moodle checklist.
7. Create and verify the final ZIP package with source code, documents, diagrams, test evidence, and demo-link file.

Potential future product features include recurring expenses, payment integration, notifications, receipt scanning, multiple currencies, exportable reports, and a mobile application. These are not part of the current assessed scope.

## 15. Conclusion

ExpenseEase addresses a common practical problem: accurately managing expenses that are paid by one person but shared by a group. The project has progressed from requirements and prototypes to a working full-stack application with secure authentication, group management, expense splitting, balance calculation, debt simplification, settlements, and activity tracking.

The main engineering focus has been correctness and traceability. Integer paise calculations, strict split validation, computed balances, role-based authorisation, a layered architecture, and automated tests reduce the risk of incorrect financial information. The project demonstrates a complete end-to-end workflow and provides the design, testing, and management evidence required for the mid-semester evaluation. The remaining work is primarily final evidence collection, demonstration preparation, and submission verification.

## 16. References

1. Prisma Documentation. Available at: https://www.prisma.io/docs
2. Express Documentation. Available at: https://expressjs.com/
3. React Documentation. Available at: https://react.dev/
4. OWASP Foundation. *OWASP Top 10*. Available at: https://owasp.org/www-project-top-ten/
5. Sommerville, I. *Software Engineering*.
6. Course material: software life-cycle models, requirements validation, traceability, software design principles, and software testing.

## Appendix A: AI-Use Disclosure

The team used GitHub Copilot (MAI-Code-1.1-Flash) for repository review, documentation drafting, status correction, and project-management record updates. Generated wording was reviewed against the actual repository state, Git history, and test output. Students modified the drafted content where needed and remain responsible for the correctness, security, originality, and explainability of all submitted work.

## Appendix B: Submission Evidence Checklist

- [ ] Replace group number, section, date, and any remaining placeholders.
- [ ] Insert the architecture, database, UML, use-case, and wireframe diagrams.
- [ ] Insert captions for selected working-system and test-output screenshots.
- [ ] Confirm individual contributions with all team members.
- [ ] Add the accessible demo-video link in the report and `DEMO_VIDEO_LINK.txt`.
- [ ] Export the report to PDF and inspect layout, tables, figures, and page numbers.
- [ ] Verify that the final ZIP opens and contains all required folders.
