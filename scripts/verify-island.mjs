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
  check("a made-up look is refused", (await isle(A.him, "profile", { name: "Imad", hair: "antlers" })).status === 400 && (await isle(A.him, "profile", { name: "Imad", hair: "toString" })).status === 400);
  s = (await isle(A.him, "profile", { name: "Imad", hair: "curly", beard: "full" })).body;
  check("profile saves", s.players.a.name === "Imad" && s.players.a.look.hair === "curly" && s.players.a.look.beard === "full");
  check("whoever has not chosen starts with a look of their own", s.players.b.look.hair === "hijab" && s.players.b.look.cut === "dress", s.players.b.look);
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
  await Promise.all([isle(A.him, "family", { who: "cat", ...coat }), isle(A.him, "family", { who: "kid", hair: "curly", beard: "full", hat: "scarf", body: "scarf", back: "bee" })]);
  s = (await isle(A.him)).body;
  check("both changes made at once are kept", s.family.cat.color === "night" && s.family.kid.look?.hair === "curly" && s.family.kid.look?.beard === "none", s.family);
  check("names and birthdays survive a change of coat", s.family.kid.name === "Kid" && s.family.kid.born === "2025-05-02");
  check("she borrows what they own, in its own place, and nothing else", JSON.stringify(s.family.kid.equipped) === '{"body":"scarf"}', s.family.kid.equipped);
  check("a made-up pattern is refused", (await isle(A.him, "family", { who: "cat", ...coat, pattern: "zebra" })).status === 400);
  await p.islandPlayer.updateMany({ where: { coupleId: A.id, role: "Husband" }, data: { look: { pattern: "tabby", ears: "up" } } });
  check("someone saved as a cat comes back as a person", (await isle(A.him)).body.players.a.look.beard === "short");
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

  section("The farm");
  const pearls = (n, role = "Husband") => p.islandPlayer.updateMany({ where: { coupleId: A.id, role }, data: { pearls: n } });
  const farmDays = (id, over) => p.islandState.findUniqueOrThrow({ where: { coupleId: A.id } }).then((q) => p.islandState.update({ where: { coupleId: A.id }, data: { farm: { ...q.farm, animals: q.farm.animals.map((x) => (x.id === id ? { ...x, ...over } : x)) } } }));
  s = (await isle(A.him)).body;
  check("it starts empty", s.farm.animals.length === 0 && s.farm.made.length === 0 && /^\d{4}-\d\d-\d\d$/.test(s.farm.day), s.farm);
  await pearls(0);
  s = (await isle(A.him, "farm-adopt", { kind: "goat", coat: "brown", name: "Luban" })).body;
  check("the first friend is a present", s.farm.animals.length === 1 && s.farm.animals[0].name === "Luban" && s.farm.animals[0].days === 0 && s.players.a.pearls === 0, s.farm);
  const goat = s.farm.animals[0].id;
  check("the next one needs pearls, and nothing is taken without them", (await isle(A.him, "farm-adopt", { kind: "hen", coat: "white", name: "Beda" })).status === 400 && (await isle(A.him)).body.farm.animals.length === 1);
  await pearls(20);
  const pair = await Promise.all([1, 2].map((n) => isle(A.him, "farm-adopt", { kind: "hen", coat: "white", name: "Hen " + n })));
  s = (await isle(A.him)).body;
  check("two quick taps cannot spend the same pearls", pair.filter((r) => r.status === 200).length === 1 && s.farm.animals.length === 2 && s.players.a.pearls === 5, [pair.map((r) => r.status), s.players.a.pearls]);
  const hen = s.farm.animals[1].id;
  const odd = await Promise.all([{ kind: "dragon", coat: "white", name: "X" }, { kind: "constructor", coat: "white", name: "X" }, { kind: "hen", coat: "plaid", name: "X" }, { kind: "hen", coat: "white", name: "" }, { kind: "hen", coat: "white", name: "x".repeat(21) }].map((d) => isle(A.him, "farm-adopt", d)));
  check("made-up animals and bad names are refused", odd.every((r) => r.status === 400), odd.map((r) => r.status));
  await Promise.all([1, 2, 3, 4].map(() => isle(A.him, "farm-feed", {}))); s = (await isle(A.him)).body;
  check("feeding again the same day adds no second day", s.farm.animals.every((x) => x.days === 1 && x.fed === s.farm.day), s.farm.animals);
  s = (await isle(A.him, "farm-gather", {})).body;
  check("little ones give nothing yet", !s.farm.stock.egg && !s.farm.stock.milk, s.farm.stock);
  await farmDays(hen, { days: 4, fed: "2026-01-01" });
  s = (await isle(A.him, "farm-feed", { id: hen })).body;
  check("a long absence costs nothing: the next feed carries on growing", s.farm.animals[1].days === 5 && s.farm.animals[0].days === 1, s.farm.animals);
  await farmDays(goat, { days: 9 });
  await Promise.all([1, 2, 3].map(() => isle(A.him, "farm-gather", {}))); s = (await isle(A.him)).body;
  check("grown ones give once a day, however many taps", s.farm.stock.egg === 1 && s.farm.stock.milk === 1, s.farm.stock);
  const meal = await Promise.all([1, 2].map(() => isle(A.him, "farm-cook", { food: "pancakes" }))); s = (await isle(A.him)).body;
  check("pancakes use an egg and milk, once", meal.filter((r) => r.status === 200).length === 1 && s.farm.stock.egg === 0 && s.farm.stock.milk === 0, [meal.map((r) => r.status), s.farm.stock]);
  check("nothing is cooked from nothing", (await isle(A.him, "farm-cook", { food: "basque" })).status === 400 && (await isle(A.him, "farm-cook", { food: "soup" })).status === 400);
  const barn = (await p.islandState.findUniqueOrThrow({ where: { coupleId: A.id } })).farm;
  await p.islandState.update({ where: { coupleId: A.id }, data: { farm: { ...barn, stock: { egg: 0, milk: 0, wool: 7 } } } });
  s = (await isle(A.him, "farm-make", { item: "blanket" })).body;
  check("wool makes a blanket, once", s.farm.made.includes("blanket") && s.farm.stock.wool === 4 && (await isle(A.him, "farm-make", { item: "blanket" })).status === 400 && (await isle(A.him)).body.farm.stock.wool === 4, s.farm);
  s = (await isle(A.him, "farm-name", { id: goat, name: "Simsim" })).body;
  check("an animal can be renamed, and only one that lives here", s.farm.animals[0].name === "Simsim" && (await isle(A.him, "farm-name", { id: "nobody", name: "X" })).status === 400);
  check("before the reveal the farm is a 404 for her too", (await isle(A.her, "farm-feed", {})).status === 404);
  check("another family's farm is untouched", (await isle(C.him)).body.farm.animals.length === 0);

  section("The playground");
  await pearls(0);
  s = (await isle(A.him, "toy-buy", { toy: "slide" })).body;
  check("her first toy is a present", s.play.toys.join() === "slide" && s.players.a.pearls === 0, s.play);
  check("the next needs pearls, and made-up toys are refused", (await isle(A.him, "toy-buy", { toy: "swing" })).status === 400 && (await isle(A.him, "toy-buy", { toy: "rocket" })).status === 400);
  await pearls(60);
  const swings = await Promise.all([1, 2, 3].map(() => isle(A.him, "toy-buy", { toy: "swing" }))); s = (await isle(A.him)).body;
  check("three quick taps buy one swing", swings.filter((r) => r.status === 200).length === 1 && s.play.toys.join() === "slide,swing" && s.players.a.pearls === 35, [s.play, s.players.a.pearls]);
  check("another family's playground is untouched", (await isle(C.him)).body.play.toys.length === 0);

  section("The calendar on the island");
  const kidRow = await p.coupleUser.create({ data: { coupleId: A.id, kind: "child", name: "Kid", birthday: "05-02" } });
  await p.coupleUser.updateMany({ where: { coupleId: A.id, role: "Wife" }, data: { birthday: "06-16" } });
  await p.coupleUser.updateMany({ where: { coupleId: A.id, role: "Husband" }, data: { birthday: "08-18" } });
  await p.specialDate.create({ data: { coupleId: A.id, title: "\u{1F48D} Anniversary", date: new Date("2000-07-22"), type: "annual", kind: "anniversary", createdBy: "Wife" } });
  const al = async (who, day, month) => (await isle(who, "almanac", { day, month })).body;
  const nowOf = async (day, who = A.him) => (await al(who, day)).now.map((e) => e.id + (e.who ? ":" + e.who : "")).join();
  const looks = await Promise.all(["2027-02-10", "2027-03-10", "2027-05-17", "2027-08-14", "2026-11-20", "2027-05-02", "2027-06-16", "2027-07-22", "2027-04-10", "2027-01-31"].map((d) => nowOf(d)));
  check("each day of the year wears its own look", looks.join(" ") === "ramadan fitr adha mawlid national birthday:kid birthday:b anniversary  ", looks);
  const evA = await http(A.him, "POST", "/api/events/create", { title: "Dinner at home", date: "2027-04-10", time: "19:30", category: "betime", personTag: "couple", notes: null });
  const mineToday = await al(A.him, "2027-04-10"), row = mineToday.events.find((e) => e.title === "Dinner at home");
  check("a plan added here is in the calendar, on its own day", evA.status < 300 && row?.from === "2027-04-10" && row.to === "2027-04-10" && row.time === "19:30" && row.by === "a", [evA.status, row]);
  check("a dinner lays the table", mineToday.tonight?.id === row?.id);
  const month = await al(A.him, "2026-12-01", "2027-04");
  check("another month can be opened", month.month === "2027-04" && month.today === "2026-12-01" && month.events.some((e) => e.id === row.id));
  await http(A.her, "POST", "/api/events/action", { action: "accept", eventId: row.id });
  check("she can say yes to it", row.waiting === true && (await al(A.him, "2027-04-10")).events.find((e) => e.id === row.id).waiting === false);
  check("special days count down", (await al(A.him, "2027-07-20")).specials.some((x) => x.on === "2027-07-22" && x.days === 2 && x.title === "Anniversary"));
  await http(A.him, "POST", "/api/bucket", { title: "See Japan" });
  const w0 = (await al(A.him)).wishes[0]; await http(A.her, "PATCH", `/api/bucket/${w0?.id}`, { completed: true });
  const w1 = (await al(A.him)).wishes; check("wishes are the bucket list, both ways", w0?.title === "See Japan" && !w0.completed && w1.length === 1 && w1[0].completed);
  const theirsNow = await al(C.him, "2027-04-10"); check("another family sees none of it", !theirsNow.events.length && !theirsNow.wishes.length && !theirsNow.photos.length && !theirsNow.now.length);

  section("Photos, album and hobbies");
  const src = `/api/photos/memories/${A.id}/x.jpg`; await p.memory.create({ data: { coupleId: A.id, eventId: row.id, rating: 5, photos: JSON.stringify([src, "https://elsewhere.example/y.jpg"]), createdBy: "Wife" } });
  check("their photos come over, and only their own", (await al(A.him)).photos.map((x) => x.src).join() === src);
  s = (await isle(A.him, "frame", { n: 1, src })).body; check("one hangs in a frame", s.extras.frames[1] === src, s.extras?.frames);
  check("a photo of another family cannot", (await isle(C.him, "frame", { n: 0, src })).status === 400 && (await isle(A.him, "frame", { n: 9, src })).status === 400 && (await isle(A.him, "frame", { n: 0, src: "https://elsewhere.example/y.jpg" })).status === 400);
  s = (await isle(A.him, "taste", { id: "steak" })).body; check("a first taste goes in the album", !!s.extras.album.steak && (await isle(A.him, "taste", { id: "shuwa" })).status === 400 && (await isle(A.him, "taste", { id: "constructor" })).status === 400);
  check("one souvenir a day", (await isle(A.him, "souvenir", { id: "minibus" })).status === 200 && (await isle(A.him, "souvenir", { id: "bigben" })).status === 400);
  await Promise.all(Array.from({ length: 4 }, (_, i) => isle(A.him, "print", { design: "cat", color: ["rose", "white", "rose", "white"][i] })));
  s = (await isle(A.him)).body; check("four prints at once are all kept", s.extras.prints.length === 4, s.extras.prints);
  const pr = s.extras.prints[0]; s = (await isle(A.him, "print-move", { id: pr.id })).body; check("one can change shelves", s.extras.prints.find((q) => q.id === pr.id).home === !pr.home);
  s = (await isle(A.him, "print-drop", { id: pr.id })).body; check("and be taken down", s.extras.prints.length === 3);
  s = (await isle(A.him, "book-add", { title: "  A good book " })).body; check("a book goes on the shelf", s.extras.books[0]?.title === "A good book" && s.extras.books[0].by === "a" && (await isle(A.him, "book-add", { title: " " })).status === 400);
  check("nothing made up is accepted", (await isle(A.him, "print", { design: "__proto__", color: "rose" })).status === 400);

  section("Feasts and surprises");
  check("the pit is for Eid", (await isle(A.him, "pit", { day: "2027-04-10" })).status === 400);
  s = (await isle(A.him, "pit", { day: "2027-05-17" })).body; check("at Eid the shuwa goes in", s.extras.pit?.by === "a" && s.extras.pit.ready === false && (await isle(A.him, "pit", { day: "2027-05-17" })).status === 400);
  const ex = (await p.islandState.findUniqueOrThrow({ where: { coupleId: A.id } })).extras; await p.islandState.update({ where: { coupleId: A.id }, data: { extras: { ...ex, pit: { ...ex.pit, at: new Date(Date.now() - 9 * 36e5).toISOString() } } } });
  s = (await isle(A.him, "pit", { day: "2027-06-30" })).body; check("it waits, however late they come", s.extras.pit === null && !!s.extras.album.shuwa);
  check("eidiya is for Eid, once from each", (await isle(A.him, "eidiya", { day: "2027-04-10" })).status === 400 && (await isle(A.him, "eidiya", { day: "2027-03-10" })).status === 200 && (await isle(A.him, "eidiya", { day: "2027-03-11" })).status === 400);
  s = (await isle(A.him)).body; check("Eid clothes come with it and are never sold", s.players.a.owned.includes("eidwhite") && (await isle(A.him, "buy", { item: "eidrose" })).status === 400);
  const secret = { who: "b", cake: "basque", colors: "lilac", letter: "For you only", day: "2027-06-01" }, colors = Object.keys((await import("../island/src/catalog.js")).PARTY_COLORS); secret.colors = colors[1];
  check("he prepares her birthday", (await isle(A.him, "surprise", secret)).status === 200 && (await al(A.him, "2027-06-01")).prepare?.ready?.letter === "For you only");
  check("not his own, and not too early", (await isle(A.him, "surprise", { ...secret, who: "a", day: "2027-08-10" })).status === 400 && (await isle(A.him, "surprise", { ...secret, day: "2027-03-20" })).status === 400);
  await p.islandState.update({ where: { coupleId: A.id }, data: { revealedAt: new Date() } });
  const peek = await isle(A.her, "almanac", { day: "2027-06-15" }), peekState = await isle(A.her); check("she finds no trace of it the day before", peek.status === 200 && !/For you only|basque/.test(peek.text + peekState.text) && peek.body.prepare === null, peek.body?.prepare);
  const day = await al(A.her, "2027-06-16"); check("on the day it is hers", day.party?.letter === "For you only" && day.party.cake === "basque" && day.party.by === "a", day.party);

  section("Habits are private");
  s = (await isle(A.him, "habits", { chosen: ["quran", "water", "nonsense"] })).body; check("he chooses what to grow", s.habits.mine.map((h) => h.id).sort().join() === "quran,water", s.habits);
  s = (await isle(A.him, "habit", { id: "water" })).body; check("tending it once makes a sprout", s.habits.mine.find((h) => h.id === "water").stage === 1 && s.habits.mine.find((h) => h.id === "water").today);
  const hv = await isle(A.her); check("she sees plants, not what they are", hv.body.habits.theirs.slice().sort().join() === "0,1" && !/quran/i.test(hv.text), hv.body.habits);
  s = (await isle(A.him, "habit", { id: "water" })).body; check("a slip can be taken back", s.habits.mine.find((h) => h.id === "water").stage === 0);
  await p.islandPlayer.updateMany({ where: { coupleId: A.id, role: "Husband" }, data: { habits: { chosen: ["water"], plants: { water: { days: 14, last: "2020-01-01" } } } } });
  s = (await isle(A.him)).body; check("years away and nothing has wilted", s.habits.mine[0].stage === 4, s.habits);
  check("habits never reach the ledger", (await p.task.count({ where: { coupleId: A.id, title: { contains: "ater" } } })) === 0);
  await p.islandState.update({ where: { coupleId: A.id }, data: { revealedAt: null } });
  await p.coupleUser.delete({ where: { id: kidRow.id } });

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
