# Business Esbjerg – Holiday Planner

Business Esbjerg uses spreadsheets to keep track of holiday. We made a system instead. Employees can see their holiday and apply for it, the accountant approves or rejects, and the system owner handles users, work schedules, holiday rules and public holidays. Everything is in hours with two decimals, and we follow the Danish holiday rules from the case and the clarifications from the meeting on 16 November.

3rd semester exam project, Datamatiker, SEA. Made by Domantas, Jes, Kasper and Ahmed.

## Contents

- [Links](#links)
- [Structure](#structure)
- [Run locally](#run-locally)
- [Running tests](#running-tests)
- [Testing strategy (TDD / TL)](#testing-strategy-tdd--tl)
- [Security and access policies](#security-and-access-policies)
- [Deployment](#deployment)
- [Assumptions](#assumptions)
- [Project management and workflow](#project-management-and-workflow)
- [Sustainability](#sustainability)
- [State of the project and known bugs](#state-of-the-project-and-known-bugs)
- [Further work](#further-work)
- [Disclosure of AI use](#disclosure-of-ai-use)

## Links

| What | Link |
|---|---|
| Deployed client | https://businessesbjerg.fly.dev |
| Deployed API (Swagger) | https://businessesbjerg-api.fly.dev/swagger |
| Repository | https://github.com/Jes937/Domantas-store-repository- |
| Project board | https://github.com/users/Jes937/projects/2 |

You can log in on the deployed version with the [test users](#test-users), for example `owner@businessesbjerg.com` / `Password123`.

## Structure

| Folder | What it contains |
|---|---|
| `server/API` | .NET 10 Web API: controllers, Swagger (NSwag), JWT setup |
| `server/Service` | Business logic, including the holiday rules in `Service/Holiday` |
| `server/Infrastructure` | Database access with Linq2db, tables, DTOs and the seeder |
| `server/Tests` | Unit and integration tests (xUnit) |
| `client` | React 19 + TypeScript client (Bun, React Router) |
| `client/e2e` | E2E tests (Playwright) |
| `docs` | Design concept, Lighthouse reports and board screenshots |
| `.github/workflows` | CI pipeline (GitHub Actions) |

## Run locally

**API**
```bash
cd server
dotnet run --project API --launch-profile http
```
Swagger: http://localhost:5221/swagger

Locally we use SQLite (`holiday.db`) and the JWT key from `appsettings.Development.json`. If the database is empty, three test users are made when you start the API (see [Test users](#test-users)).

**Client** (in a new terminal)
```bash
cd client
bun install
bun dev
```
Client: http://localhost:3000

**Generate the API client**

If you change an endpoint, run this while the API is running and restart `bun dev` after:
```bash
cd client
bun run generate-client
```
Don't change `client/src/api/Api.ts` by hand.

## Running tests

**Unit + integration (xUnit)**
```bash
cd server
dotnet test
```

**E2E (Playwright)**: it starts the API and client by itself and uses its own database (`e2e.db`)
```bash
cd client
bun x playwright install chromium   # first time only
bun run test:e2e
```
On Windows you have to use `bun run test:e2e`. `bun x playwright test` crashes on Windows. Stop the API before you run the tests, otherwise the port is taken.

## Testing strategy (TDD / TL)

We used TDD for the holiday rules and test-last (TL) for the controllers and the UI.

**TDD for the business rules**

The holiday rules are the most important part of the case. If they are wrong, people get the wrong amount of holiday. So we wrote the unit tests first with fixed numbers (red), and then wrote the code until they passed (green). The rules are small static classes in `server/Service/Holiday` that only take numbers and dates, so we can test them without a database. Some examples:

- `HolidayCalculator`: how many hours a request costs, without weekends and public holidays (`server/Tests/Unit/HolidayCalculatorTests.cs`).
- `HolidayConversion`: converts the balance when the work schedule changes (#45).
- `HolidayDebt`: max one week of holiday debt, and 0 or more on 31 August (#128). We moved it out of `HolidayRequestService` so we could test it on its own, also exactly one week (`server/Tests/Unit/HolidayDebtTests.cs`).

**TL for controllers and the UI**

The integration tests call the real API through `ApiFactory` with a logged in user. They check status codes and who is allowed to do what, for example that an employee gets 403 if they try to approve a request. The E2E tests use the real app in a browser. We test login, and one test goes through the whole flow: an employee applies for a day off, the accountant approves it, and the employee sees it as Approved (`client/e2e/apply-approve.spec.ts`).

| Level | Tests | Where |
|---|---|---|
| Unit | 40 | `server/Tests/Unit` |
| Integration | 19 | `server/Tests/Integration` |
| E2E | 3 | `client/e2e` |

All tests run in CI on every pull request (see [Continuous integration](#continuous-integration)).

## Security and access policies

**Users and passwords**

- Passwords are hashed with Argon2 and a random salt. We never save the plain password.
- When you log in you get a JWT. All endpoints except login and health need it.
- Wrong email and wrong password give the same message, so you can't find out which accounts exist.
- Users are deactivated instead of deleted, so their history is kept. Only emails ending in `@businessesbjerg.com` can be used.
- The user id always comes from the token and not from the request. So an employee can only apply for, cancel and see their own holiday.

**Roles**

There are three roles. Every person has an Employee account. There is exactly one active Accountant and one active System owner account, each with its own login.

| Role | Can |
|---|---|
| Employee | See own balance, apply for holiday, cancel or ask to cancel, request a transfer, report illness during holiday, see the team calendar |
| Accountant | Everything an Employee can, plus see all users and approve/decline holiday requests, transfers and illness reports, cancel approved holiday, see all balances and edit work schedules |
| System owner | Everything an Employee can, plus see all users and create, update and deactivate users, and manage work schedules, holiday rules and public holidays |

**Endpoints**

| Endpoint | Who can call it |
|---|---|
| `POST /api/Auth/Login` | Everyone |
| `GET /api/Health` | Everyone |
| `GET /api/weeks` | Logged in users |
| `GET /api/balance` (+ `?date=` for a future date) | Logged in users (always their own) |
| `GET /api/balance/all` | Accountant, System owner |
| `POST /api/holiday-requests` | Logged in users (always for themselves) |
| `GET /api/holiday-requests/mine`, `/main-holiday`, `/calendar` | Logged in users |
| `POST /api/holiday-requests/{id}/cancel`, `/{id}/request-cancel` | Logged in users (own requests) |
| `GET /api/holiday-requests/pending`, `/approved` | Accountant |
| `POST /api/holiday-requests/{id}/approve`, `/{id}/reject` | Accountant |
| `POST /api/holiday-requests/{id}/cancel-approved`, `/{id}/reject-cancel` | Accountant |
| `POST /api/transfers`, `GET /api/transfers/mine` | Logged in users |
| `GET /api/transfers/pending`, `POST /api/transfers/{id}/approve`, `/{id}/reject` | Accountant |
| `POST /api/holiday-obstacles`, `GET /api/holiday-obstacles/mine` | Logged in users |
| `GET /api/holiday-obstacles/pending`, `/all`, `POST /{id}/approve`, `/{id}/reject` | Accountant |
| `GET /api/users/{userId}/schedule` (+ `/history`) | The user themself, Accountant, System owner |
| `PUT` / `DELETE /api/users/{userId}/schedule/{effectiveFrom}` | Accountant, System owner |
| `GET /api/users` | Accountant, System owner |
| `POST /api/users`, `PUT /api/users/{id}`, `DELETE /api/users/{id}`, `POST /api/users/{id}/activate` | System owner |
| `GET`, `POST`, `DELETE /api/rules` | System owner |
| `GET`, `POST`, `DELETE /api/holidays` | System owner |
| `GET /api/audit-log` | Accountant, System owner |

This is tested in `server/Tests/Integration/AuthorizationTests.cs` and in the other integration tests.

**Secrets**

There are no secrets for the deployed version in the repo. The JWT key in `appsettings.Development.json` is only for local use. On Fly.io the JWT key and the Postgres connection string are set as secrets.

### Test users

They are made when the API runs in Development with an empty database. They also work on the deployed version. Password for all: `Password123`.

Every test user gets a full time schedule (Mon-Thu 08:00-15:30, Fri 08:00-15:00 = 37 hours) and a start date of 1 September the year before the current holiday year. They earn holiday for every month they have worked, the same way as the monthly job.

| Email | Role |
|---|---|
| employee@businessesbjerg.com | Employee |
| accountant@businessesbjerg.com | Accountant |
| owner@businessesbjerg.com | System owner |

## Deployment

The API and the client both have a Dockerfile and run as two apps on Fly.io in Stockholm (`arn`). The deployed API uses a Postgres database through Linq2db. If there is no Postgres connection string, it uses SQLite instead, which is what we use locally, in the tests and in CI. The client gets the API address from `BUN_PUBLIC_API_URL`, and the API only allows calls from the client (`ClientOrigin`, CORS).

To deploy, run `fly deploy` in the `server` folder and in the `client` folder.

## Assumptions

- A request counts as main holiday if one request covers at least 3 weeks and lies fully between 1 May and 30 September.
- Main holiday needs 3 months' notice, other holiday 1 month. The 6th week has no notice.
- Starting or leaving mid-month: holiday is earned for the calendar days employed that month (days employed ÷ days in the month). A whole month always gives the full amount.
- If an employee's work schedule changes, they keep the same number of holiday days (clarifications, 16 November). Only the hours change. A holiday day = weekly hours / 5, so 37 h = 7.4 h per day and 22.5 h = 4.5 h per day.
- The balance is converted on the day the new schedule starts. Each part of the balance keeps its own expiry date, and holiday that is already booked after that day gets the new hours.
- A schedule that has started can't be changed or deleted. Make a new one from tomorrow instead.
- "Plan ahead" only shows the new balance from the day the schedule changes.
- Holiday debt is allowed up to one of the employee's own work weeks on the start date, and the balance must be 0 or more on 31 August.
- Up to one week of unused holiday from Weeks 1–5 can be transferred to the next holiday year. The employee asks, the accountant decides, and transferred hours are used before newly earned ones.

## Project management and workflow

### Board and sprints

We used a GitHub Projects board: https://github.com/users/Jes937/projects/2

Every requirement became an issue with acceptance criteria and a Sprint 1, 2 or 3 label. The issues moved from Backlog to Ready, In progress, In review and Done.

**Halfway (20 November)**

![Board halfway](docs/board/halfway.png)

**End (15 December)**

![Board end](docs/board/end.png)

The Insights chart from GitHub shows the whole project (only issues):

![Board progress](docs/board/insights.png)

- Start (10 November): 21 issues, none completed
- Halfway (20 November): 29 issues, 15 completed, 14 open
- End (15 December): 50 issues, all completed

The board says 58 at the end because it also has items that are not issues. The chart only counts issues.

### Branches, pull requests and reviews

Every issue gets its own branch (`feature/<number>-name`), and the commit messages start with the issue number. Code only goes to main through a pull request that closes the issue, passes CI and is approved by someone else in the group. Main is protected, so you can't skip this.

### Continuous integration

`.github/workflows/ci.yml` runs on every push and pull request to main:

- **backend**: runs all unit and integration tests (`dotnet test`).
- **frontend**: type checks the client and runs the Playwright tests with a real API and client.

The frontend job uses `ubuntu-24.04`, because Playwright couldn't install on Ubuntu 26.04.

## Sustainability

We tested the Overview page with Lighthouse (desktop, incognito, logged in as employee, `bun run start`). "Before" is main from 30 November (commit `e345b40`), and "after" is the same page after our fixes.

| | Performance | Accessibility | Best practices | SEO |
|---|---|---|---|---|
| Before (30 Nov) | 99 | 96 | 100 | 82 |
| After (14 Dec) | 98 | 100 | 100 | 100 |

**Before**

![Lighthouse before](docs/Lighthouse/before-overview.png)

**After**

![Lighthouse after](docs/Lighthouse/after-overview.png)

What we changed:
- Added a meta description and `lang="en"` in `index.html` (SEO)
- Added `robots.txt` (SEO)
- Added an `aria-label` on the holiday year progress bar (accessibility)
- Preconnect to Google Fonts, so the text loads faster

Performance was already high, so 99 vs 98 is just because it changes a bit every time. Our first test (`docs/Lighthouse/before-overview-dev-30nov.html`) was on the dev server (`bun run dev`) and only got 73 in Performance, because dev mode has hot reload and React in development mode. That's why we measured both before and after in production mode, so it's a fair comparison.

## State of the project and known bugs

We have made all the requirements from the case and the clarifications that we planned, and all backlog items are done. The app is deployed on Fly.io.

**Known bugs and limits**
- Holiday is only earned one month back. If the monthly job misses more than one month, those months are lost.
- No database migrations. A schema change means deleting the local database.
- Main holiday has to be one request between 1 May and 30 September, and it is only a warning.
- If you add a public holiday, holiday that is already booked is not recalculated.
- We don't check that a transferred week is agreed before 31 December.
- The activity log only shows the latest 200 entries.
- The team calendar loads the schedules one user at a time, so it can be slow with many users.

## Further work

- Database migrations, so we don't have to delete the database when it changes.
- Earn holiday for all missed months, not just one.
- Transfer of the 6th holiday week, and checking the deadlines for transfer agreements.
- Rule presets (Ferieloven, KL model), so the system owner can change all the rules at once.
- Recalculate booked holiday when a public holiday is added.
- Send an e-mail to the employee when a request is approved or rejected.
- More E2E tests (reject, transfers, illness during holiday).

## Disclosure of AI use

We used AI (Claude) in the project. We read, tested and understood all code from AI before we put it in, and it went through pull requests and reviews like all our other code.

**Files generated by AI**
- Large parts of the styling (`client/src/css/index.css`) and the popup component (`client/src/components/useDialog.tsx`) were generated by AI and adjusted by us.
- The page layouts for My requests, Apply for holiday and Team calendar, and the waiting badge in `client/src/components/Layout.tsx`, were mostly generated by AI.
- Other files were written by us with AI as a guide, step by step, for example the transfer feature (`TransferService`, `TransferController`), the holiday-debt rule and its tests (`HolidayDebt`, `HolidayDebtTests`) and the E2E test (`client/e2e/apply-approve.spec.ts`).

**Code**

AI helped us write some methods. Most of the time we wrote the code ourselves and used AI to guide us step by step, so we understood what we made.

**Feedback and errors**
- Explaining errors and failing tests, and finding out why.
- Looking through our code for bugs, unused code, imports and packages, and giving ideas for better structure.
- Fixing build warnings, for example a security warning (NU1903) from a package.
- Help with git, like merge conflicts and getting main into our branch.

**Brainstorming**

We read the case ourselves and made the backlog. After that we asked AI if we had missed or misunderstood anything.

**Testing**

AI helped us find out which rules to test with TDD and helped write some of the unit tests. Then we made them pass ourselves.

**Text**

AI helped us with how to set up this README, the layout and what to put in it. It also helped with some pull request descriptions.
