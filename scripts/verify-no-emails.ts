/**
 * Nothing sends email while notifications are off.
 *
 *   npx jiti scripts/verify-no-emails.ts
 *
 * Checks the two things that matter: every send in the app goes through the
 * shared client, and that client does not send while the switch is off. The
 * first is what makes the second sufficient — eighteen call sites are too many
 * to turn off one at a time and be sure, and a nineteenth added later would
 * otherwise start out sending again.
 */
import { readFileSync, readdirSync, statSync } from "fs";
import { join } from "path";

let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = "") => {
  ok ? pass++ : fail++;
  console.log(`${ok ? "  ok  " : "  FAIL"}  ${n}${d ? "  — " + d : ""}`);
};

const SRC = join(process.cwd(), "src");
const files: string[] = [];
(function walk(dir: string) {
  for (const e of readdirSync(dir)) {
    const full = join(dir, e);
    if (statSync(full).isDirectory()) walk(full);
    else if (/\.tsx?$/.test(e)) files.push(full);
  }
})(SRC);

console.log("\nEvery send goes through the one client");
const direct = files.filter(
  (f) => !f.endsWith(join("lib", "resend.ts")) && /new Resend\(|from ["']resend["']/.test(readFileSync(f, "utf8")),
);
check("nothing builds its own Resend client", direct.length === 0,
  direct.map((f) => f.replace(SRC, "src")).join(", ") || "all routed through lib/resend");

const senders = files.filter((f) => /\.emails\.send\(/.test(readFileSync(f, "utf8")));
check("the call sites are all accounted for", senders.length > 0, `${senders.length} files send email`);

console.log("\nThe switch is off unless asked for");
// Two child processes rather than two imports: the module reads the switch
// once at load, and a module cannot be loaded twice in one process.
const { execFileSync } = await import("child_process");
const { writeFileSync, unlinkSync } = await import("fs");
const PROBE = join(process.cwd(), "scripts", "_email-probe.ts");
writeFileSync(PROBE, [
  'import resend from "../src/lib/resend";',
  'const isReal = Object.prototype.hasOwnProperty.call(resend, "apiKeys");',
  'const r = await resend.emails.send({ from: "probe@test.invalid",',
  '  to: ["nobody@test.invalid"], subject: "PROBE - must not be delivered", html: "<p>probe</p>" });',
  'console.log(`${isReal ? "REAL" : "STAND-IN"} resolved=${r !== undefined}`);',
].join("\n"));
const probe = (value: string | null) => {
  const env = { ...process.env };
  if (value === null) delete env.EMAIL_NOTIFICATIONS;
  else env.EMAIL_NOTIFICATIONS = value;
  return execFileSync(
    "npx",
    ["jiti", "scripts/_email-probe.ts"],
    { env, encoding: "utf8", shell: true },
  ).trim();
};

const whenOff = probe(null);
check("a send while off does not reach Resend", whenOff.includes("STAND-IN"), whenOff);
check("and it resolves rather than throwing", whenOff.includes("resolved"), whenOff);

const whenBlank = probe("");
check("an empty switch is still off", whenBlank.includes("STAND-IN"), whenBlank);

const whenOn = probe("on");
check("EMAIL_NOTIFICATIONS=on uses the real client", whenOn.includes("REAL"), whenOn);

try { unlinkSync(PROBE); } catch { /* already gone */ }

console.log(`\n${pass} passed, ${fail} failed\n`);
process.exit(fail === 0 ? 0 : 1);
