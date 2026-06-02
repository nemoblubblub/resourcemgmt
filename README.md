# Resource Capacity Planner MVP

A local MVP web app for personnel allocation and capacity planning for a small architecture / real estate / construction management company.

The app focuses on fast weekly planning by management: who is planned where, who is overloaded, role bottlenecks, incoming project checks, and Power BI-friendly CSV export.

## Stack

- Next.js + TypeScript
- Prisma ORM
- SQLite local database
- Server actions for allocation CRUD
- No authentication for the MVP
- No paid external services

## Local setup

```bash
npm install
npm run db:setup
npm run dev
```

Open http://localhost:3000.

`npm run db:setup` creates the SQLite database and loads seed data. The default database URL is `file:./dev.db`; copy `.env.example` to `.env` only if you want to override it.

## Useful scripts

```bash
npm run dev          # run the app locally
npm run build        # production build check
npm run lint         # lint the codebase
npm run db:generate  # regenerate Prisma client
npm run db:migrate   # create/apply migrations
npm run db:seed      # reload seed data
npm run db:setup     # migrate + seed
```

## Implemented MVP screens

- **Dashboard / Company Overview**: weekly capacity for all people, workload, planned allocation, reductions, free capacity, overload indicators, and project chips.
- **Allocation Planning**: fast add/edit/delete allocation rows for a selected week.
- **Project View**: project list and project drill-down with planned people by week, roles used, and weekly totals.
- **Role Capacity View**: role/week capacity, planned role allocation, remaining capacity, and bottleneck indicators.
- **Incoming Project Check**: simulate required PL, Architect, Zeichner, and PAM demand over a date range without creating allocations.
- **Export Screen**: downloads one-row-per-allocation CSV for Power BI.

## Seed data

The seed includes:

- 20 people
- 4 roles: PL, Architect, Zeichner, PAM
- 14 projects with confirmed, potential, on-hold, and completed statuses
- 200+ allocation rows across multiple weeks
- deliberate overload examples
- 60%, 80%, and 100% workloads
- people with multiple roles
- sample capacity reductions

## Planning model

Core allocation unit:

```text
Person + Project + Role + Week + Allocation %
```

Weekly person availability is calculated as:

```text
WorkloadPercent - Sum(AllocationPercent) - CapacityReductions
```

A person is overloaded when planned allocation is greater than workload minus reductions.

For the MVP, role capacity is approximated by counting active people assigned to that role and subtracting allocations planned against the same role.

## Known limitations

- No authentication or audit trail.
- Role capacity does not solve exact person-level assignment feasibility across multiple roles.
- Capacity reductions are seeded and included in calculations, but there is no UI yet to edit them.
- Incoming project checks do not auto-assign people.
- The UI is intentionally simple and not optimized for mobile-heavy workflows.

## Suggested next improvements

- Add quick copy/duplicate allocations across weeks.
- Add capacity adjustment CRUD for holidays and absences.
- Add project creation/editing for potential work.
- Add CSV import from existing planning spreadsheets.
- Add saved scenario comparisons for incoming projects.
- Add basic management login if the MVP moves beyond local usage.
