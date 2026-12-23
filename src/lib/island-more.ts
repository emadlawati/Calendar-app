import type { Prisma } from "@prisma/client";
import { randomUUID } from "crypto";
import prisma, { scopedTransaction } from "./prisma";
import { formatHijri } from "./hijri";
import type { User } from "./types";
import { IslandError, muscatDay, ownCouple, sideOf } from "./island-base";
import {
  CAKES, FEAST, FILAMENT, FOODS, FRAMES, GRILL, HABITS, HOME_SHELF, MAX_BOOKS, MAX_PRINTS, PARTY_COLORS, PIT_HOURS,
  plantStage, PRINTS, SHELLS, SOUVENIRS, SURPRISE_DAYS,
} from "../../island/src/catalog.js";
import { ahead, between, celebrating, isEid, isMeal, plus } from "../../island/src/year.js";

/**
 * The calendar as the island sees it, and everything kept on the island that
 * is neither a rule of the quests nor of the farm: the album, the hobby room,
 * the little habits and the birthday surprises.
 *
 * Nothing in here writes to a calendar table. The page adds plans and wishes
 * through the same routes the calendar's own pages use.
 */

type Print = { id: string; design: string; color: string; home: boolean; by: string | null };
type Book = { id: string; title: string; by: string | null; at: string };
type Surprise = { by: string; cake: string; colors: string; letter: string };
type Extras = {
  album: Record<string, string>; prints: Print[]; books: Book[]; frames: string[];
  pit: { at: string; by: string | null } | null; eidiya: Record<string, string[]>; surprises: Record<string, Surprise>;
};
type Habits = { chosen: string[]; plants: Record<string, { days: number; last: string | null }> };
type Party = { id: string; title: string; start: string; who?: string; days?: number };

const NOTHING: Extras = { album: {}, prints: [], books: [], frames: [], pit: null, eidiya: {}, surprises: {} };
const readExtras = (json: unknown): Extras => ({ ...structuredClone(NOTHING), ...(json as Partial<Extras>) });
const readHabits = (json: unknown): Habits => ({ chosen: [], plants: {}, ...(json as Partial<Habits>) });
const has = (o: object, k: string) => Object.hasOwn(o, k);

/** What both may see in every reply. Surprises never leave from here. */
export function sharedExtras(json: unknown) {
  const { album, prints, books, frames, pit, eidiya } = readExtras(json);
  return { album, prints, books, frames, eidiya, pit: pit && { by: pit.by, ready: Date.now() - new Date(pit.at).getTime() >= PIT_HOURS * 36e5 } };
}

/** My own record in full; of the other's, only how tall each plant stands. */
export function gardens(role: User, rows: { role: string; habits: unknown }[]) {
  const mine = readHabits(rows.find((r) => r.role === role)?.habits), theirs = readHabits(rows.find((r) => r.role !== role)?.habits);
  const heights = (h: Habits) => h.chosen.map((id) => plantStage(h.plants[id]?.days ?? 0));
  const today = muscatDay();
  return {
    mine: mine.chosen.map((id) => ({ id, stage: plantStage(mine.plants[id]?.days ?? 0), today: mine.plants[id]?.last === today })),
    theirs: heights(theirs),
  };
}

/** Change the shared extras with the row locked, so two phones cannot lose each other's change. */
async function keep<T>(change: (e: Extras, tx: Prisma.TransactionClient, coupleId: string) => T | Promise<T>): Promise<T> {
  return scopedTransaction(async (tx, coupleId) => {
    await tx.$queryRaw`SELECT 1 FROM "IslandState" WHERE "coupleId" = ${coupleId} FOR UPDATE`;
    const extras = readExtras((await tx.islandState.findUniqueOrThrow({ where: { coupleId } })).extras);
    const out = await change(extras, tx, coupleId);
    await tx.islandState.update({ where: { coupleId }, data: { extras: extras as unknown as Prisma.InputJsonObject } });
    return out;
  });
}
/** Something for the album. The first time counts; after that it is simply there. */
export const collect = (id: string) => keep((e) => { e.album[id] ??= muscatDay(); });

/** The day it is, or on a test computer the day being tried out. */
const dayFrom = (asked: unknown) =>
  process.env.ISLAND_TEST === "1" && typeof asked === "string" && /^\d{4}-\d\d-\d\d$/.test(asked) ? asked : muscatDay();

