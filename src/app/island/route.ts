import { readFile } from "fs/promises";
import path from "path";
import { notFound } from "next/navigation";
export const dynamic = "force-dynamic";
import { getCurrentUser } from "@/lib/auth";
import { islandOpenTo } from "@/lib/island";

/**
 * The island is its own small site, built by Vite from /island, so it shares
 * none of the calendar's layout, styles or providers. This only decides who
 * may have it. next.config.ts makes sure the file is deployed alongside.
 */
export async function GET() {
  const user = await getCurrentUser();
  if (!user || !(await islandOpenTo(user))) notFound();
  const html = await readFile(path.join(process.cwd(), "island", "dist", "index.html"), "utf8");
  return new Response(html, {
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "private, no-store" },
  });
}
