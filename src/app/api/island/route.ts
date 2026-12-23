import { NextResponse } from "next/server";
export const dynamic = "force-dynamic";
import { getCurrentUser } from "@/lib/auth";
import { IslandError, islandAct, islandOpenTo, islandState } from "@/lib/island";

/** One endpoint: do something (or nothing), then hand back the whole island. */
export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!(await islandOpenTo(user))) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const body = await request.json().catch(() => ({}));
    if (body.action && body.action !== "state") {
      const data = body.data && typeof body.data === "object" ? body.data : {};
      await islandAct(user, String(body.action), data);
    }
    return NextResponse.json(await islandState(user));
  } catch (error) {
    if (error instanceof IslandError) return NextResponse.json({ error: error.message }, { status: 400 });
    console.error("Island error:", error);
    return NextResponse.json({ error: "The island is resting. Try again in a moment." }, { status: 500 });
  }
}
