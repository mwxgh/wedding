#!/bin/sh
# Command of the migrate image. A database made by `prisma db push` has tables but
# no migration history (P3005): when it matches the schema exactly, record the
# first migration as applied, then go on. Any difference stops the deploy.
# shortcut: only needed until prod has run it once, then use `migrate deploy` alone
prisma=node_modules/.bin/prisma
$prisma migrate deploy && exit 0
$prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --exit-code \
  && $prisma migrate resolve --applied 20261224000000_init \
  && $prisma migrate deploy
