/**
 * Checks the island end to end against a LOCAL server and database.
 *
 *   node scripts/verify-island.mjs [baseUrl]
 *
 * It creates and deletes its own two families, and refuses to run against any
 * database that is not on this computer.
 */
import { PrismaClient } from "@prisma/client";
import { SignJWT } from "jose";
import { randomUUID } from "crypto";
import { existsSync, readFileSync } from "fs";

const envFile = new URL("../.env", import.meta.url);
for (const line of existsSync(envFile) ? readFileSync(envFile, "utf8").split("\n") : []) {
  const m = line.match(/^([A-Z_][A-Z0-9_]*)\s*=\s*"?([^"\r\n]*)"?\s*$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
}
if (!/@(localhost|127\.0\.0\.1)[:/]/.test(process.env.DATABASE_URL ?? "")) {
  console.error("Refusing: DATABASE_URL is not a local database."); process.exit(1);
}

const BASE = process.argv[2] || "http://localhost:3000";
const p = new PrismaClient();
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok) pass++; else fail++; console.log(`${ok ? "  ok  " : "  FAIL"}  ${n}${!ok && d !== "" ? "  — " + JSON.stringify(d) : ""}`); };
const section = (t) => console.log(`\n${t}`);

const cookie = async (role, coupleId) => "session=" + (await new SignJWT({ userId: role, email: "t@x", coupleId })
  .setProtectedHeader({ alg: "HS256" }).setExpirationTime("1d").sign(new TextEncoder().encode(process.env.SESSION_SECRET)));
const http = async (who, method, path, body) => {
  const r = await fetch(BASE + path, { method, redirect: "manual", headers: { "Content-Type": "application/json", ...(who ? { Cookie: who } : {}) }, body: body && JSON.stringify(body) });
  const text = await r.text(); let json = null; try { json = JSON.parse(text); } catch {}
  return { status: r.status, body: json, text };
};
const isle = (who, action = "state", data) => http(who, "POST", "/api/island", { action, data });

const couples = [];
const family = async (withIsland) => {
  const c = await p.couple.create({ data: { displayName: "Test", startDate: new Date() } }); couples.push(c.id);
  await p.coupleUser.createMany({ data: ["Husband", "Wife"].map((role) => ({ coupleId: c.id, role, name: role, email: `${randomUUID()}@x` })) });
  if (withIsland) {
    await p.islandState.create({ data: { coupleId: c.id, channel: randomUUID() } });
    await p.islandPlayer.createMany({ data: [{ coupleId: c.id, role: "Husband" }, { coupleId: c.id, role: "Wife" }] });
  }
  return { id: c.id, him: await cookie("Husband", c.id), her: await cookie("Wife", c.id) };
};

