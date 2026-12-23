import prisma, { scopedTransaction } from "./prisma";
import { pushAndReport } from "./notify";
import type { User } from "./types";

/**
 * The island's rules.
 *
 * It never writes to the ledger. The page ticks tasks through /api/tasks like
 * the ledger does, and settleRewards() below pays for whatever it finds
 * finished — so a chore ticked in either app counts the same, once.
 */

/** Every task earns the same. Nobody should have to grade the dishes. */
export const REWARD = { pearls: 20, stars: 2 };

const SPECIES = ["cat", "bunny", "bear", "fox"];
const COLORS = ["cream", "pink", "sky", "lilac", "mint", "cocoa"];

export const ITEMS = ([
  ["bow", "Ribbon bow", "hat", 15], ["daisy", "Daisy crown", "hat", 30],
  ["straw", "Straw hat", "hat", 30], ["beret", "Strawberry beret", "hat", 45],
  ["sailorhat", "Sailor cap", "hat", 45], ["frog", "Frog hood", "hat", 60],
  ["beanie", "Snow beanie", "hat", 40], ["chef", "Chef hat", "hat", 40],
  ["wizard", "Starry wizard hat", "hat", 75], ["crown", "Pearl crown", "hat", 150],
  ["scarf", "Cosy scarf", "body", 20], ["sailor", "Sailor top", "body", 50],
  ["strawberry", "Strawberry dress", "body", 60], ["overalls", "Garden overalls", "body", 50],
  ["raincoat", "Yellow raincoat", "body", 55], ["tutu", "Petal tutu", "body", 65],
  ["puffer", "Snow puffer", "body", 60], ["royal", "Royal gown", "body", 140],
  ["satchel", "Leaf satchel", "back", 25], ["balloon", "Heart balloon", "back", 35],
  ["cape", "Hero cape", "back", 55], ["bee", "Bee wings", "back", 70],
  ["fairy", "Fairy wings", "back", 90], ["angel", "Cloud wings", "back", 120],
] as const).map(([id, name, slot, price]) => ({ id, name, slot, price }));

/** Something the player can read and act on, as opposed to a fault. */
export class IslandError extends Error {}

const other = (role: User): User => (role === "Wife" ? "Husband" : "Wife");
/** The page knows the two players as a and b. */
const sideOf = (role: string | null) => (role === "Husband" ? "a" : role === "Wife" ? "b" : null);
const listOf = (tag: string | null) => (tag === "husband" ? "a" : tag === "wife" ? "b" : "shared");
const muscatDay = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Muscat" });
type Worn = Record<string, string>;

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
    players: Object.fromEntries(players.map((p) => [sideOf(p.role), {
      id: sideOf(p.role), name: p.name,
      realName: members.find((m) => m.role === p.role)?.name ?? "",
      species: p.species, color: p.color, pearls: p.pearls, equipped: p.equipped,
      owned: owned.filter((o) => o.role === p.role).map((o) => o.item),
    }])),
    shells: me.shellsDay === today ? me.shells : [],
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

/** CoupleUser is not a scoped model, so its family has to be named. */
async function ownCouple(): Promise<string> {
  const { getSessionCoupleId } = await import("./session");
  const id = await getSessionCoupleId();
  if (!id) throw new Error("No session");
  return id;
}

export async function islandAct(role: User, action: string, data: Record<string, unknown>) {
  const text = (k: string) => (typeof data[k] === "string" ? (data[k] as string).trim() : "");

  switch (action) {
    case "profile": {
      const name = text("name");
      if (!name || name.length > 20) throw new IslandError("Names can be 1 to 20 letters.");
      if (!SPECIES.includes(text("species")) || !COLORS.includes(text("color"))) {
        throw new IslandError("Pick one of the characters shown.");
      }
      await prisma.islandPlayer.updateMany({
        where: { role }, data: { name, species: text("species"), color: text("color") },
      });
      return;
    }

    case "buy":
      return scopedTransaction(async (tx, coupleId) => {
        const item = ITEMS.find((i) => i.id === data.item);
        if (!item) throw new IslandError("That is not in the shop.");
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
      await prisma.islandPlayer.updateMany({
        where: { role, shellsDay: today, NOT: { shells: { has: n as number } } },
        data: { shells: { push: n as number }, pearls: { increment: 2 } },
      });
      return;
    }

    case "mail": {
      const kind = text("kind"), body = text("body").slice(0, 280);
      if (kind !== "note" && kind !== "hug") throw new IslandError("Unknown kind of mail.");
      if (kind === "note" && !body) throw new IslandError("Write something first.");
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
      throw new IslandError("Unknown action.");
  }
}

/** A note or a hug reaches the other phone — but never before the reveal. */
async function tellPartner(role: User, partner: User, kind: string, body: string) {
  if (!(await islandOpenTo("Wife"))) return;
  const from = await prisma.islandPlayer.findFirst({ where: { role }, select: { name: true } });
  const name = from?.name ?? "Your partner";
  await pushAndReport([partner], {
    title: kind === "hug" ? `🤗 ${name} sent you a hug` : `💌 A note from ${name}`,
    body: kind === "hug" ? "It's waiting on your island." : body,
    url: `${process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000"}/island`,
  });
}