/** Whose birthday is when, the anniversary, and how this family counts Hijri days. */
async function familyYear() {
  const id = await ownCouple();
  const [couple, special, players] = await Promise.all([
    prisma.couple.findUniqueOrThrow({
      where: { id }, select: { hijriOffset: true, timezone: true, startDate: true, users: { select: { id: true, role: true, kind: true, name: true, birthday: true } } },
    }),
    prisma.specialDate.findMany({ select: { title: true, date: true, type: true, kind: true } }),
    prisma.islandPlayer.findMany({ select: { role: true, name: true } }),
  ]);
  const loved = special.find((s) => s.kind === "anniversary" && s.type === "annual")?.date ?? couple.startDate;
  let kid = 0;
  return {
    couple, special,
    o: {
      offset: couple.hijriOffset, anniversary: loved.toISOString().slice(5, 10),
      birthdays: couple.users.filter((u) => u.birthday).map((u) => ({
        who: sideOf(u.role) ?? (kid++ ? `kid${kid}` : "kid"), on: u.birthday as string,
        name: players.find((p) => u.role && p.role === u.role)?.name || u.name,
      })),
    },
  };
}

const photosIn = (json: string | null): string[] => {
  try {
    const l: unknown = JSON.parse(json ?? "[]");
    return Array.isArray(l) ? l.filter((s): s is string => typeof s === "string" && s.startsWith("/api/photos/")) : [];
  } catch { return []; }
};
/** Titles in the calendar may begin with an emoji. The island has its own pictures. */
const plain = (title: string) => title.replace(/^[\p{Extended_Pictographic}\p{Emoji_Modifier}\uFE0F\u200D\s]+/u, "") || title;

/** The calendar, brought over: plans, special days, photos, wishes, and what is being celebrated. */
export async function islandAlmanac(role: User, data: Record<string, unknown>) {
  const today = dayFrom(data.day), me = sideOf(role)!;
  const month = typeof data.month === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(data.month) ? data.month : today.slice(0, 7);
  // The whole grid of that month, and always the next few weeks as well.
  const from = plus(`${month}-01`, -7), to = plus(`${month}-01`, 44), soon = plus(today, 45);
  const span = (a: string, b: string) => {
    const gte = new Date(`${plus(a, -1)}T00:00:00Z`), lte = new Date(`${plus(b, 1)}T23:59:59Z`);
    return [{ date: { gte, lte } }, { date: { lte }, endDate: { gte } }];
  };
  const [{ couple, special, o }, events, memories, highlights, wishes, state] = await Promise.all([
    familyYear(),
    prisma.calendarEvent.findMany({
      where: { archived: false, OR: [...span(from, to), ...span(today, soon)] },
      select: { id: true, title: true, notes: true, date: true, endDate: true, time: true, endTime: true, allDay: true, category: true, personTag: true, createdBy: true, status: true, seriesId: true },
      orderBy: [{ date: "asc" }, { time: "asc" }], take: 400,
    }),
    prisma.memory.findMany({ where: { photos: { not: null } }, select: { photos: true, event: { select: { title: true, date: true } } }, orderBy: { createdAt: "desc" }, take: 80 }),
    prisma.dailyHighlight.findMany({ where: { photos: { not: null } }, select: { photos: true, note: true, date: true }, orderBy: { date: "desc" }, take: 80 }),
    prisma.bucketItem.findMany({ select: { id: true, title: true, completed: true }, orderBy: { createdAt: "asc" }, take: 200 }),
    prisma.islandState.findFirstOrThrow({ select: { extras: true } }),
  ]);

  const now: Party[] = celebrating(today, o), coming: Party[] = ahead(today, o, 370);
  const surprises = readExtras(state.extras).surprises, keyOf = (e: Party) => `${e.who}-${e.start.slice(0, 4)}`;
  // Someone's own birthday is never mentioned to them as something to prepare.
  const toPrepare = [...now, ...coming.filter((e) => e.days! <= SURPRISE_DAYS)].find((e) => e.id === "birthday" && e.who !== me);
  const partyOf = now.find((e) => e.id === "birthday"), gift = partyOf && surprises[keyOf(partyOf)];

  const day = (d: Date) => muscatDay(d);
  const plans = events.map((e) => ({
    id: e.id, title: plain(e.title), notes: e.notes, from: day(e.date), to: e.endDate ? day(e.endDate) : day(e.date),
    time: e.allDay ? null : e.time || null, end: e.allDay ? null : e.endTime, tag: e.personTag, category: e.category,
    by: sideOf(e.createdBy), waiting: e.status === "pending", repeats: !!e.seriesId,
  }));
  const next = (d: Date) => {
    const mmdd = d.toISOString().slice(5, 10), thisYear = `${today.slice(0, 4)}-${mmdd}`;
    return thisYear >= today ? thisYear : `${+today.slice(0, 4) + 1}-${mmdd}`;
  };
  const own = special.map((s) => ({ title: plain(s.title), kind: s.kind, on: s.type === "annual" ? next(s.date) : day(s.date) }));
  const known = (e: Party) => (e.id === "birthday" || e.id === "anniversary") && own.some((s) => s.on === e.start);
  const specials = [...own, ...coming.filter((e) => !known(e)).map((e) => ({ title: e.title, kind: e.id, on: e.start }))]
    .map((s) => ({ ...s, days: between(today, s.on) })).filter((s) => s.days >= 0).sort((a, b) => a.days - b.days).slice(0, 14);
  const seen = new Set<string>();
  const photos = [
    ...memories.flatMap((m) => photosIn(m.photos).map((src) => ({ src, title: plain(m.event.title), day: day(m.event.date) }))),
    ...highlights.flatMap((h) => photosIn(h.photos).map((src) => ({ src, title: (h.note ?? "").slice(0, 80), day: h.date }))),
  ].filter((p) => !seen.has(p.src) && seen.add(p.src)).sort((a, b) => (a.day < b.day ? 1 : -1)).slice(0, 120);

  return {
    kidTag: couple.users.find((u) => u.kind === "child")?.id ?? null,
    today, month, hijri: formatHijri(new Date(`${today}T12:00:00Z`), { offset: couple.hijriOffset, timeZone: "UTC", year: true }),
    now, events: plans, specials, photos, wishes,
    tonight: plans.find((e) => e.from <= today && e.to >= today && isMeal(e.title)) ?? null,
    prepare: toPrepare ? { who: toPrepare.who, name: o.birthdays.find((b) => b.who === toPrepare.who)?.name, start: toPrepare.start, days: toPrepare.days ?? 0, ready: surprises[keyOf(toPrepare)] ?? null } : null,
    party: partyOf ? { who: partyOf.who, name: o.birthdays.find((b) => b.who === partyOf.who)?.name, ...(gift ?? { by: null, cake: "strawberry", colors: "rose", letter: "" }) } : null,
  };
}

