/* =========================================================
   WattWise – page behaviour (vanilla JavaScript)
   ========================================================= */

/* ---------------------------------------------------------
   FORM CONFIGURATION (site hosted on Vercel)
   Paste your Formspree form URL between the quotes, e.g.
          "https://formspree.io/f/abcdwxyz"
   Responses then appear in your Formspree dashboard + email.
   (If you ever host on Netlify instead, use "/" for Netlify Forms.)
   --------------------------------------------------------- */
const FORM_ENDPOINT = "https://formspree.io/f/mqpqrkqg";

document.addEventListener("DOMContentLoaded", function () {

  /* ---------- Remember which channel the visitor came from ----------
     Share links like  https://your-site.netlify.app/?utm_source=instagram
     and every sign-up will show "instagram" in its "source" field. */
  const params = new URLSearchParams(window.location.search);
  const src = params.get("utm_source") || params.get("ref");
  if (src) sessionStorage.setItem("ww_source", src.slice(0, 40));
  const sourceField = document.getElementById("source");
  if (sourceField) sourceField.value = sessionStorage.getItem("ww_source") || "direct";

  /* ---------- Footer year ---------- */
  document.getElementById("year").textContent = new Date().getFullYear();

  /* ---------- Mobile menu ---------- */
  const toggle = document.getElementById("menu-toggle");
  const menu = document.getElementById("mobile-menu");

  function setMenu(open) {
    menu.classList.toggle("hidden", !open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    toggle.innerHTML = open
      ? '<i class="fa-solid fa-xmark" aria-hidden="true"></i>'
      : '<i class="fa-solid fa-bars" aria-hidden="true"></i>';
  }
  toggle.addEventListener("click", function () {
    setMenu(menu.classList.contains("hidden"));
  });
  // Close the menu after choosing a link
  menu.querySelectorAll("a").forEach(function (link) {
    link.addEventListener("click", function () { setMenu(false); });
  });
  // Close it if the screen becomes desktop-sized
  window.addEventListener("resize", function () {
    if (window.innerWidth >= 1024) setMenu(false);
  });

  /* ---------- Floating CTA (mobile) ---------- */
  const floatCta = document.getElementById("float-cta");
  const hero = document.getElementById("home");
  const waitlist = document.getElementById("waitlist");
  function updateFloatCta() {
    const pastHero = hero.getBoundingClientRect().bottom < 0;
    const wl = waitlist.getBoundingClientRect();
    const atForm = wl.top < window.innerHeight && wl.bottom > 0;
    floatCta.classList.toggle("show", pastHero && !atForm);
  }
  window.addEventListener("scroll", updateFloatCta, { passive: true });
  updateFloatCta();

  /* ---------- Dashboard chart (sample data) ---------- */
  const history = [
    { day: "Mon", kwh: 4.6 }, { day: "Tue", kwh: 5.1 }, { day: "Wed", kwh: 4.1 },
    { day: "Thu", kwh: 7.3 }, { day: "Fri", kwh: 5.6 }, { day: "Sat", kwh: 6.2 },
    { day: "Today", kwh: 5.2 }
  ];
  const chart = document.getElementById("history-chart");
  const max = Math.max.apply(null, history.map(function (d) { return d.kwh; }));
  history.forEach(function (d, i) {
    const wrap = document.createElement("div");
    wrap.className = "bar-wrap";
    const pct = (d.kwh / max) * 80; // leave room for labels
    wrap.innerHTML =
      '<span class="bar-val">' + d.kwh.toFixed(1) + "</span>" +
      '<div class="bar' + (i === history.length - 1 ? " today" : "") + '" style="height:' + pct + '%"></div>' +
      '<span class="bar-day">' + d.day + "</span>";
    chart.appendChild(wrap);
  });

  /* ---------- Placeholder social links ---------- */
  document.querySelectorAll("[data-placeholder]").forEach(function (link) {
    link.addEventListener("click", function (e) {
      e.preventDefault();
      showToast("Our social media profiles are coming soon.");
    });
  });

  function showToast(text) {
    const old = document.querySelector(".toast");
    if (old) old.remove();
    const t = document.createElement("div");
    t.className = "toast";
    t.setAttribute("role", "status");
    t.textContent = text;
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 2800);
  }

  /* ---------- Waitlist form ---------- */
  const form = document.getElementById("waitlist-form");
  const message = document.getElementById("form-message");
  const submitBtn = document.getElementById("submit-btn");
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function setError(id, text) {
    const input = document.getElementById(id);
    document.getElementById(id + "-error").textContent = text;
    input.classList.toggle("invalid", !!text);
    input.setAttribute("aria-invalid", text ? "true" : "false");
    return !text;
  }

  function showMessage(type, html) {
    message.className = "form-message " + type;
    message.innerHTML = html;
    message.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function validate() {
    // Note: form.elements is used because "form.name" would return the form's own name
    const name = form.elements["name"].value.trim();
    const email = form.elements["email"].value.trim();
    let ok = true;
    ok = setError("name", name.length < 2 ? "Please enter your full name." : "") && ok;
    if (!email) ok = setError("email", "Please enter your email address.") && ok;
    else ok = setError("email", emailPattern.test(email) ? "" : "Please enter a valid email, e.g. name@example.com.") && ok;
    ok = setError("userType", form.userType.value ? "" : "Please choose the option that fits you best.") && ok;
    ok = setError("consent", form.consent.checked ? "" : "Please agree to be contacted so we can keep you updated.") && ok;
    return ok;
  }

  // Clear an error as soon as the user fixes the field
  ["name", "email", "userType", "consent"].forEach(function (id) {
    document.getElementById(id).addEventListener("change", function () {
      if (this.classList.contains("invalid") || document.getElementById(id + "-error").textContent) validate();
    });
  });

  form.addEventListener("submit", async function (e) {
    e.preventDefault();

    if (!validate()) {
      showMessage("error-box", "<strong>Please check the highlighted fields.</strong> Some required information is missing or invalid.");
      const firstInvalid = form.querySelector(".invalid");
      if (firstInvalid) firstInvalid.focus();
      return;
    }

    // Stop with a clear message if the form service hasn't been set up yet
    if (!FORM_ENDPOINT || FORM_ENDPOINT.indexOf("PASTE_") === 0) {
      showMessage("error-box", "<strong>Sign-ups are not open yet.</strong> The form is not connected to a submission service, so your details were not saved.");
      return;
    }

    // Send the data to the configured service
    submitBtn.disabled = true;
    submitBtn.textContent = "Sending…";
    try {
      const data = new FormData(form);
      const isNetlify = FORM_ENDPOINT === "/";
      const response = await fetch(FORM_ENDPOINT, {
        method: "POST",
        headers: isNetlify
          ? { "Content-Type": "application/x-www-form-urlencoded" }
          : { "Accept": "application/json" },
        body: isNetlify ? new URLSearchParams(data).toString() : data
      });
      if (!response.ok) throw new Error("Server responded with " + response.status);
      form.reset();
      showMessage("success", "<strong>You're on the list!</strong> Thank you for your interest in WattWise – we'll be in touch with project updates.");
    } catch (err) {
      showMessage("error-box", "<strong>Something went wrong.</strong> Your registration could not be sent. Please try again in a moment.");
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Join the Waitlist";
    }
  });
});
