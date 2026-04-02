# StudentERP Backend (PERN - TypeScript)

Quick PERN (Postgres, Express, React, Node) backend in TypeScript with a simple students CRUD example.

Setup

1. Copy `.env.example` to `.env` and update values.

2. Install dependencies:

```bash
cd StudentERP-Backend
npm install
```

3. Create the database and run the SQL initializer (example using psql):

```bash
# create database (if not exists)
createdb studenterp
# run init SQL
psql -d studenterp -f db/init.sql
```

4. Run in development:

```bash
npm run dev
```

API Endpoints

- `GET /students` — list all students
- `GET /students/:id` — get student by id
- `POST /students` — create student (body: `{ name, email, age? }`)
- `PUT /students/:id` — update student
- `DELETE /students/:id` — delete student

Notes

- Expects Postgres connection config in `.env` (see `.env.example`).
- Build for production with `npm run build` and run `npm start`.
