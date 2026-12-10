# Business Esbjerg – Absence Resource Planning

## Structure

| Folder | What |
|---|---|
| `server/API` | .NET Web API (controllers, Swagger) |
| `server/Service` | Business logic |
| `server/Infrastructure` | Database access (Linq2db) |
| `server/Tests` | Unit and integration tests (xUnit) |
| `client` | React + TypeScript client (Bun, React Router) |
| `client/e2e` | E2E tests (Playwright) |

## Run locally

**API**
```bash
cd server
dotnet run --project API --launch-profile http
```
Swagger: http://localhost:5221/swagger

**Client** (in a new terminal)
```bash
cd client
bun install
bun dev
```
Client: http://localhost:3000

## Generate the API client

When an endpoint changes, regenerate the TypeScript client (the API must be running):
```bash
cd client
bun run generate-client
```
Don't edit `client/src/api/Api.ts` by hand.

## Running tests

**Unit + integration (xUnit)**
```bash
cd server
dotnet test
```

**E2E (Playwright)** – starts the API and client automatically
```bash
cd client
bun x playwright install chromium   # first time only
bun run test:e2e
```
## Testing strategy

- **TDD** for business logic: the rules from the case are written as unit tests first (red), then the code is written until they pass (green). Example: `HolidayCalculator` (`server/Tests/Unit/HolidayCalculatorTests.cs`).
- **Test-last** for controllers and UI: integration tests (authorization) and E2E tests (login) are written after the feature.

## Authorization

There are three roles. Every person has an Employee account. There is exactly one active Accountant and one active System owner account, each with its own login.

| Role | Can |
|---|---|
| Employee | Log in and see their own data |
| Accountant | Everything an Employee can, plus see all users and approve/decline holiday requests |
| System owner | Everything an Employee can, plus see all users and create, update and deactivate users |

| Endpoint | Who can call it |
|---|---|
| `POST /api/Auth/Login` | Everyone |
| `GET /api/Health` | Everyone |
| `GET /api/weeks` | Logged in users |
| `POST /api/holiday-requests` | Logged in users (always for themselves) |
| `GET /api/balance` (+ `?date=` for a future date) | Logged in users (always their own) |
| `GET /api/holiday-requests/main-holiday` | Logged in users (always their own) |
| `GET /api/holiday-requests/pending` | Accountant |
| `POST /api/holiday-requests/{id}/approve` / `reject` | Accountant |
| `GET /api/users/{userId}/schedule` (+ `/history`) | The user themself, Accountant, System owner |
| `PUT` / `DELETE /api/users/{userId}/schedule/{effectiveFrom}` | Accountant, System owner |
| `GET /api/users` | Accountant, System owner |
| `POST /api/users` | System owner |
| `PUT /api/users/{id}` | System owner |
| `DELETE /api/users/{id}` | System owner |
| `GET /api/audit-log` | Accountant, System owner |

The rules are tested in `server/Tests/Integration/AuthorizationTests.cs`.

### Test users (development only)
Created when the API runs in Development with an empty database. Password for all: `Password123`

Each test user also gets a full time work schedule (Mon-Thu 08:00-15:30, Fri 08:00-15:00 = 37 hours) and started 1 September the year before the current holiday year. Holiday is earned for every month they have worked, the same way the monthly job does.

| Email | Role |
|---|---|
| employee@businessesbjerg.com | Employee |
| accountant@businessesbjerg.com | Accountant |
| owner@businessesbjerg.com | System owner |

## Assumptions

- A request counts as main holiday if one request covers at least 3 weeks and lies fully between 1 May and 30 September.
- Main holiday needs 3 months notice, other holiday 1 month. The 6th week has no notice.
- Starting or leaving mid-month: holiday is earned for the calendar days employed that month (days employed ÷ days in the month). A whole month always gives the full amount.

- If an employee's work schedule changes, they keep the same number of holiday days (clarification 26). Only the hours change. A holiday day = weekly hours / 5, so 37 h = 7.4 h per day and 22.5 h = 4.5 h per day.
- The balance is converted on the day the new schedule starts. Each part of the balance keeps its own expiry date, and holiday that is already booked after that day gets the new hours.
- A schedule that has started can't be changed or deleted. Make a new one from tomorrow instead.
- "Plan ahead" only shows the new balance from the day the schedule changes.

## UI guide (frontend)

All pages follow the design in `docs/Holiday Planner modern app concept.pdf`.
Use the shared classes in `client/src/css/index.css` instead of writing your own colours or buttons.

### Colours
Use the CSS variables, never hard-coded colours:
`var(--accent)`, `var(--accent-dark)`, `var(--text)`, `var(--text-muted)`, `var(--bg)`, `var(--surface)`, `var(--border)`, `var(--danger)`, `var(--success)`.

### Shared classes
| Class | Use it for |
|---|---|
| `page-header` | The page title (`h1`) with a short line of text under it |
| `card` | A white box around a section |
| `table` | Tables (put it inside a `card` with `padding: 0`) |
| `btn` / `btn btn-primary` | Quiet button / main blue button |
| `field` | A form field: `label` on top, `input` or `select` below |
| `alert` | A red error message |
| `badge badge-pending` / `badge-approved` / `badge-rejected` / `badge-neutral` | Status labels |

### Add a new page
1. Create `client/src/pages/MyPage.tsx` and start it with a `page-header`.
2. Add a route in `client/src/App.tsx`, inside `RequireLogin` if a login is needed.
3. Add a `NavLink` with `className="sidebar-link"` in `client/src/components/Layout.tsx`, under the right role section.

### Sustainability
We made a test using lighthouse when we were around halfway done with the project. You can see the result of the Lighthouse test at `docs/before-overview.png`, and you can also see the final result of 

### State of the project
The current state of the project is that all the requirements that the customer have made is fulfilled, and that all backlog items are done. There aren't any known bugs in the program, there may be unknowns.

### Further work
Right now there aren't any big features we can think about adding. If we had more time we would have looked into optimizing the code and seen if we could work on the big O notation.
We want to look into more sustainable code.

### Github
You can see the progress of our project at `` 

### Disclosure for use of AI

AI has been used to make this program work. It has been used to generate some methods in all files, but all the code has been checked by us before we put it in the project. 
When there was code we didn't understand we used AI to make it more simple, and have it explain the code.
That way it helped us get a better understanding of the code in our program.

The way we have used AI in our brainstorming is that, we first went through the project requirements and made the backlog ourselves. Then we fed it to the AI and see if there were any points we had missed or misunderstood a point. 