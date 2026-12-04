/* VoiceBox 4-step submission flow (shared by complaint.html and suggestion.html).
   Backend calls are the same as before: Storage upload -> submissions.insert -> thank-you.html */
(function () {
  const cfg = window.VB_FLOW; // { type, label, prefix }
  const MAX_LEN = 1000, MAX_PHOTOS = 5, MAX_BYTES = 5 * 1024 * 1024;
  const OK_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
  const CATS = [
    { id: "Inside the Classroom", sub: "Classroom conditions and environment", ico: "M12 3 1 9l11 6 9-4.91V17h2V9L12 3zM5 13.18v4L12 21l7-3.82v-4L12 17l-7-3.82z" },
    { id: "Academic Concerns", sub: "Academic matters, learning and teaching", ico: "M18 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2zM6 4h5v8l-2.5-1.5L6 12V4z" },
    { id: "Others", sub: "Anything that does not fit the other categories", ico: "M6 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm12 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm-6 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4z" }
  ];
  const KEY = "voicebox_flow_" + cfg.type;
  const $ = (id) => document.getElementById(id);
  const st = { step: 1, category: "", name: "", email: "", details: "", photos: [], submitting: false, loggedIn: false };
  const isEmail = (e) => e === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

  function save() { try { sessionStorage.setItem(KEY, JSON.stringify({ category: st.category, name: st.name, email: st.email, details: st.details })); } catch (e) {} }
  function load() { try { const d = JSON.parse(sessionStorage.getItem(KEY) || "null"); if (d) Object.assign(st, { category: CATS.some(c => c.id === d.category) ? d.category : "", name: d.name || "", email: d.email || "", details: (d.details || "").slice(0, MAX_LEN) }); } catch (e) {} }
  function deviceId() { let d = localStorage.getItem("voicebox_device_id"); if (!d) { d = crypto.randomUUID(); localStorage.setItem("voicebox_device_id", d); } return d; }

  /* ---------- Step 1 ---------- */
  function buildCats() {
    $("catList").innerHTML = CATS.map(c => `<button type="button" class="cat-card" role="radio" aria-checked="false" data-cat="${c.id}"><span class="ci"><svg viewBox="0 0 24 24"><path d="${c.ico}"/></svg></span><span><b>${c.id}</b><small>${c.sub}</small></span><span class="tick"></span></button>`).join("");
    $("catList").addEventListener("click", (e) => { const b = e.target.closest(".cat-card"); if (!b) return; st.category = b.dataset.cat; $("catErr").style.display = "none"; paintCats(); save(); });
  }
  function paintCats() { document.querySelectorAll(".cat-card").forEach(b => b.setAttribute("aria-checked", String(b.dataset.cat === st.category))); $("selCat").textContent = st.category || "—"; }

  /* ---------- Step 3 photos ---------- */
  function addFiles(files) {
    const err = $("photoErr"); err.textContent = "";
    for (const f of files) {
      if (!OK_TYPES.includes(f.type)) { err.textContent = "“" + f.name + "” is not supported. Use JPG, PNG, WEBP or GIF."; continue; }
      if (st.photos.length >= MAX_PHOTOS) { err.textContent = "You can add up to " + MAX_PHOTOS + " photos."; break; }
      if (f.size > MAX_BYTES) { err.textContent = "“" + f.name + "” is over 5MB."; continue; }
      st.photos.push({ file: f, url: URL.createObjectURL(f) });
    }
    $("inputPhoto").value = ""; paintPhotos();
  }
  function photoHtml(removable) { return st.photos.map((p, i) => `<div class="ph"><img src="${p.url}" alt="Photo ${i + 1}">${removable ? `<button type="button" data-rm="${i}" aria-label="Remove photo ${i + 1}">×</button>` : ""}</div>`).join(""); }
  function paintPhotos() { $("photoGrid").innerHTML = photoHtml(true); $("photoCount").textContent = st.photos.length + " / " + MAX_PHOTOS + " photos"; $("btnAddPhoto").style.display = st.photos.length >= MAX_PHOTOS ? "none" : ""; }

  /* ---------- Step 2 ---------- */
  function readFields() { if (!st.loggedIn) { st.name = $("inputName").value.trim(); st.email = $("inputEmail").value.trim(); } st.details = $("inputDetails").value; save(); }
  function updateCounter() { const n = $("inputDetails").value.length; $("counter").textContent = n + " / " + MAX_LEN; $("counter").classList.toggle("near", n >= MAX_LEN * 0.9); }
  function validate2() {
    let ok = true;
    const eOk = isEmail(st.email); $("inputEmail").parentElement.classList.toggle("has-error", !eOk); ok = ok && eOk;
    const dOk = st.details.trim().length > 0; $("inputDetails").closest(".field").classList.toggle("has-error", !dOk); ok = ok && dOk;
    return ok;
  }

  /* ---------- Step 4 review ---------- */
  function paintReview() {
    const now = new Date().toLocaleString("en-US", { dateStyle: "long", timeStyle: "short" });
    const row = (label, body, step) => `<div class="rv"><div class="rv-head"><span>${label}</span>${step ? `<button type="button" class="link-btn" data-edit="${step}">Edit</button>` : ""}</div><div class="rv-body">${body}</div></div>`;
    const esc = (s) => { const d = document.createElement("div"); d.textContent = s; return d.innerHTML; };
    $("reviewBox").innerHTML =
      row("Submission type", esc(cfg.label)) +
      row("Category", esc(st.category), 1) +
      row("Name", esc(st.name) || "<i>Not provided</i>", 2) +
      row("Email", esc(st.email) || "<i>Not provided</i>", 2) +
      row(cfg.label === "Complaint" ? "Complaint" : "Suggestion", esc(st.details.trim()), 2) +
      row("Photos", st.photos.length ? `<div class="photo-grid">${photoHtml(false)}</div>` : "<i>No photos attached</i>", 3) +
      row("Date &amp; time", esc(now));
  }

  /* ---------- Navigation ---------- */
  const LABELS = ["Category", "Details", "Photos", "Review"];
  function go(n) {
    st.step = n;
    document.querySelectorAll(".flow-step").forEach(s => s.classList.toggle("active", +s.dataset.step === n));
    document.querySelectorAll(".stepper .st").forEach((s, i) => { s.classList.toggle("active", i + 1 === n); s.classList.toggle("done", i + 1 < n); s.setAttribute("aria-current", i + 1 === n ? "step" : "false"); });
    $("flowProgress").textContent = "Step " + n + " of 4 — " + LABELS[n - 1];
    $("btnBack").hidden = n === 1;
    $("btnNext").hidden = n === 4; $("btnSubmit").hidden = n !== 4;
    $("btnNext").querySelector(".btn-label").textContent = n === 3 ? (st.photos.length ? "Next" : "Skip") : "Next";
    if (n === 2) { paintCats(); updateCounter(); }
    if (n === 4) paintReview();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function next() {
    if (st.step === 1) { if (!st.category) { $("catErr").style.display = "block"; return; } go(2); }
    else if (st.step === 2) { readFields(); if (!validate2()) return; go(3); }
    else if (st.step === 3) go(4);
  }
  function back() { if (st.step > 1) { if (st.step === 2) readFields(); go(st.step - 1); } }

  /* ---------- Submit ---------- */
  async function submit() {
    if (st.submitting) return;
    readFields();
    if (!st.category) return go(1);
    if (!validate2()) return go(2);
    st.submitting = true;
    const btn = $("btnSubmit"); setButtonLoading(btn, true, "Submitting...");
    $("btnBack").disabled = true;
    try {
      const { data: { session } } = await supabaseClient.auth.getSession();
      const userId = session ? session.user.id : null;
      const urls = [];
      for (const p of st.photos) {
        const path = cfg.prefix + crypto.randomUUID() + "-" + p.file.name.replace(/[^\w.\-]+/g, "_");
        const { error: upErr } = await supabaseClient.storage.from("voicebox-images").upload(path, p.file);
        if (upErr) throw upErr;
        urls.push(supabaseClient.storage.from("voicebox-images").getPublicUrl(path).data.publicUrl);
      }
      const details = st.details.trim();
      const base = { type: cfg.type, title: details.slice(0, 60), description: details, name: st.name, email: st.email, user_id: userId, image_url: urls[0] || "", device_id: deviceId() };
      let { error } = await supabaseClient.from("submissions").insert({ ...base, category: st.category, image_urls: urls });
      if (error && (error.code === "PGRST204" || /category|image_urls/i.test(error.message || ""))) {
        // Columns not added yet (see sql/02_category_and_photos.sql): keep every detail in the existing columns.
        let desc = "Category: " + st.category + "\n\n" + details;
        if (urls.length > 1) desc += "\n\nAdditional photos:\n" + urls.slice(1).join("\n");
        ({ error } = await supabaseClient.from("submissions").insert({ ...base, description: desc }));
      }
      if (error) throw error;
      try { sessionStorage.removeItem(KEY); } catch (e) {}
      window.location.href = "thank-you.html?type=" + cfg.type;
    } catch (err) {
      st.submitting = false; setButtonLoading(btn, false); btn.querySelector(".btn-label").textContent = "Submit " + cfg.label;
      $("btnBack").disabled = false;
      showToast((err && err.message) || "Something went wrong. Please try again.");
    }
  }

  async function prefill() {
    const { data: { session } } = await supabaseClient.auth.getSession();
    if (!session) return;
    st.loggedIn = true;
    st.email = session.user.email || ""; $("inputEmail").value = st.email; $("inputEmail").disabled = true; $("labelEmail").textContent = "Email";
    const { data: profile } = await supabaseClient.from("profiles").select("full_name").eq("id", session.user.id).single();
    st.name = (profile && profile.full_name) || ""; $("inputName").value = st.name; $("inputName").disabled = true; $("labelName").textContent = "Name";
  }

  function init() {
    load(); buildCats(); paintCats(); paintPhotos();
    $("inputName").value = st.name; $("inputEmail").value = st.email; $("inputDetails").value = st.details;
    $("inputDetails").maxLength = MAX_LEN;
    $("inputDetails").addEventListener("input", () => { updateCounter(); st.details = $("inputDetails").value; save(); $("inputDetails").closest(".field").classList.remove("has-error"); });
    ["inputName", "inputEmail"].forEach(id => $(id).addEventListener("input", () => { if (!st.loggedIn) { readFields(); $(id).parentElement.classList.remove("has-error"); } }));
    $("inputPhoto").addEventListener("change", (e) => addFiles([...e.target.files]));
    $("photoGrid").addEventListener("click", (e) => { const b = e.target.closest("[data-rm]"); if (!b) return; const [r] = st.photos.splice(+b.dataset.rm, 1); URL.revokeObjectURL(r.url); $("photoErr").textContent = ""; paintPhotos(); });
    $("reviewBox").addEventListener("click", (e) => { const b = e.target.closest("[data-edit]"); if (b) go(+b.dataset.edit); });
    $("changeCat").addEventListener("click", () => go(1));
    $("btnNext").addEventListener("click", next); $("btnBack").addEventListener("click", back);
    $("flowForm").addEventListener("submit", (e) => { e.preventDefault(); if (st.step === 4) submit(); else next(); });
    go(1); prefill();
  }
  init();
})();
