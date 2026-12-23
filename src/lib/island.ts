import type { Prisma } from "@prisma/client";
import prisma, { scopedTransaction } from "./prisma";
import { pushAndReport } from "./notify";
import type { User } from "./types";
import { randomUUID } from "crypto";
import { IslandError, muscatDay, other, ownCouple, sideOf } from "./island-base";
import { collect, gardens, moreAct, sharedExtras, shellKind } from "./island-more";
import { PERSON, START, ANIMALS, BRICKS, FEAST, FOODS, GRILL, GROWN, KEEPSAKES, MAX_ANIMALS, partOf, roomOf, TOYS } from "../../island/src/catalog.js";

/**
 * The island's rules.
 *
 * It never writes to the ledger. The page ticks tasks through /api/tasks like
 * the ledger does, and settleRewards() below pays for whatever it finds
 * finished — so a chore ticked in either app counts the same, once.
 */

/** Every task earns the same. Nobody should have to grade the dishes. */
export const REWARD = { pearls: 20, stars: 2 };

const COLORS = ["cream", "ginger", "smoke", "night", "cocoa", "bark", "pink", "sky", "lilac", "mint"];
const LOOK = {
  pattern: ["plain", "tabby", "wild", "tuxedo", "calico", "points"],
  eyes: ["dark", "amber", "green", "moss", "blue"],
  ears: ["up", "folded"],
};
/** What the little one may always wear, whether or not anyone has bought it. */
const KID_OWN = ["bow", "strawberry"];
/** She may borrow the rest of what they own, but not hot coffee. */
const kidWardrobe = (owned: string[]) => [...new Set([...KID_OWN, ...owned])].filter((i) => i !== "latte" && i !== "dallah");
const GIFT_PEARLS = 5;
/** Colours for the house. The same names are in island/src/places.js. */
const HOME: Record<string, string[]> = {
  wall: ["cream", "blush", "sky", "sage", "lilac", "clay"],
  floor: ["oak", "walnut", "white", "slate"],
  sofa: ["rose", "navy", "sage", "cream", "mustard"],
  rug: ["pink", "blue", "sand", "green", "plum"],
  light: ["day", "warm", "rosy", "stars"],
};
const DRINKS: Record<string, string> = { latte: "a hot Spanish latte", v60: "a V60", matcha: "a matcha", karak: "a karak" };
/** What one of them may make for the other. */
const TREATS: Record<string, string> = { ...DRINKS, ...Object.fromEntries(Object.entries({ ...FOODS, ...GRILL, ...FEAST }).map(([id, f]) => [id, f.a])) };

/** Made for this family: the shop shows these first. */
const SPECIAL = ([
  ["namihat", "Nami on your head", "hat", 90], ["cakehat", "San Sebastian hat", "hat", 70],
  ["moonhalo", "Moon and stars", "hat", 95], ["guardhat", "Royal guard hat", "hat", 75],
  ["palmhat", "Date palm hat", "hat", 65], ["rosecrown", "Mountain rose crown", "hat", 80],
  ["bisht", "Bisht and khanjar", "body", 120], ["goldgown", "Golden Omani gown", "body", 120],
  ["starry", "Starry night gown", "body", 130], ["sunset", "Muscat sunset dress", "body", 110],
  ["wadidress", "Wadi water dress", "body", 100], ["guardcoat", "Royal guard coat", "body", 90],
  ["redbus", "Red bus costume", "body", 85], ["cupsuit", "Coffee cup costume", "body", 75],
  ["butterfly", "Butterfly wings", "back", 100], ["raincloud", "Little rain cloud", "back", 85],
  ["moonstring", "Moon on a string", "back", 80], ["dallah", "Dallah and finjan", "back", 55],
  ["cakeslice", "Strawberry cake", "back", 40], ["camera", "Travel camera", "back", 50],
] as const);
/** These were theirs from the start, so they stand with the new ones. */
const OURS = ["kumma", "massar", "lihaf", "gradcap", "dishdasha", "omani", "abaya", "gradgown", "trench", "latte", "umbrella"];