try {
  const A = await family(true), B = await family(false), C = await family(true);
  const add = async (who, title, personTag, more = {}) => (await http(who, "POST", "/api/tasks", { title, personTag, ...more })).body.task;
  const tick = (who, t, completed = true) => http(who, "PATCH", `/api/tasks/${t.id}`, { completed });

  section("Kept a secret");
  check("he can open the page", (await http(A.him, "GET", "/island")).status === 200);
  const hers = await http(A.her, "GET", "/island");
  check("she gets a 404", hers.status === 404, hers.status);
  check("and nothing in it mentions an island", !/our island/i.test(hers.text));
  check("her API call is a 404 too", (await isle(A.her)).status === 404);
  check("signed out goes to sign-in", (await http(null, "GET", "/island")).status === 307);
  check("a family without an island has none", (await http(B.him, "GET", "/island")).status === 404 && (await isle(B.him)).status === 404);
  const menu = async (who) => (await http(who, "GET", "/api/auth/me")).body;
  check("the calendar's menu offers it to him, not to her", (await menu(A.him)).island === true && (await menu(A.her)).island === false);
  const without = await menu(B.him);
  check("nor to a family without one, who sign in as before", without.island === false && without.user === "Husband", without);
  const home = await http(A.her, "GET", "/api/tasks");
  check("the ledger never mentions it", !/island/i.test(JSON.stringify(home.body)));

  section("One list, paid once");
  let s = (await isle(A.him)).body;
  check("starts with 30 pearls and no stars", s.players.a.pearls === 30 && s.stars === 0, s);
  const [his, wifes, both, kid, plain] = [await add(A.him, "his", "husband"), await add(A.him, "hers", "wife"), await add(A.him, "both", "family"), await add(A.him, "kid", randomUUID()), await add(A.him, "untagged", null)];
  s = (await isle(A.him)).body;
  check("ledger tasks land in the right lists", ["a", "b", "shared", "shared", "shared"].join() === [his, wifes, both, kid, plain].map((t) => s.tasks.find((q) => q.id === t.id)?.list).join());
  await tick(A.him, his);
  s = (await isle(A.him)).body;
  check("his task pays him 20 pearls", s.players.a.pearls === 50 && s.stars === 0, s.players.a.pearls);
  await tick(A.him, his, false); await isle(A.him); await tick(A.him, his);
  s = (await isle(A.him)).body;
  check("untick and tick again pays nothing more, takes nothing", s.players.a.pearls === 50, s.players.a.pearls);
  await tick(A.her, wifes); await tick(A.her, both); await tick(A.her, kid); await tick(A.her, plain);
  const eight = await Promise.all(Array.from({ length: 8 }, () => isle(A.him)));
  check("eight requests at once all answer", eight.every((r) => r.status === 200), eight.map((r) => r.status));
  s = (await isle(A.him)).body;
  check("three shared tasks make 6 stars, counted once", s.stars === 6, s.stars);
  check("her task pays her", s.players.b.pearls === 50, s.players.b.pearls);
  check("the parcel lists all five", s.parcel.length === 5, s.parcel);
  s = (await isle(A.him, "unpack")).body;
  check("and empties once seen", s.parcel.length === 0);
  const rep = await add(A.him, "daily", "husband", { frequency: "daily", dueDate: "2026-12-01" });
  await tick(A.him, rep);
  s = (await isle(A.him)).body;
  check("a repeating task pays and comes back", s.players.a.pearls === 70 && s.tasks.filter((t) => t.title === "daily" && !t.done_at && t.repeat === "daily").length === 1, s.players.a.pearls);
  const old = await add(A.him, "old", "husband");
  await p.task.update({ where: { id: old.id }, data: { completed: true, completedAt: new Date("2026-01-01") } });
  check("tasks finished before the island opened do not pay", (await isle(A.him)).body.players.a.pearls === 70);
  await http(A.him, "DELETE", `/api/tasks/${his.id}`);
  check("deleting a finished task still works and takes nothing back", (await isle(A.him)).body.players.a.pearls === 70 && !(await p.task.findUnique({ where: { id: his.id } })));

  section("Shop, shells and mail");
  check("a character is needed to be valid", (await isle(A.him, "profile", { name: "Imad", species: "dragon", color: "sky" })).status === 400);
  s = (await isle(A.him, "profile", { name: "Imad", species: "cat", color: "sky" })).body;
  check("profile saves", s.players.a.name === "Imad" && s.players.a.species === "cat");
  const buys = await Promise.all([isle(A.him, "buy", { item: "scarf" }), isle(A.him, "buy", { item: "scarf" }), isle(A.him, "buy", { item: "scarf" })]);
  s = (await isle(A.him)).body;
  check("three quick taps buy one scarf", buys.filter((r) => r.status === 200).length === 1 && s.players.a.pearls === 50, s.players.a);
  check("and it is worn", s.players.a.equipped.body === "scarf");
  const shop = s.items.map((i) => i.special);
  check("the one-of-a-kind outfits come first", shop[0] === true && shop.lastIndexOf(true) < shop.indexOf(false) && s.items[0].id === "namihat", s.items.slice(0, 3));
  check("too expensive is refused, and not given", (await isle(A.him, "buy", { item: "crown" })).status === 400 && !(await isle(A.him)).body.players.a.owned.includes("crown"));
  check("taking it off works", !(await isle(A.him, "wear", { item: "scarf" })).body.players.a.equipped.body);
  check("wearing what you do not own is refused", (await isle(A.him, "wear", { item: "bee" })).status === 400);
  await isle(A.him, "shell", { n: 1 }); s = (await isle(A.him, "shell", { n: 1 })).body;
  check("a shell pays once a day", s.players.a.pearls === 52 && s.shells.length === 1, s.players.a.pearls);
  check("a nonsense action is refused", (await isle(A.him, "stars", { n: 99 })).status === 400);
  await isle(A.him, "mail", { kind: "note", body: "Welcome" });

  section("The family");
  const coat = { color: "night", pattern: "tuxedo", eyes: "amber", ears: "folded" };
  check("no gift without a cat", (await isle(A.him)).body.gift === false && (await isle(A.him, "gift")).status === 400);
  check("cannot dress someone who is not there", (await isle(A.him, "family", { who: "kid", ...coat })).status === 400);
  await p.islandState.update({ where: { coupleId: A.id }, data: { family: { kid: { name: "Kid", born: "2025-05-02" }, cat: { name: "Cat" } } } });
  await Promise.all([isle(A.him, "family", { who: "cat", ...coat }), isle(A.him, "family", { who: "kid", ...coat, hat: "scarf", body: "scarf", back: "bee" })]);
  s = (await isle(A.him)).body;
  check("both changes made at once are kept", s.family.cat.color === "night" && s.family.kid.look?.ears === "folded", s.family);
  check("names and birthdays survive a change of coat", s.family.kid.name === "Kid" && s.family.kid.born === "2025-05-02");
  check("she borrows what they own, in its own place, and nothing else", JSON.stringify(s.family.kid.equipped) === '{"body":"scarf"}', s.family.kid.equipped);
  check("a made-up pattern is refused", (await isle(A.him, "family", { who: "cat", ...coat, pattern: "zebra" })).status === 400);
  check("a player keeps their markings", (await isle(A.him, "profile", { name: "Imad", species: "cat", ...coat })).body.players.a.look.pattern === "tuxedo");
  const before = s.players.a.pearls;
  await Promise.all([isle(A.him, "gift"), isle(A.him, "gift"), isle(A.him, "gift")]);
  s = (await isle(A.him)).body;
  check("the cat's gift comes once a day", s.players.a.pearls === before + 5 && s.gift === false, [before, s.players.a.pearls]);

  section("The house and the coffee bar");
  const rooms = { wall: "sage", floor: "walnut", sofa: "navy", rug: "sand", light: "warm" };
  s = (await isle(A.him, "home", rooms)).body;
  check("the house keeps its colours", JSON.stringify(Object.entries(s.home).sort()) === JSON.stringify(Object.entries(rooms).sort()), s.home);
  check("a made-up colour is refused, and changes nothing", (await isle(A.him, "home", { ...rooms, wall: "url(x)" })).status === 400 && (await isle(A.him)).body.home.wall === "sage");
  check("redecorating leaves the family alone", (await isle(A.him)).body.family.kid.name === "Kid");
  check("another family's house is untouched", JSON.stringify((await isle(C.him)).body.home) === "{}");
  check("a drink can be sent", (await isle(A.him, "mail", { kind: "drink", body: "karak" })).status === 200);
  check("but only from the menu", (await isle(A.him, "mail", { kind: "drink", body: "constructor" })).status === 400);
  check("before the reveal the house is a 404 for her", (await isle(A.her, "home", rooms)).status === 404);

  section("The new house");
  const had = (await isle(A.him)).body.bricks;
  check("six finished quests, one since deleted, brought six bricks on top of the first 6", had === 12, had);
  await p.islandState.update({ where: { coupleId: A.id }, data: { bricks: 5 } });
  const put = (part, option, room = "kitchen", who = A.him) => isle(who, "renovate", { room, part, option });
  s = (await put("floor", "terrazzo")).body;
  check("a new floor costs 2 bricks", s.bricks === 3 && s.renovation.rooms.kitchen.floor === "terrazzo", s);
  s = (await put("floor", "marble")).body;
  check("changing it later is free", s.bricks === 3 && s.renovation.rooms.kitchen.floor === "marble", s.bricks);
  s = (await put("corner", "printer", "office")).body;
  check("any other room can be started too", s.bricks === 1 && s.renovation.rooms.office.corner === "printer" && s.renovation.rooms.kitchen.floor === "marble", s);
  const poor = await put("wall", "sage");
  check("without enough bricks nothing is built or spent", poor.status === 400 && (await isle(A.him)).body.bricks === 1 && !(await isle(A.him)).body.renovation.rooms.kitchen.wall, poor.body);
  await p.islandState.update({ where: { coupleId: A.id }, data: { bricks: 3 } });
  const rush = await Promise.all(["pale", "wood", "white", "black"].map((o) => put("desk", o, "office")));
  s = (await isle(A.him)).body;
  check("four quick taps pay once", s.bricks === 1 && rush.every((r) => r.status === 200) && s.renovation.rooms.office.desk, [s.bricks, rush.map((r) => r.status)]);
  await p.islandState.update({ where: { coupleId: A.id }, data: { bricks: 2 } });
  await Promise.all([put("wall", "sage"), put("wall", "sky", "office"), put("floor", "oak", "living")]);
  s = (await isle(A.him)).body;
  check("the pile never goes below nothing", s.bricks === 0 && [s.renovation.rooms.kitchen.wall, s.renovation.rooms.office.wall, s.renovation.rooms.living?.floor].filter(Boolean).length === 1, s);
  const wrong = await Promise.all([put("floor", "lava"), put("roof", "oak"), put("floor", "oak", "constructor"), put("__proto__", "oak"), put("floor", { a: 1 })]);
  check("made-up rooms, pieces and finishes are refused", wrong.every((r) => r.status === 400), wrong.map((r) => r.status));
  s = (await isle(A.him, "like", { room: "bathroom", part: "bath", option: "both" })).body;
  check("a favourite is kept as his", s.renovation.likes.a["bathroom.bath"] === "both" && !s.renovation.likes.b, s.renovation.likes);
  s = (await isle(A.him, "like", { room: "bathroom", part: "bath", option: "both" })).body;
  check("and can be taken back", !s.renovation.likes.a["bathroom.bath"]);
  s = (await isle(A.him, "idea", { room: "bathroom", picks: { floor: "hex", wall: "zellige" }, note: "Shop in Ruwi" })).body;
  check("a look is saved without needing bricks", s.renovation.ideas[0].picks.wall === "zellige" && s.renovation.ideas[0].note === "Shop in Ruwi" && s.bricks === 0, s.renovation.ideas);
  check("an empty or made-up look is refused", (await isle(A.him, "idea", { room: "bathroom", picks: {} })).status === 400 && (await isle(A.him, "idea", { room: "bathroom", picks: { floor: "lava" } })).status === 400);
  s = (await isle(A.him, "idea-drop", { id: s.renovation.ideas[0].id })).body;
  check("and removed again, leaving the rooms alone", s.renovation.ideas.length === 0 && s.renovation.rooms.kitchen.floor === "marble");
  check("another family's new house is untouched", JSON.stringify((await isle(C.him)).body.renovation) === "{}" && (await isle(C.him)).body.bricks === 6);
  check("before the reveal it is a 404 for her", (await put("floor", "marble", "kitchen", A.her)).status === 404);
  const keep = (await isle(A.him)).body.bricks;
  const extra = await add(A.him, "One more", "husband"); await tick(A.him, extra); await isle(A.him);
  await tick(A.him, extra, false); await tick(A.him, extra); s = (await isle(A.him)).body;
  check("ticking a quest twice brings one brick, not two", s.bricks === keep + 1, [keep, s.bricks]);
  await http(A.him, "DELETE", `/api/tasks/${extra.id}`);
  check("deleting a finished quest takes nothing back", (await isle(A.him)).body.bricks === keep + 1);

  section("The reveal");
  await p.islandState.update({ where: { coupleId: A.id }, data: { revealedAt: new Date() } });
  s = (await isle(A.her)).body;
  check("now she can open it", (await http(A.her, "GET", "/island")).status === 200 && s.me === "b");
  check("and her menu has it", (await menu(A.her)).island === true);
  check("his note and his karak were waiting", s.unread === 2 && s.mail[0].body === "karak" && s.mail[1].body === "Welcome", s.mail);
  check("and so was everything finished since it opened", s.parcel.length === 5, s.parcel);

  section("Families stay apart");
  const other = (await isle(C.him)).body;
  check("another island sees none of this", other.stars === 0 && other.tasks.length === 0 && other.mail.length === 0 && other.players.a.pearls === 30 && other.channel !== s.channel);
  const blind = await p.$transaction([p.$executeRawUnsafe("set local role prisma_application"), p.islandPlayer.findMany(), p.islandReward.findMany(), p.islandMail.findMany(), p.islandOwned.findMany(), p.islandState.findMany()]);
  check("the database shows nothing to a query that names no family", blind.slice(1).every((r) => r.length === 0), blind);
} finally {
  await p.couple.deleteMany({ where: { id: { in: couples } } });
}
console.log(`\n${pass} passed, ${fail} failed`);
await p.$disconnect();
process.exit(fail ? 1 : 0);
