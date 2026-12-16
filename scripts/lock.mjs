// Password-protects a whole event page (casual gate, not strong security).
// Usage: node scripts/lock.mjs <event-slug> "<password>"   e.g. node scripts/lock.mjs ambient-sleepover Tommy
// Re-run it after editing the event's content so the encrypted copy matches. The password is not case-sensitive.
import { pbkdf2Sync, randomBytes, createCipheriv } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { execSync } from "node:child_process";
const [slug, pw] = process.argv.slice(2);
if (!slug || !pw) { console.error('usage: node scripts/lock.mjs <event-slug> "<password>"'); process.exit(1); }
const md = `src/events/${slug}.md`, out = `_site/events/${slug}/index.html`;
const orig = readFileSync(md, "utf8");
const strip = (t) => t.replace(/^locked:.*\n/m, "");
try {
  writeFileSync(md, strip(orig));                       // build the page unlocked
  execSync("npm run build", { stdio: "ignore" });
  const page = readFileSync(out, "utf8");
  const html = page.split("<!--vault-->")[1]?.split("<!--/vault-->")[0]?.trim();
  if (!html) throw new Error("vault markers not found");
  const salt = randomBytes(16), iv = randomBytes(12);
  const key = pbkdf2Sync(pw.trim().toLowerCase(), salt, 200000, 32, "sha256");
  const c = createCipheriv("aes-256-gcm", key, iv);
  const ct = Buffer.concat([c.update(JSON.stringify({ html }), "utf8"), c.final(), c.getAuthTag()]);
  const b = (x) => x.toString("base64url");
  const blob = `1.${b(salt)}.${b(iv)}.${b(ct)}`;
  writeFileSync(md, strip(orig).replace(/^date:.*\n/m, (m) => m + `locked: ${blob}\n`));
  execSync("npm run build", { stdio: "ignore" });
  console.log(`locked ${slug} (${blob.length} chars)`);
} catch (e) { writeFileSync(md, orig); throw e; }
