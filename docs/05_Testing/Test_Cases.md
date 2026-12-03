# Test Cases

This plan assigns cases evenly across the team. Actual Result, Status, and Evidence stay blank until the assigned tester executes the case.

| ID | Tester | Module | Input / Description | Expected Result | Actual Result | Status | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| TC-01 | Shreeya Srivastava | Groups | Create a group with a valid name | New group is created and returned to the owner |  |  |  |
| TC-02 | Shreeya Srivastava | Groups | Create a group with an empty name | Validation error is returned |  |  |  |
| TC-03 | Shreeya Srivastava | Membership | Add a valid registered member to a group | Member is added once and appears in group data |  |  |  |
| TC-04 | Shreeya Srivastava | Membership | Add the same member twice | Duplicate membership is rejected |  |  |  |
| TC-05 | Shreeya Srivastava | Membership | Remove a member as group owner | Member is removed from the group |  |  |  |
| TC-06 | Shreeya Srivastava | Membership | Remove a member as non-owner | Authorization error is returned |  |  |  |
| TC-07 | Shreeya Srivastava | Group UI | Open the group page with no groups | Empty state and group creation action are shown |  |  |  |
| TC-08 | Shreeya Srivastava | Group UI | Open a group with several members | Group details and member list render correctly |  |  |  |
| TC-09 | Shreeya Srivastava | Integration | Load group data after sign-in | UI displays only accessible groups |  |  |  |
| TC-10 | Shraddha Sharma | Registration | Register with valid name, email, and password | Account is created and a valid response is returned |  |  |  |
| TC-11 | Shraddha Sharma | Registration | Register with an existing email address | Duplicate-account error is returned |  |  |  |
| TC-12 | Shraddha Sharma | Validation | Submit registration without a password | Validation error identifies the missing field |  |  |  |
| TC-13 | Shraddha Sharma | Login | Sign in with valid credentials | User receives an authenticated session or token |  |  |  |
| TC-14 | Shraddha Sharma | Login | Sign in with invalid password | Authentication error is returned safely |  |  |  |
| TC-15 | Shraddha Sharma | JWT | Access protected route with valid token | Protected response is returned |  |  |  |
| TC-16 | Shraddha Sharma | JWT | Access protected route with no token | Unauthorized response is returned |  |  |  |
| TC-17 | Shraddha Sharma | JWT | Access protected route with malformed token | Unauthorized response is returned safely |  |  |  |
| TC-18 | Shraddha Sharma | Auth UI | Submit login with empty required fields | Inline validation messages are displayed |  |  |  |
| TC-19 | Rudransh Pratap Singh | Expenses | Create expense with valid amount and participants | Expense is stored and returned with split data |  |  |  |
| TC-20 | Rudransh Pratap Singh | Expenses | Create expense with zero or negative amount | Validation error is returned |  |  |  |
| TC-21 | Rudransh Pratap Singh | Expenses | Edit expense as its creator | Updated values are stored and displayed |  |  |  |
| TC-22 | Rudransh Pratap Singh | Expenses | Edit expense as non-owner | Authorization error is returned |  |  |  |
| TC-23 | Rudransh Pratap Singh | Expenses | Delete expense as its creator | Expense is removed from group activity |  |  |  |
| TC-24 | Rudransh Pratap Singh | Equal Split | Split 10,000 paise across three members | Shares total 10,000 and remainder is deterministic |  |  |  |
| TC-25 | Rudransh Pratap Singh | Exact Split | Submit shares equal to expense total | Exact shares are accepted |  |  |  |
| TC-26 | Rudransh Pratap Singh | Exact Split | Submit shares not equal to expense total | Validation error is returned |  |  |  |
| TC-27 | Rudransh Pratap Singh | Percentage Split | Submit percentages totaling 100 | Calculated shares total expense amount |  |  |  |
| TC-28 | Sachit Jain | Percentage Split | Submit percentages totaling less than 100 | Validation error is returned |  |  |  |
| TC-29 | Sachit Jain | Balances | Load balances after expenses are added | Member balances are calculated consistently |  |  |  |
| TC-30 | Sachit Jain | Balances | Apply settlement to a group balance | Payer and receiver balances update correctly |  |  |  |
| TC-31 | Sachit Jain | Debt Simplification | Use two debtors and one creditor | Suggested transfers settle balances with minimal transfers |  |  |  |
| TC-32 | Sachit Jain | Settlements | Create settlement between distinct members | Settlement is stored and listed for group |  |  |  |
| TC-33 | Sachit Jain | Settlements | Select same payer and receiver | Validation prevents invalid settlement |  |  |  |
| TC-34 | Sachit Jain | Dashboard | Load dashboard for group with expenses | Summary cards, balances, and settlements render correctly |  |  |  |
| TC-35 | Sachit Jain | Docker | Start application and database services | Services start and application connects to database |  |  |  |
| TC-36 | Sachit Jain | Demo | Follow demo setup from clean environment | Required workflow can be demonstrated |  |  |  |

Execution note: record real observed results, status, and supporting evidence only after each assigned tester performs the case.