const EVERYDAY = ([
  ["bow", "Ribbon bow", "hat", 15], ["daisy", "Daisy crown", "hat", 30],
  ["straw", "Straw hat", "hat", 30], ["beret", "Strawberry beret", "hat", 45],
  ["sailorhat", "Sailor cap", "hat", 45], ["frog", "Frog hood", "hat", 60],
  ["beanie", "Snow beanie", "hat", 40], ["chef", "Chef hat", "hat", 40],
  ["wizard", "Starry wizard hat", "hat", 75], ["crown", "Pearl crown", "hat", 150],
  ["kumma", "Kumma", "hat", 35], ["massar", "Massar", "hat", 50],
  ["lihaf", "Omani headscarf", "hat", 50], ["hijab", "Soft hijab", "hat", 35],
  ["gradcap", "SQU graduation cap", "hat", 45], ["headset", "Gaming headset", "hat", 40],
  ["scarf", "Cosy scarf", "body", 20], ["sailor", "Sailor top", "body", 50],
  ["strawberry", "Strawberry dress", "body", 60], ["overalls", "Garden overalls", "body", 50],
  ["raincoat", "Yellow raincoat", "body", 55], ["tutu", "Petal tutu", "body", 65],
  ["puffer", "Snow puffer", "body", 60], ["royal", "Royal gown", "body", 140],
  ["dishdasha", "Dishdasha", "body", 55], ["omani", "Omani dress", "body", 70],
  ["abaya", "Embroidered abaya", "body", 60], ["trench", "London trench coat", "body", 60],
  ["gradgown", "SQU graduation gown", "body", 60], ["gym", "Gym kit", "body", 40],
  ["apron", "Barista apron", "body", 35],
  ["latte", "Hot Spanish latte", "back", 25], ["book", "Good book", "back", 25],
  ["umbrella", "London umbrella", "back", 45],
  ["satchel", "Leaf satchel", "back", 25], ["balloon", "Heart balloon", "back", 35],
  ["cape", "Hero cape", "back", 55], ["bee", "Bee wings", "back", 70],
  ["fairy", "Fairy wings", "back", 90], ["angel", "Cloud wings", "back", 120],
] as const);

type Item = { id: string; name: string; slot: "hat" | "body" | "back"; price: number; special: boolean; gift: boolean };
/** Never sold: the family's new clothes, which come with the first eidiya. */
const EID: Item[] = ([["eidrose", "Eid jalabiya"], ["eidwhite", "Eid dishdasha"]] as const)
  .map(([id, name]) => ({ id, name, slot: "body", price: 0, special: true, gift: true }));

export const ITEMS: Item[] = [...SPECIAL, ...EVERYDAY]
  .map(([id, name, slot, price], i): Item => ({ id, name, slot, price, special: i < SPECIAL.length || OURS.includes(id), gift: false }))
  .concat(EID)
  .sort((a, b) => Number(b.special) - Number(a.special));

const listOf = (tag: string | null) => (tag === "husband" ? "a" : tag === "wife" ? "b" : "shared");
type Worn = Record<string, string>;
type Member = { name: string; color?: string; look?: Record<string, string>; equipped?: Worn; [k: string]: unknown };
/** The new house: what is in place, who likes what, and looks saved for the real one. */
type Idea = { id: string; room: string; picks: Worn; note: string; by: string | null; at: string };
type Renovation = { rooms?: Record<string, Worn>; likes?: Record<string, Worn>; ideas?: Idea[] };
const MAX_IDEAS = 40;
/** The farm. Days only ever count up: a day nobody came costs nothing. */
type Animal = { id: string; kind: string; coat: string; name: string; days: number; fed: string | null; gave: string | null };
type Farm = { animals: Animal[]; stock: Record<string, number>; made: string[] };
const KINDS = ANIMALS as Record<string, { price: number; gives: string | null; coats: string[] }>;
const MAX_STOCK = 99;
type Family = { kid?: Member; cat?: Member; memory?: Member };

/** One finish or style for one piece of one room, or a refusal. */
function readPick(data: Record<string, unknown>) {
  const { room, part, option } = data;
  const piece = typeof room === "string" && typeof part === "string" ? partOf(room, part) : undefined;
  if (!piece || typeof option !== "string" || !piece.options.includes(option)) throw new IslandError("Pick one of the choices shown.");
  return { room: room as string, piece, option };
}

/**
 * Change the new house. The row stays locked while it is read and rewritten,
 * so two phones working on it together cannot lose each other's choices.
 */
