// Unlocks private event details (date/place) that are encrypted in the page with AES-GCM.
(() => {
  const box = document.querySelector("[data-locked]");
  const form = document.querySelector("form.unlock");
  if (!box || !form || !(window.crypto && crypto.subtle)) return;
  const msg = form.querySelector(".unlock-msg"), input = form.querySelector("input");
  const bytes = (s) => { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; return Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); };
  const open = async (pw) => {
    const [, s, i, c] = box.dataset.locked.split(".");
    const km = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw.trim().toLowerCase()), "PBKDF2", false, ["deriveKey"]);
    const key = await crypto.subtle.deriveKey({ name: "PBKDF2", salt: bytes(s), iterations: 200000, hash: "SHA-256" }, km, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
    return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes(i) }, key, bytes(c))));
  };
  const reveal = (d) => {
    box.querySelectorAll("[data-slot]").forEach((el) => { if (d[el.dataset.slot]) el.textContent = d[el.dataset.slot]; });
    form.hidden = true;
  };
  const key = "unlock:" + location.pathname;
  const tryPw = async (pw, quiet) => {
    try { reveal(await open(pw)); try { localStorage.setItem(key, pw); } catch (e) {} return true; }
    catch (e) { if (!quiet) msg.textContent = "That's not it."; return false; }
  };
  form.addEventListener("submit", async (e) => {
    e.preventDefault(); msg.textContent = "Checking…";
    if (await tryPw(input.value)) msg.textContent = "";
  });
  let saved = null; try { saved = localStorage.getItem(key); } catch (e) {}
  if (saved) tryPw(saved, true).then((ok) => { if (!ok) try { localStorage.removeItem(key); } catch (e) {} });
})();
