#!/usr/bin/env bash
set -euo pipefail

SQL_FILE="/tmp/skillbridge_schema.sql"
DB_FILE="/tmp/skillbridge.db"

rm -f "$DB_FILE" "$SQL_FILE"
npx prisma generate >/dev/null
npx prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script > "$SQL_FILE"
python3 -c "import sqlite3, pathlib; db=sqlite3.connect('$DB_FILE'); db.executescript(pathlib.Path('$SQL_FILE').read_text()); db.commit(); db.close()"
echo "SQLite database initialized at $DB_FILE"