async function rebuild(change: (now: Required<Renovation>, bricks: number) => number | void): Promise<void> {
  await scopedTransaction(async (tx, coupleId) => {
    await tx.$queryRaw`SELECT 1 FROM "IslandState" WHERE "coupleId" = ${coupleId} FOR UPDATE`;
    const state = await tx.islandState.findUniqueOrThrow({ where: { coupleId } });
    const now = { rooms: {}, likes: {}, ideas: [], ...(state.renovation as Renovation) };
    const spent = change(now, state.bricks) ?? 0;
    await tx.islandState.update({
      where: { coupleId },
      data: { renovation: now as unknown as Prisma.InputJsonObject, bricks: { decrement: spent } },
    });
  });
}

const readToys = (json: unknown) => (json as { toys?: string[] }).toys ?? [];
const readFarm = (json: unknown): Farm => ({ animals: [], stock: {}, made: [], ...(json as Partial<Farm>) });

/** Change the farm, with the row locked for the same reason as above. */
async function tend(change: (farm: Farm, today: string, spend: (pearls: number) => Promise<void>) => void | Promise<void>, role: User): Promise<void> {
  await scopedTransaction(async (tx, coupleId) => {
    await tx.$queryRaw`SELECT 1 FROM "IslandState" WHERE "coupleId" = ${coupleId} FOR UPDATE`;
    const farm = readFarm((await tx.islandState.findUniqueOrThrow({ where: { coupleId } })).farm);
    await change(farm, muscatDay(), async (pearls) => {
      const paid = await tx.islandPlayer.updateMany({
        where: { coupleId, role, pearls: { gte: pearls } }, data: { pearls: { decrement: pearls } },
      });
      if (!paid.count) throw new IslandError("You need a few more pearls for that.");
    });
    await tx.islandState.update({ where: { coupleId }, data: { farm: farm as unknown as Prisma.InputJsonObject } });
  });
}
/** Take what a recipe needs out of the store, or refuse. */
function useUp(farm: Farm, needs: Record<string, number>) {
  for (const [k, n] of Object.entries(needs)) if ((farm.stock[k] ?? 0) < n) throw new IslandError("Not quite enough for that yet.");
  for (const [k, n] of Object.entries(needs)) farm.stock[k] -= n;
}
/** The one named, or all of them. */
function whichAnimals(farm: Farm, id: unknown) {
  const some = id === undefined ? farm.animals : farm.animals.filter((a) => a.id === id);
  if (!some.length) throw new IslandError("Nobody by that name lives on the farm.");
  return some;
}
const readName = (name: string) => {
  if (!name || name.length > 20) throw new IslandError("Names can be 1 to 20 letters.");
  return name;
};

const withPerson = (f: Family): Family => (f.kid ? { ...f, kid: { ...f.kid, look: personOf("kid", f.kid.look) } } : f);

/** How a person looks, from the page, or a refusal. */
function readPerson(data: Record<string, unknown>): Record<string, string> {
  return Object.fromEntries(Object.entries(PERSON).map(([k, allowed]) => {
    const v = data[k];
    if (typeof v !== "string" || !Object.hasOwn(allowed, v)) throw new IslandError("Pick one of the looks shown.");
    return [k, v];
  }));
}
/** Anyone who has not chosen yet starts with a look of their own. */
const personOf = (who: "a" | "b" | "kid", look: unknown): Record<string, string> => ({ ...START[who], ...(look as Record<string, string> | null) });

/** Colour and markings from the page, or a refusal. */
function readCoat(data: Record<string, unknown>) {
  const one = (k: string, allowed: string[]) => {
    const v = data[k] ?? allowed[0];
    if (typeof v !== "string" || !allowed.includes(v)) throw new IslandError("Pick one of the looks shown.");
    return v;
  };
  return {
    color: one("color", COLORS),
    look: { pattern: one("pattern", LOOK.pattern), eyes: one("eyes", LOOK.eyes), ears: one("ears", LOOK.ears) },
  };
}

/**
 * Whether this person may see the island at all.
 *
 * Fails closed: no row, no island. Until it is revealed the wife is told
 * exactly what she would be told about any address that does not exist.
 */
