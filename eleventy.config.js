// Eleventy build config. Source lives in src/, output goes to _site/ (deployed by GitHub Pages).
export default function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });
  eleventyConfig.addPassthroughCopy({ "src/CNAME": "CNAME" });

  // Posts/events with `draft: true` are hidden from the build unless INCLUDE_DRAFTS=1
  // (npm run start sets it, so you can preview drafts locally).
  eleventyConfig.addPreprocessor("drafts", "*", (data) => {
    if (data.draft && !process.env.INCLUDE_DRAFTS) return false;
  });

  // Dates are written as YYYY-MM-DD in content and shown the same way everywhere (no timezone shifts).
  const iso = (d) => new Date(d).toISOString().slice(0, 10);
  eleventyConfig.addFilter("weekday", (d) => new Date(d).toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" }));
  eleventyConfig.addFilter("prettyDate", iso);
  eleventyConfig.addFilter("longDate", iso);
  eleventyConfig.addFilter("isoDate", (d) => new Date(d).toISOString().slice(0, 10));

  // "Today" in Pittsburgh, as YYYY-MM-DD, so events flip from upcoming to past at the right time.
  const today = () =>
    new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());
  const day = (d) => new Date(d).toISOString().slice(0, 10);
  eleventyConfig.addFilter("upcoming", (events) =>
    events.filter((e) => day(e.data.date) >= today()).sort((a, b) => a.data.date - b.data.date));
  eleventyConfig.addFilter("past", (events) =>
    events.filter((e) => day(e.data.date) < today()).sort((a, b) => b.data.date - a.data.date));
  // Split text on blank lines so descriptions can have multiple paragraphs.
  eleventyConfig.addFilter("paragraphs", (t) => String(t || "").split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean));
  // First sentence of a text (used for short previews in lists).
  eleventyConfig.addFilter("firstSentence", (t) => {
    const text = String(t || "").trim().replace(/\s+/g, " ");
    const m = text.match(/^.*?[.!?](?=\s|$)/);
    return m ? m[0] : text;
  });
  eleventyConfig.addFilter("limit", (arr, n) => arr.slice(0, n));

  eleventyConfig.addCollection("posts", (api) =>
    api.getFilteredByGlob("src/posts/*.md").sort((a, b) => b.date - a.date));
  eleventyConfig.addCollection("tracks", (api) =>
    api.getFilteredByGlob("src/tracks/*.md").sort((a, b) => b.date - a.date));
  // `unlisted: true` events still get their own page, but are left out of every list.
  eleventyConfig.addCollection("events", (api) => api.getFilteredByGlob("src/events/*.md").filter((e) => !e.data.unlisted));

  return {
    dir: { input: "src", output: "_site", includes: "_includes" },
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
  };
}
