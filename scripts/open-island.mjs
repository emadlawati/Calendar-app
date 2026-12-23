/**
 * Gives one family an island.
 *
 *   node scripts/open-island.mjs [coupleId] [--commit]
 *   node scripts/open-island.mjs [coupleId] --reveal --commit
 *
 * Without --commit it only says what it would do. It creates the five island
 * tables if they are missing (prisma/island.sql — new tables only, no existing
 * one is altered), protects them exactly as enable-rls.mjs protects the rest,
 * and adds the rows that make the island exist for that family. With no id it
 * uses the oldest family. Safe to run again.
 *
 * Until --reveal, only the husband can open it.
 */
import { PrismaClient } from "@prisma/client";
import { randomUUID } from "crypto";
import { existsSync, readFileSync } from "fs";

const envFile = new URL("../.env", import.meta.url);
for (const line of existsSync(envFile) ? readFileSync(envFile, "utf8").split("\n") : []) {
  const m = line.match(/^([A-Z_][A-Z0-9_]*)\s*=\s*"?([^"\r\n]*)"?\s*$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
}

const args = process.argv.slice(2);
const COMMIT = args.includes("--commit"), REVEAL = args.includes("--reveal");
const id = args.find((a) => !a.startsWith("--"));
const TABLES = ["IslandState", "IslandPlayer", "IslandOwned", "IslandReward", "IslandMail"];
const p = new PrismaClient();
const stop = async (why) => { console.error(why); await p.$disconnect(); process.exit(1); };
const say = (what) => console.log(`  ${COMMIT ? "" : "would "}${what}`);

const couple = id
  ? await p.couple.findUnique({ where: { id } })
  : await p.couple.findFirst({ orderBy: { createdAt: "asc" } });
if (!couple) await stop("No such family.");
console.log(`\nFamily: ${couple.displayName}\n`);

const have = (await p.$queryRaw`select table_name from information_schema.tables where table_schema = 'public'`)
  .map((r) => r.table_name).filter((t) => TABLES.includes(t));

if (have.length === 0) {
  say("create the island tables");
  if (COMMIT) {
    const sql = readFileSync(new URL("../prisma/island.sql", import.meta.url), "utf8");
    const steps = sql.split("\n").filter((l) => !l.startsWith("--")).join("\n").split(/;\s*\n/).filter((s) => s.trim());
    // Protection goes on in the same transaction, so there is no moment when
    // the tables exist and are open.
    for (const t of TABLES) steps.push(
      `alter table "${t}" enable row level security`, `alter table "${t}" force row level security`,
      `create policy tenant_isolation on "${t}"
        using ("coupleId" = current_setting('app.couple_id', true))
        with check ("coupleId" = current_setting('app.couple_id', true))`);
    await p.$transaction(steps.map((s) => p.$executeRawUnsafe(s)));
  }
} else if (have.length !== TABLES.length) await stop(`Only some island tables exist: ${have.join(", ")}. Look before going on.`);

if (COMMIT || have.length) {
  // The app works as this role; without its privileges every query would fail.
  for (const t of TABLES) {
    const [r] = await p.$queryRawUnsafe(`select
      has_table_privilege('prisma_application', '"${t}"', 'select') and has_table_privilege('prisma_application', '"${t}"', 'insert')
      and has_table_privilege('prisma_application', '"${t}"', 'update') and has_table_privilege('prisma_application', '"${t}"', 'delete') as ok,
      (select relrowsecurity and relforcerowsecurity from pg_class where relname = '${t}') as safe`);
    if (!r.ok) await stop(`prisma_application may not use ${t}. The island would not work.`);
    if (!r.safe) await stop(`${t} is not protected. Run scripts/enable-rls.mjs --commit.`);
  }
  console.log("  tables are there, protected, and usable by the app");
}

const state = have.length ? await p.islandState.findUnique({ where: { coupleId: couple.id } }) : null;
if (!state) {
  say("open the island, for the husband only");
  if (COMMIT) await p.$transaction([
    p.islandState.create({ data: { coupleId: couple.id, channel: randomUUID() } }),
    p.islandPlayer.createMany({ skipDuplicates: true, data: [
      { coupleId: couple.id, role: "Husband", color: "sky" }, { coupleId: couple.id, role: "Wife", color: "pink" },
    ] }),
  ]);
} else console.log(`  island already open; ${state.revealedAt ? "revealed" : "still a secret"}`);

if (REVEAL && !state?.revealedAt) {
  say("reveal it to the wife");
  if (COMMIT) await p.islandState.update({ where: { coupleId: couple.id }, data: { revealedAt: new Date() } });
}

console.log(COMMIT ? "\nDone." : "\nDry run — nothing changed. Re-run with --commit.");
await p.$disconnect();