export async function islandOpenTo(role: User): Promise<boolean> {
  const state = await prisma.islandState.findFirst({ select: { revealedAt: true } });
  return !!state && (role === "Husband" || state.revealedAt !== null);
}

/** Pay for every finished task that has not been paid for yet. */
async function settleRewards(): Promise<void> {
  const state = await prisma.islandState.findFirst({ select: { openedAt: true } });
  if (!state) return;
  const where = { completed: true, completedAt: { gte: state.openedAt }, islandReward: null };
  // Almost always nothing, so ask cheaply before opening a transaction.
  if ((await prisma.task.count({ where })) === 0) return;

  await scopedTransaction(async (tx, coupleId) => {
    const done = await tx.task.findMany({
      where: { ...where, coupleId },
      select: { id: true, personTag: true, completedBy: true },
    });
    // Two phones can arrive here together. Only rows this call actually
    // inserted are paid for; the other one's are skipped by the primary key.
    const paid = await tx.islandReward.createManyAndReturn({
      skipDuplicates: true,
      data: done.map((t) => {
        const role = t.personTag === "wife" ? "Wife" : t.personTag === "husband" ? "Husband" : null;
        return { taskId: t.id, coupleId, role, amount: role ? REWARD.pearls : REWARD.stars };
      }),
    });
    if (paid.length) {
      await tx.islandState.update({ where: { coupleId }, data: { bricks: { increment: paid.length * BRICKS } } });
    }
    const sum = (role: string | null) =>
      paid.filter((r) => r.role === role).reduce((n, r) => n + r.amount, 0);
    if (sum(null)) {
      await tx.islandState.update({ where: { coupleId }, data: { stars: { increment: sum(null) } } });
    }
    for (const role of ["Husband", "Wife"]) {
      if (!sum(role)) continue;
      await tx.islandPlayer.update({
        where: { coupleId_role: { coupleId, role } },
        data: { pearls: { increment: sum(role) } },
      });
    }
  });
}

/** Everything the page draws from. */
export async function islandState(role: User) {
  await settleRewards();
  const weekAgo = new Date(Date.now() - 7 * 864e5);

  const [state, players, owned, tasks, mail, rewards, members] = await Promise.all([
    prisma.islandState.findFirstOrThrow(),
    prisma.islandPlayer.findMany(),
    prisma.islandOwned.findMany(),
    prisma.task.findMany({
      where: { OR: [{ completed: false }, { completedAt: { gte: weekAgo } }] },
      include: { series: { select: { frequency: true, active: true } } },
      orderBy: { createdAt: "asc" },
    }),
    prisma.islandMail.findMany({
      where: { recipient: role }, orderBy: { createdAt: "desc" }, take: 40,
    }),
    prisma.islandReward.findMany({
      where: { createdAt: { gte: new Date(Date.now() - 60 * 864e5) } },
      include: { task: { select: { title: true, completedBy: true } } },
      orderBy: { createdAt: "desc" }, take: 100,
    }),
    prisma.coupleUser.findMany({
      where: { coupleId: await ownCouple(), kind: "adult" }, select: { role: true, name: true },
    }),
  ]);

  const me = players.find((p) => p.role === role);
  if (!me) throw new Error("Island player missing");
  const today = muscatDay();

  return {
    me: sideOf(role),
    channel: state.channel,
    stars: state.stars,
    reward: REWARD,
    items: ITEMS,
    kidItems: kidWardrobe(owned.map((o) => o.item)),
    players: Object.fromEntries(players.map((p) => [sideOf(p.role), {
      id: sideOf(p.role), name: p.name,
      realName: members.find((m) => m.role === p.role)?.name ?? "",
      look: personOf(sideOf(p.role)!, p.look), pearls: p.pearls, equipped: p.equipped,
      owned: owned.filter((o) => o.role === p.role).map((o) => o.item),
    }])),
    shells: me.shellsDay === today ? me.shells : [],
    family: withPerson(state.family as Family),
    home: state.home,
    bricks: state.bricks,
    renovation: state.renovation,
    farm: { ...readFarm(state.farm), day: today },
    play: { toys: readToys(state.play) },
    extras: sharedExtras(state.extras),
    habits: gardens(role, players),
    gift: !!(state.family as Family).cat && me.giftDay !== today,
    tasks: tasks.map((t) => ({
      id: t.id, title: t.title, list: listOf(t.personTag), tag: t.personTag,
      due: t.dueDate?.toISOString().slice(0, 10) ?? null,
      repeat: t.series?.frequency ?? "none", series: t.seriesId,
      created_by: sideOf(t.createdBy), done_by: sideOf(t.completedBy),
      done_at: t.completed ? t.completedAt : null,
    })),
    mail: mail.map((m) => ({ kind: m.kind, body: m.body, at: m.createdAt })),
    unread: mail.filter((m) => m.createdAt > me.mailSeen).length,
    parcel: rewards.filter((r) => r.createdAt > me.parcelSeen).map((r) => ({
      title: r.task.title, by: sideOf(r.task.completedBy), to: sideOf(r.role), amount: r.amount,
    })),
  };
}

