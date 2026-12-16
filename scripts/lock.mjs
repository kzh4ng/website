// Encrypts an event's private details so they can sit in a public repo.
// Usage: node scripts/lock.mjs "<password>" '{"when":"Fri 2026-12-18, 7:30 PM","where":"318"}'
// Paste the printed line into the event's front matter as `locked:` (and delete its plain `time:` / `location:`).
// The password is not case-sensitive. This is a casual gate, not strong security.
import { pbkdf2Sync, randomBytes, createCipheriv } from "node:crypto";
const [pw, json] = process.argv.slice(2);
if (!pw || !json) { console.error('usage: node scripts/lock.mjs "<password>" \'{"when":"...","where":"..."}\''); process.exit(1); }
JSON.parse(json); // must be valid JSON
const salt = randomBytes(16), iv = randomBytes(12);
const key = pbkdf2Sync(pw.trim().toLowerCase(), salt, 200000, 32, "sha256");
const c = createCipheriv("aes-256-gcm", key, iv);
const ct = Buffer.concat([c.update(json, "utf8"), c.final(), c.getAuthTag()]);
const b = (x) => x.toString("base64url");
console.log(`1.${b(salt)}.${b(iv)}.${b(ct)}`);
