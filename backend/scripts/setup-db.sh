#!/usr/bin/env bash
set -euo pipefail

npx prisma generate >/dev/null
npx prisma db push
npx prisma db seed
echo "PostgreSQL schema pushed and demo data seeded."
