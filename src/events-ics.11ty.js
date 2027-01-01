// Calendar subscription feed at /events.ics, rebuilt from src/events on every deploy.
const ZONE = "America/New_York";
const HOUR = 3600e3;

// Minutes after midnight for the start and end in free text like "Doors 7:30 PM, music 8:00 PM".
function parseTimes(text = "") {
  const found = [...String(text).matchAll(/\b(\d{1,2})(?::(\d{2}))?\s*([ap])?\.?(m\b)?\.?/gi)]
    .filter((m) => m[2] || m[3] || /^\s*[–—-]/.test(String(text).slice(m.index + m[0].length)))
    .map((m) => ({ h: Number(m[1]) % 12, min: Number(m[2] || 0), half: m[3]?.toLowerCase() }));
  if (!found.length || !found.some((t) => t.half)) return null;
  const minutes = (t, half) => (t.h + (half === "p" ? 12 : 0)) * 60 + t.min;
  const first = found[0], last = found[found.length - 1];
  const lastHalf = last.half || first.half;
  let start = minutes(first, first.half || lastHalf);
  let end = minutes(last, lastHalf);
  if (!first.half && start > end) start = minutes(first, lastHalf === "p" ? "a" : "p"); // "11–1 PM"
  const isRange = found.length > 1 && /\d\s*([ap]\.?m\.?)?\s*[–—-]\s*\d/i.test(text);
  if (!isRange) end += 120; // no end time given: assume two hours after the last time listed
  else if (end <= start) end += 24 * 60; // runs past midnight
  return { start, end };
}

// A Pittsburgh wall-clock time as a UTC Date.
function fromLocal(day, minutes) {
  const guess = Date.parse(day + "T00:00:00Z") + minutes * 60e3;
  const offset = (ms) => {
    const name = new Intl.DateTimeFormat("en-US", { timeZone: ZONE, timeZoneName: "longOffset" })
      .formatToParts(ms).find((p) => p.type === "timeZoneName").value;
    const [, sign, h, m] = name.match(/([+-])(\d\d):(\d\d)/);
    return (sign === "-" ? -1 : 1) * (Number(h) * HOUR + Number(m) * 60e3);
  };
  return new Date(guess - offset(guess - offset(guess)));
}

const stamp = (d) => d.toISOString().replace(/[-:]|\.\d{3}/g, "");
const dayStamp = (ms) => new Date(ms).toISOString().slice(0, 10).replace(/-/g, "");
const escape = (s) => String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

// Calendar lines may be at most 75 bytes; longer ones continue on lines starting with a space.
function fold(line) {
  let out = "", size = 0;
  for (const ch of line) {
    const n = Buffer.byteLength(ch);
    if (size + n > 75) { out += "\r\n "; size = 1; }
    out += ch; size += n;
  }
  return out;
}

export default class {
  data() {
    return { permalink: "/events.ics", eleventyExcludeFromCollections: true };
  }

  render({ collections, site }) {
    const now = stamp(new Date());
    const events = collections.events.flatMap((e) => {
      const { title, date, time, location, locked } = e.data;
      const day = new Date(date).toISOString().slice(0, 10);
      const url = site.url + e.url;
      const times = locked ? null : parseTimes(time); // private pages share only title and date
      const when = times
        ? [`DTSTART:${stamp(fromLocal(day, times.start))}`, `DTEND:${stamp(fromLocal(day, times.end))}`]
        : [`DTSTART;VALUE=DATE:${dayStamp(Date.parse(day))}`, `DTEND;VALUE=DATE:${dayStamp(Date.parse(day) + 24 * HOUR)}`];
      const description = [!locked && time, `Details: ${url}`].filter(Boolean).join("\n");
      return [
        "BEGIN:VEVENT",
        `UID:${e.page.fileSlug}@kevin-zhang.com`,
        `DTSTAMP:${now}`,
        ...when,
        `SUMMARY:${escape(title)}`,
        ...(location && !locked ? [`LOCATION:${escape(location)}`] : []),
        `DESCRIPTION:${escape(description)}`,
        `URL:${url}`,
        "END:VEVENT",
      ];
    });
    return [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//kevin-zhang.com//Events//EN",
      `X-WR-CALNAME:${escape(site.title + " events")}`,
      "REFRESH-INTERVAL;VALUE=DURATION:PT12H",
      "X-PUBLISHED-TTL:PT12H",
      ...events,
      "END:VCALENDAR",
    ].map(fold).join("\r\n") + "\r\n";
  }
}