/** Returns false for anything it does not know, so the caller can refuse. */
export async function moreAct(role: User, action: string, data: Record<string, unknown>): Promise<boolean> {
  const text = (k: string) => (typeof data[k] === "string" ? (data[k] as string).trim() : "");
  const me = sideOf(role)!, today = dayFrom(data.day);
  const pick = (k: string, from: object) => { const v = text(k); if (!has(from, v)) throw new IslandError("Pick one of the choices shown."); return v; };

  switch (action) {
    // Drinks and dishes, the first time they have each one.
    case "taste": {
      const id = text("id"), menu = { latte: 1, v60: 1, matcha: 1, karak: 1, ...FOODS, ...GRILL, ...FEAST };
      if (!has(menu, id) || id === "shuwa") throw new IslandError("That is not on the menu.");
      await collect(id); return true;
    }

    case "souvenir": {
      const id = pick("id", SOUVENIRS);
      await keep((e) => {
        if (e.album[id]) throw new IslandError("That one is already on your shelf.");
        if (Object.keys(SOUVENIRS).some((s) => e.album[s] === today)) throw new IslandError("One a day. The stall will be here tomorrow.");
        e.album[id] = today;
      });
      return true;
    }

    case "print": {
      const design = pick("design", PRINTS), color = pick("color", FILAMENT);
      await keep((e) => {
        if (e.prints.length >= MAX_PRINTS) throw new IslandError("The shelves are full. Take one down first.");
        e.prints.push({ id: randomUUID().slice(0, 8), design, color, by: me, home: e.prints.filter((p) => p.home).length < HOME_SHELF });
      });
      return true;
    }
    case "print-move":
      await keep((e) => {
        const p = e.prints.find((q) => q.id === data.id); if (!p) throw new IslandError("That is not there any more.");
        if (!p.home && e.prints.filter((q) => q.home).length >= HOME_SHELF) throw new IslandError("The shelf at home is full. Take one down first.");
        p.home = !p.home;
      });
      return true;
    case "print-drop": await keep((e) => { e.prints = e.prints.filter((p) => p.id !== data.id); }); return true;

    case "book-add": {
      const title = text("title").slice(0, 120); if (!title) throw new IslandError("What was it called?");
      await keep((e) => {
        if (e.books.length >= MAX_BOOKS) throw new IslandError("The bookshelf is full.");
        e.books.push({ id: randomUUID().slice(0, 8), title, by: me, at: today });
      });
      return true;
    }
    case "book-drop": await keep((e) => { e.books = e.books.filter((b) => b.id !== data.id); }); return true;

    // Which photo hangs in which frame. It has to be one of this family's own.
    case "frame": {
      const n = data.n, src = text("src");
      if (!Number.isInteger(n) || (n as number) < 0 || (n as number) >= FRAMES) throw new IslandError("Pick one of the frames.");
      if (!src.startsWith("/api/photos/")) throw new IslandError("Pick one of your photos.");
      const [a, b] = await Promise.all([
        prisma.memory.findMany({ where: { photos: { contains: src } }, select: { photos: true } }),
        prisma.dailyHighlight.findMany({ where: { photos: { contains: src } }, select: { photos: true } }),
      ]);
      if (![...a, ...b].some((r) => photosIn(r.photos).includes(src))) throw new IslandError("Pick one of your photos.");
      await keep((e) => { e.frames = Array.from({ length: FRAMES }, (_, i) => (i === n ? src : e.frames[i] ?? "")); });
      return true;
    }

    // Lamb goes in at Eid and comes out when it has had its hours, whenever that is.
    case "pit": {
      const eid = isEid(celebrating(today, (await familyYear()).o));
      await keep((e) => {
        if (!e.pit) {
          if (!eid) throw new IslandError("The pit is opened at Eid.");
          e.pit = { at: new Date().toISOString(), by: me }; return;
        }
        if (Date.now() - new Date(e.pit.at).getTime() < PIT_HOURS * 36e5) throw new IslandError("Still cooking slowly under the sand.");
        e.pit = null; e.album.shuwa ??= today;
      });
      return true;
    }

    // From each of them to the little one, once each Eid. New clothes for the family come with it.
    case "eidiya": {
      const eid = isEid(celebrating(today, (await familyYear()).o));
      if (!eid) throw new IslandError("Eidiya is for Eid.");
      await keep(async (e, tx, coupleId) => {
        const key = `${eid.id}-${eid.start}`, given = e.eidiya[key] ?? [];
        if (given.includes(me)) throw new IslandError("You already gave hers. She remembers.");
        e.eidiya = { [key]: [...given, me] }; // only the latest Eid matters
        await tx.islandOwned.createMany({ skipDuplicates: true, data: ["eidrose", "eidwhite"].map((item) => ({ coupleId, role, item })) });
      });
      return true;
    }

    case "surprise": {
      const who = text("who"), cake = pick("cake", CAKES), colors = pick("colors", PARTY_COLORS), letter = text("letter").slice(0, 600);
      const { o } = await familyYear();
      const party: Party | undefined = [...celebrating(today, o), ...ahead(today, o, SURPRISE_DAYS)].find((e: Party) => e.id === "birthday" && e.who === who);
      if (!party || who === me) throw new IslandError("There is no surprise to prepare just now.");
      await keep((e) => { e.surprises = { ...e.surprises, [`${who}-${party.start.slice(0, 4)}`]: { by: me, cake, colors, letter } }; });
      return true;
    }

    // Which habits have a plant. Taking one away keeps its days, in case it comes back.
    case "habits": {
      const chosen = Array.isArray(data.chosen) ? Object.keys(HABITS).filter((h) => (data.chosen as unknown[]).includes(h)) : [];
      await tendHabits(role, (h) => { h.chosen = [...h.chosen.filter((c) => chosen.includes(c)), ...chosen.filter((c) => !h.chosen.includes(c))]; });
      return true;
    }
    // Once a day each, and a slip of the finger can be taken back the same day.
    case "habit": {
      const id = pick("id", HABITS);
      await tendHabits(role, (h) => {
        const p = (h.plants[id] ??= { days: 0, last: null });
        if (p.last === today) { p.days = Math.max(0, p.days - 1); p.last = null; } else { p.days++; p.last = today; }
      });
      return true;
    }
    default: return false;
  }
}

async function tendHabits(role: User, change: (h: Habits) => void) {
  await scopedTransaction(async (tx, coupleId) => {
    await tx.$queryRaw`SELECT 1 FROM "IslandPlayer" WHERE "coupleId" = ${coupleId} AND "role" = ${role} FOR UPDATE`;
    const key = { coupleId_role: { coupleId, role } };
    const habits = readHabits((await tx.islandPlayer.findUniqueOrThrow({ where: key })).habits);
    change(habits);
    await tx.islandPlayer.update({ where: key, data: { habits: habits as unknown as Prisma.InputJsonObject } });
  });
}

/** Which shell the tide left at this spot today: the same for both of them. */
export function shellKind(n: number, day = muscatDay()) {
  const ids = Object.keys(SHELLS); let h = 7 + n * 131;
  for (const c of day) h = (h * 33 + c.charCodeAt(0)) >>> 0;
  return ids[(h ^ (h >>> 11)) % ids.length];
}
