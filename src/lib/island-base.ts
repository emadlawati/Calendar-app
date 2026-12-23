import type { User } from "./types";

/** Something the player can read and act on, as opposed to a fault. */
export class IslandError extends Error {}

/** The page knows the two players as a and b. */
export const sideOf = (role: string | null) => (role === "Husband" ? "a" : role === "Wife" ? "b" : null);
export const other = (role: User): User => (role === "Wife" ? "Husband" : "Wife");
export const muscatDay = (d = new Date()) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Muscat" });

/** CoupleUser is not a scoped model, so its family has to be named. */
export async function ownCouple(): Promise<string> {
  const { getSessionCoupleId } = await import("./session");
  const id = await getSessionCoupleId();
  if (!id) throw new Error("No session");
  return id;
}
