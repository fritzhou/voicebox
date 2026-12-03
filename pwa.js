/* VoiceBox PWA helper: service worker registration, install prompt, update and offline notices.
   Loaded only on app and authentication pages, never on the public landing page. */
(function () {
  var standalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
  window.vbIsStandalone = standalone;
  var page = location.pathname.split("/").pop().replace(/\.html$/, "") || "index";
  var authPages = ["login", "forgot-password", "reset-password", "verify-email", "confirmed"];

  function safe(fn) { try { return fn(); } catch (e) { return null; } }
  function el(tag, attrs, html) {
    var n = document.createElement(tag);
    for (var k in (attrs || {})) n.setAttribute(k, attrs[k]);
    if (html) n.innerHTML = html;
    return n;
  }

  // 1. Inside the installed app, the logo goes to the app, never to the public landing page.
  if (standalone) {
    var target = authPages.indexOf(page) !== -1 ? "login.html" : "home.html";
    document.querySelectorAll('a[href="index.html"]').forEach(function (a) { a.setAttribute("href", target); });
    // Keep signed-in users out of the login screen when the app is opened.
    if (page === "login" && window.supabaseClient) {
      window.supabaseClient.auth.getSession().then(function (r) {
        var s = r && r.data && r.data.session;
        if (s && s.user && s.user.email_confirmed_at) location.replace("home.html");
      }).catch(function () {});
    }
  }

  // 2. Service worker + update prompt.
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js").then(function (reg) {
        function promptUpdate(worker) {
          var bar = el("div", { id: "vbUpdateBar", role: "status" }, "<span>A new version of VoiceBox is ready.</span><button type=\"button\">Update</button>");
          bar.style.display = "flex";
          bar.querySelector("button").addEventListener("click", function () { worker.postMessage({ type: "SKIP_WAITING" }); });
          document.body.appendChild(bar);
        }
        if (reg.waiting && navigator.serviceWorker.controller) promptUpdate(reg.waiting);
        reg.addEventListener("updatefound", function () {
          var w = reg.installing;
          if (!w) return;
          w.addEventListener("statechange", function () {
            if (w.state === "installed" && navigator.serviceWorker.controller) promptUpdate(w);
          });
        });
        setInterval(function () { reg.update().catch(function () {}); }, 60 * 60 * 1000);
      }).catch(function (e) { console.warn("Service worker registration failed", e); });
      var reloading = false;
      navigator.serviceWorker.addEventListener("controllerchange", function () {
        if (reloading || !navigator.serviceWorker.controller) return;
        reloading = true; location.reload();
      });
    });
  }

  // 3. Offline indicator.
  var pill = el("div", { id: "vbOfflinePill", role: "status" }, "You're offline");
  function syncOnline() { pill.style.display = navigator.onLine ? "none" : "block"; }
  document.addEventListener("DOMContentLoaded", function () { document.body.appendChild(pill); syncOnline(); });
  window.addEventListener("online", syncOnline);
  window.addEventListener("offline", syncOnline);

  // 4. Install prompt (Android/desktop Chrome) and iOS instructions.
  if (standalone) return;
  var dismissedKey = "vb_install_dismissed";
  var dismissed = safe(function () { return localStorage.getItem(dismissedKey); });
  var deferred = null;

  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    deferred = e;
    if (dismissed) return;
    var bar = el("div", { id: "vbInstallBar" },
      "<span>Install VoiceBox</span><button type=\"button\" id=\"vbInstallBtn\">Install</button><button type=\"button\" id=\"vbInstallClose\" aria-label=\"Dismiss\">✕</button>");
    bar.style.display = "flex";
    document.body.appendChild(bar);
    document.getElementById("vbInstallBtn").addEventListener("click", function () {
      if (!deferred) return;
      deferred.prompt();
      deferred.userChoice.finally(function () { deferred = null; bar.remove(); });
    });
    document.getElementById("vbInstallClose").addEventListener("click", function () {
      bar.remove(); safe(function () { localStorage.setItem(dismissedKey, "1"); });
    });
  });
  window.addEventListener("appinstalled", function () {
    var b = document.getElementById("vbInstallBar"); if (b) b.remove();
    if (typeof showToast === "function") showToast("VoiceBox installed.");
  });

  var isIos = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;
  var isSafari = /safari/i.test(navigator.userAgent) && !/crios|fxios|edgios/i.test(navigator.userAgent);
  if (isIos && isSafari && !dismissed && authPages.indexOf(page) !== -1) {
    document.addEventListener("DOMContentLoaded", function () {
      var hint = el("div", { id: "vbIosHint" },
        "<button type=\"button\">Got it</button>To install VoiceBox, tap <b>Share</b> and then <b>Add to Home Screen</b>.");
      hint.style.display = "block";
      hint.querySelector("button").addEventListener("click", function () {
        hint.remove(); safe(function () { localStorage.setItem(dismissedKey, "1"); });
      });
      document.body.appendChild(hint);
    });
  }
})();
