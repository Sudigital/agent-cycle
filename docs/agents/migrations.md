# Migrations

- **Drizzle migrations are never randomly named.** `drizzle-kit generate` writes
  a random suffix; rename the SQL file to the next zero-padded sequence plus a
  snake_case description of the change (`0042_add_notes_field.sql`) and update
  that file's `tag` in `meta/_journal.json` to match. Never leave the generated
  random name and never invent one for a hand-written migration.