export async function islandAct(role: User, action: string, data: Record<string, unknown>) {
  const text = (k: string) => (typeof data[k] === "string" ? (data[k] as string).trim() : "");

  switch (action) {
    case "profile": {
      const name = text("name");
      if (!name || name.length > 20) throw new IslandError("Names can be 1 to 20 letters.");
      await prisma.islandPlayer.updateMany({
        where: { role }, data: { name, look: personOf(sideOf(role)!, readPerson({ ...START[sideOf(role)!], ...data })) },
      });
      return;
    }

    // Either of them may dress the little one or change the cat's coat.
    case "family":
      return scopedTransaction(async (tx, coupleId) => {
        const who = text("who");
        // Locked while it is read and rewritten, so two phones cannot lose
        // each other's change.
        await tx.$queryRaw`SELECT 1 FROM "IslandState" WHERE "coupleId" = ${coupleId} FOR UPDATE`;
        const { family } = await tx.islandState.findUniqueOrThrow({ where: { coupleId } });
        const all = family as Family;
        const member = who === "kid" ? all.kid : who === "cat" ? all.cat : undefined;
        if (!member) throw new IslandError("Nobody by that name lives here.");
        const next: Member = { ...member, ...(who === "kid" ? { look: readPerson({ ...START.kid, ...data, beard: "none" }) } : readCoat(data)) };
        if (who === "kid") {
          const owned = (await tx.islandOwned.findMany({ where: { coupleId } })).map((o) => o.item);
          next.equipped = {};
          for (const slot of ["hat", "body", "back"]) {
            const item = ITEMS.find((i) => i.id === text(slot) && i.slot === slot);
            if (item && kidWardrobe(owned).includes(item.id)) next.equipped[slot] = item.id;
          }
        }
        await tx.islandState.update({
          where: { coupleId }, data: { family: { ...all, [who]: next } as Prisma.InputJsonObject },
        });
      });

    case "home": {
      const home: Record<string, string> = {};
      for (const [part, allowed] of Object.entries(HOME)) {
        if (!allowed.includes(text(part))) throw new IslandError("Pick one of the colours shown.");
        home[part] = text(part);
      }
      await prisma.islandState.updateMany({ data: { home } });
      return;
    }

    // The first time a piece is done it costs bricks; changing it later is free.
    case "renovate": {
      const { room, piece, option } = readPick(data);
      return rebuild((now, bricks) => {
        const spent = now.rooms[room]?.[piece.id] ? 0 : piece.cost;
        if (spent > bricks) throw new IslandError("A few more bricks for that. Every finished quest brings one.");
        now.rooms = { ...now.rooms, [room]: { ...now.rooms[room], [piece.id]: option } };
        return spent;
      });
    }

    // One favourite each for every piece. Choosing it again takes it back.
    case "like": {
      const { room, piece, option } = readPick(data);
      const me = sideOf(role)!, key = `${room}.${piece.id}`;
      return rebuild((now) => {
        const mine = { ...now.likes[me] };
        if (mine[key] === option) delete mine[key];
        else mine[key] = option;
        now.likes = { ...now.likes, [me]: mine };
      });
    }

    // A look kept for the real house. It may hold things not yet built here.
    case "idea": {
      const room = text("room"), given = data.picks && typeof data.picks === "object" ? (data.picks as Record<string, unknown>) : {};
      if (!roomOf(room)) throw new IslandError("Pick one of the rooms shown.");
      const picks: Worn = {};
      for (const [part, option] of Object.entries(given)) picks[part] = readPick({ room, part, option }).option;
      if (!Object.keys(picks).length) throw new IslandError("Try something in the room first, then save it.");
      return rebuild((now) => {
        if (now.ideas.length >= MAX_IDEAS) throw new IslandError("The ideas book is full. Remove one you no longer need.");
        now.ideas = [{ id: randomUUID(), room, picks, note: text("note").slice(0, 200), by: sideOf(role), at: new Date().toISOString() }, ...now.ideas];
      });
    }

    case "idea-drop":
      return rebuild((now) => { now.ideas = now.ideas.filter((i) => i.id !== data.id); });

    // The first friend is a present. After that they cost the adopter's pearls.
    case "farm-adopt": {
      const kind = text("kind"), coat = text("coat"), name = readName(text("name"));
      if (!Object.hasOwn(KINDS, kind) || !KINDS[kind].coats.includes(coat)) throw new IslandError("Pick one of the animals shown.");
      return tend(async (farm, _today, spend) => {
        if (farm.animals.length >= MAX_ANIMALS) throw new IslandError("The farm is full. Everyone has a cosy spot.");
        if (farm.animals.length) await spend(KINDS[kind].price);
        farm.animals.push({ id: randomUUID().slice(0, 8), kind, coat, name, days: 0, fed: null, gave: null });
      }, role);
    }

    case "farm-name": {
      const name = readName(text("name"));
      return tend((farm) => { whichAnimals(farm, text("id"))[0].name = name; }, role);
    }

    // Each grows by one day the first time somebody feeds them that day.
    case "farm-feed":
      return tend((farm, today) => {
        for (const a of whichAnimals(farm, data.id)) if (a.fed !== today) { a.fed = today; a.days++; }
      }, role);

    case "farm-gather":
      return tend((farm, today) => {
        for (const a of whichAnimals(farm, data.id)) {
          const gives = KINDS[a.kind]?.gives;
          if (!gives || a.days < GROWN || a.gave === today) continue;
          a.gave = today;
          farm.stock[gives] = Math.min(MAX_STOCK, (farm.stock[gives] ?? 0) + 1);
        }
      }, role);

    case "farm-cook": {
      const food = text("food");
      if (!Object.hasOwn(FOODS, food)) throw new IslandError("That is not on the menu.");
      return tend((farm) => useUp(farm, (FOODS as Record<string, { needs: Record<string, number> }>)[food].needs), role);
    }

    case "farm-make": {
      const item = text("item");
      if (!Object.hasOwn(KEEPSAKES, item)) throw new IslandError("Pick one of the things shown.");
      return tend((farm) => {
        if (farm.made.includes(item)) throw new IslandError("You already made that.");
        useUp(farm, (KEEPSAKES as Record<string, { needs: Record<string, number> }>)[item].needs);
        farm.made.push(item);
      }, role);
    }

    // For the playground. The first toy is a present; each is bought once.
    case "toy-buy":
      return scopedTransaction(async (tx, coupleId) => {
        const toy = text("toy");
        if (!Object.hasOwn(TOYS, toy)) throw new IslandError("Pick one of the toys shown.");
        await tx.$queryRaw`SELECT 1 FROM "IslandState" WHERE "coupleId" = ${coupleId} FOR UPDATE`;
        const toys = readToys((await tx.islandState.findUniqueOrThrow({ where: { coupleId } })).play);
        if (toys.includes(toy)) throw new IslandError("That one is already in the playground.");
        const { price } = (TOYS as Record<string, { price: number }>)[toy];
        if (toys.length) {
          const paid = await tx.islandPlayer.updateMany({
            where: { coupleId, role, pearls: { gte: price } }, data: { pearls: { decrement: price } },
          });
          if (!paid.count) throw new IslandError("You need a few more pearls for that.");
        }
        await tx.islandState.update({ where: { coupleId }, data: { play: { toys: [...toys, toy] } } });
      });

    case "gift": {
      const today = muscatDay();
      const { family } = await prisma.islandState.findFirstOrThrow({ select: { family: true } });
      if (!(family as Family).cat) throw new IslandError("Nobody has a gift for you just now.");
      await prisma.islandPlayer.updateMany({
        where: { role, OR: [{ giftDay: null }, { giftDay: { not: today } }] },
        data: { giftDay: today, pearls: { increment: GIFT_PEARLS } },
      });
      return;
    }

    case "buy":
      return scopedTransaction(async (tx, coupleId) => {
        const item = ITEMS.find((i) => i.id === data.item);
        if (!item || item.gift) throw new IslandError("That is not in the shop.");
        const added = await tx.islandOwned.createMany({
          data: [{ coupleId, role, item: item.id }], skipDuplicates: true,
        });
        if (!added.count) throw new IslandError("You already own that.");
        // The price is checked and taken in one statement, so two quick taps
        // cannot both spend the same pearls. Throwing undoes the line above.
        const paid = await tx.islandPlayer.updateMany({
          where: { coupleId, role, pearls: { gte: item.price } },
          data: { pearls: { decrement: item.price } },
        });
        if (!paid.count) throw new IslandError("You need a few more pearls for that.");
        const key = { coupleId_role: { coupleId, role } };
        const me = await tx.islandPlayer.findUniqueOrThrow({ where: key });
        await tx.islandPlayer.update({
          where: key, data: { equipped: { ...(me.equipped as Worn), [item.slot]: item.id } },
        });
      });

    case "wear":
      return scopedTransaction(async (tx, coupleId) => {
        const item = ITEMS.find((i) => i.id === data.item);
        const has = item && (await tx.islandOwned.count({ where: { coupleId, role, item: item.id } }));
        if (!item || !has) throw new IslandError("You do not own that yet.");
        const key = { coupleId_role: { coupleId, role } };
        const worn = { ...((await tx.islandPlayer.findUniqueOrThrow({ where: key })).equipped as Worn) };
        if (worn[item.slot] === item.id) delete worn[item.slot];
        else worn[item.slot] = item.id;
        await tx.islandPlayer.update({ where: key, data: { equipped: worn } });
      });

    case "shell": {
      const n = data.n;
      if (!Number.isInteger(n) || (n as number) < 0 || (n as number) > 4) throw new IslandError("No shell there.");
      const today = muscatDay();
      await prisma.islandPlayer.updateMany({
        where: { role, OR: [{ shellsDay: null }, { shellsDay: { not: today } }] },
        data: { shellsDay: today, shells: [] },
      });
      const found = await prisma.islandPlayer.updateMany({
        where: { role, shellsDay: today, NOT: { shells: { has: n as number } } },
        data: { shells: { push: n as number }, pearls: { increment: 2 } },
      });
      if (found.count) await collect(shellKind(n as number, today));
      return;
    }

    case "mail": {
      const kind = text("kind"), body = text("body").slice(0, 280);
      if (kind !== "note" && kind !== "hug" && kind !== "drink") throw new IslandError("Unknown kind of mail.");
      if (kind === "note" && !body) throw new IslandError("Write something first.");
      if (kind === "drink" && !Object.hasOwn(TREATS, body)) throw new IslandError("That is not on the menu.");
      const partner = other(role);
      // coupleId is filled in by the scoped client.
      await prisma.islandMail.create({ data: { coupleId: "", recipient: partner, kind, body } });
      await tellPartner(role, partner, kind, body);
      return;
    }

    case "seen":
      await prisma.islandPlayer.updateMany({ where: { role }, data: { mailSeen: new Date() } });
      return;

    case "unpack":
      await prisma.islandPlayer.updateMany({ where: { role }, data: { parcelSeen: new Date() } });
      return;

    default:
      if (!(await moreAct(role, action, data))) throw new IslandError("Unknown action.");
  }
}

/** A note or a hug reaches the other phone — but never before the reveal. */
async function tellPartner(role: User, partner: User, kind: string, body: string) {
  if (!(await islandOpenTo("Wife"))) return;
  const from = await prisma.islandPlayer.findFirst({ where: { role }, select: { name: true } });
  const name = from?.name ?? "Your partner";
  await pushAndReport([partner], {
    title: kind === "hug" ? `🤗 ${name} sent you a hug` : kind === "drink" ? `${Object.hasOwn(DRINKS, body) ? "☕" : "🍰"} ${name} made you ${TREATS[body]}` : `💌 A note from ${name}`,
    body: kind !== "note" ? "It's waiting on your island." : body,
    url: `${process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000"}/island`,
  });
}
