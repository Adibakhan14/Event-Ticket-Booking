# 🎟️ TicketHub: Event Ticket Booking System

A full-stack event ticket booking application built as a TDD kata for the Incubyte Software Craftsperson Apprenticeship assessment.

Users can register, browse and search upcoming events, book tickets and cancel bookings. Admins can add, edit and delete events and add seats.

**Author:** Adiba Khan

## Contents
- [Features](#features)
- [Tech stack](#tech-stack)
- [Screenshots](#screenshots)
- [Setup and run locally](#setup-and-run-locally)
- [API reference](#api-reference)
- [Business rules](#business-rules)
- [Architecture and design decisions](#architecture-and-design-decisions)
- [Testing and test report](#testing-and-test-report)
- [My AI Usage](#my-ai-usage)
- [Project structure](#project-structure)

## Features

**Everyone (after login)**
- Register and log in (JWT authentication)
- Browse upcoming events, soonest first
- Search and filter by name, venue, category, date range and price range
- Book a chosen number of tickets, with a live total in the booking dialog
- "Book" is disabled when an event is sold out or has already started
- "My Bookings" page with a Cancel button on bookings that can still be cancelled

**Admins**
- Add, update and delete events (event codes must be unique)
- Add seats to an event
- Deleting an event that has bookings is blocked, so bookings are never orphaned

## Tech stack

| Layer | Technology |
|---|---|
| Backend | Node.js, TypeScript, Express |
| Database | SQLite (file-based, via `better-sqlite3`) |
| Auth | JWT (`jsonwebtoken`), passwords hashed with `bcryptjs` |
| Backend tests | Jest, Supertest |
| Frontend | React, Vite, TypeScript, Tailwind CSS, HTML5/CSS3 |
| Frontend tests | Vitest, React Testing Library |

## Screenshots


**Events dashboard with search and filters (user)**

<img width="1229" height="509" alt="Screenshot 2026-12-13 191426" src="https://github.com/user-attachments/assets/6f11bedf-2d22-4a71-a987-eb28f1a832ef" />


**My Bookings with Cancel**

<img width="1332" height="441" alt="Screenshot 2026-12-13 191440" src="https://github.com/user-attachments/assets/4089293f-a56b-4f91-9494-8eced6e79238" />


**Events dashboard (admin, with the extra Admin tab)**

<img width="1268" height="532" alt="Screenshot 2026-12-13 191349" src="https://github.com/user-attachments/assets/29a4cb18-d638-49c6-9441-1f65ea588aab" />

**Admin panel: add, edit, delete events and add seats**

<img width="1356" height="576" alt="Screenshot 2026-12-13 191335" src="https://github.com/user-attachments/assets/f1a9c8de-4da0-415a-bf31-3a96af17f208" />


## Setup and run locally

### Prerequisites
- Node.js 18 or newer and npm
- Git

### 1. Clone
```bash
git clone <your-repo-url> event-ticket-booking
cd event-ticket-booking
```

### 2. Backend (http://localhost:4000)
```bash
cd backend
npm install
```

Start the server. The `ADMIN_*` variables create an admin account on startup (it is safe to run repeatedly).

macOS / Linux / Git Bash:
```bash
ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD=admin12345 npm run dev
```

Windows PowerShell:
```powershell
$env:ADMIN_EMAIL="admin@example.com"; $env:ADMIN_PASSWORD="admin12345"; npm run dev
```

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `4000` | API port |
| `DB_PATH` | `tickets.db` | SQLite database file |
| `JWT_SECRET` | `dev-only-secret-change-me` | Secret used to sign tokens. **Set a strong value in production.** |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | none | Seeds an admin account if both are set |

### 3. Frontend (http://localhost:5173)
Open a second terminal:
```bash
cd frontend
npm install
npm run dev
```
Vite proxies `/api` requests to `http://localhost:4000`, so no extra configuration is needed.

### 4. Try it
- **Admin:** log in with the `ADMIN_EMAIL` / `ADMIN_PASSWORD` you set, then use the **Admin** tab to create events.
- **User:** use **Sign up** to create a normal account (self-registration always creates a regular user, never an admin).

## API reference

All endpoints except register and login require `Authorization: Bearer <token>`.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Create a user account |
| POST | `/api/auth/login` | Public | Returns `{ token, user }` |
| GET | `/api/events` | Logged in | Upcoming events, soonest first |
| GET | `/api/events/search` | Logged in | Filter by `name`, `venue`, `category`, `from`, `to`, `minPrice`, `maxPrice` |
| POST | `/api/events` | Admin | Create an event |
| PUT | `/api/events/:id` | Admin | Update an event (partial updates allowed) |
| DELETE | `/api/events/:id` | Admin | Delete an event (409 if it has bookings) |
| POST | `/api/events/:id/book` | Logged in | Body `{ "tickets": 2 }` |
| POST | `/api/events/:id/add-seats` | Admin | Body `{ "seats": 50 }` |
| GET | `/api/bookings/me` | Logged in | The caller's bookings, newest first |
| POST | `/api/bookings/:id/cancel` | Booking owner | Cancel a booking |

**Event fields:** `id`, `code`, `name`, `venue`, `category`, `dateTime` (ISO 8601), `price`, `seatsAvailable`.

**Error format:** `{ "error": "<clear message>" }` with status 400 (validation), 401 (not authenticated), 403 (not allowed), 404 (not found) or 409 (conflict).

## Business rules

| Rule | Behaviour |
|---|---|
| Unique event code | Creating or updating an event with an existing code returns **409** |
| Ticket count | Must be a whole number from 1 up to the seats available, otherwise **400**; seats do not change |
| No past events | Booking an event that has started returns **409** |
| Booking record | Stores user, event, tickets, total price (price at booking time × tickets), booking time and status |
| Cancellation | Only the owner, only before the event starts; marks the booking `cancelled` and returns the tickets to the event |
| No double cancel | Cancelling a cancelled booking returns **409**, and seats are returned only once |

## Architecture and design decisions

- **Layered backend:** routes handle HTTP only, services hold business logic, and a small error-mapping module turns domain errors into HTTP responses. Services receive the database through their constructor (dependency injection), which keeps them easy to test.
- **Atomic booking and cancellation:** the seat check, seat update and booking insert run in a single SQLite transaction, so seats can never be oversold or left inconsistent.
- **Price snapshot:** the total is stored on the booking, so later price changes never alter past bookings.
- **Injectable clock:** time-dependent rules (event started, can cancel) use an injectable clock so they are easy to test.
- **Safe search:** all filter values are bound parameters, and `%` and `_` are escaped so they match literally.
- **Security:** passwords are hashed with bcrypt, login errors don't reveal whether an email exists, and admin routes are guarded by middleware. Self-registration cannot create admins.
- **Frontend rules mirror the backend:** the sold-out/started check lives in one function (`eventStatus`), and the booking dialog validates the ticket count with the same rule as the API.

## Testing and test report

```bash
cd backend && npm test                # run backend tests
cd backend && npm run test:coverage   # with coverage
cd frontend && npm test               # run frontend tests
```

The backend tests use SQLite's in-memory mode for speed and isolation. The running application always uses a file database.

### Backend test report
<!-- Run `cd backend && npx jest --coverage` and paste the output here. -->
```
PASTE BACKEND TEST OUTPUT AND COVERAGE TABLE HERE
```

### Frontend test report
<!-- Run `cd frontend && npm test` and paste the output here. -->
```
PASTE FRONTEND TEST OUTPUT HERE
```

### TDD workflow
The commit history follows Red → Green → Refactor: a `test:` commit with failing tests, a `feat:` commit that makes them pass, then a `refactor:` commit. Use `git log --oneline` to see it.

## My AI Usage

> ✏️ **Adiba: rewrite the reflection in your own words and make sure every statement here is true for you.** You will be asked about this in the interview.

### Tools used
- **Claude (Anthropic)** via the Claude chat app. The complete, unedited conversation is in the [`prompts/`](prompts/) folder.

### How I used it
- **Planning:** to choose the stack and break the work into a build order that fit the deadline.
- **Tests first:** to draft failing test cases for each feature (auth, middleware, events, search, bookings, and the React components), covering business-rule edge cases.
- **Implementation:** to generate boilerplate and first-draft implementations of the services, routes, and React components that make those tests pass.
- **Configuration:** to generate TypeScript, Jest, Vite and Tailwind config.
- **Documentation:** to help draft this README.

Every commit where AI helped has a `Co-authored-by: Claude <noreply@anthropic.com>` trailer.

### What I did myself
<!-- Be specific and honest. Examples: ran every test and checked red/green, reviewed each business rule against the spec, fixed bugs, did the refactors, tested the UI manually, took the screenshots. -->
- *(fill in)*

### Reflection
<!-- Write 4-6 sentences in your own voice. Ideas to cover:
 - What AI made faster (boilerplate, edge-case lists, test drafting)?
 - What did you have to verify or fix because AI got it wrong or was unclear?
 - What did you learn about TDD, transactions, or authentication through this?
 - How would you use AI differently next time? -->
*(fill in)*

## Project structure

```
event-ticket-booking/
├── backend/
│   ├── src/
│   │   ├── app.ts, server.ts, db.ts, config.ts
│   │   ├── errors.ts, seedAdmin.ts
│   │   ├── middleware/auth.ts
│   │   ├── routes/            # auth, events, bookings, http helpers
│   │   └── services/          # auth, event, booking, validation, search filters
│   └── tests/                 # Jest + Supertest
├── frontend/
│   └── src/
│       ├── api.ts, auth.tsx, types.ts
│       ├── components/        # EventCard, BookDialog, shared UI
│       ├── lib/               # eventStatus, formatting
│       └── pages/             # Auth, Events, MyBookings, Admin
├── docs/screenshots/
├── prompts/                   # unedited AI chat history
└── README.md
```

## Possible improvements
- Pagination for large event lists
- Rate limiting and refresh tokens
- Payment integration
- Email confirmation of bookings
- Deployment to a hosting platform (not done)
