/* =========================================================
   EnergyTogether – page behaviour (vanilla JavaScript)
   ========================================================= */

/* Formspree form that stores the sign-ups.
   Responses: formspree.io dashboard > your form > Submissions (+ email). */
const FORM_ENDPOINT = "https://formspree.io/f/mqpqrkqg";

/* Send an anonymous event (no personal data) to Vercel Web Analytics.
   Vercel only records custom events on plans that include them;
   otherwise this does nothing and the page keeps working. */
function trackEvent(name, data) {
  if (typeof window.va === "function") window.va("event", { name: name, data: data || {} });
}

document.addEventListener("DOMContentLoaded", function () {
  document.getElementById("year").textContent = new Date().getFullYear();

  /* ---------- Campaign source (UTM) ----------
     Share links like  https://your-site.vercel.app/?utm_source=instagram&utm_medium=social
     The values are kept for this visit and sent along with the sign-up. */
  const params = new URLSearchParams(window.location.search);
  ["utm_source", "utm_medium", "utm_campaign"].forEach(function (key) {
    const fromUrl = params.get(key);
    if (fromUrl) sessionStorage.setItem(key, fromUrl.slice(0, 60));
    const field = document.getElementById(key);
    const stored = sessionStorage.getItem(key);
    if (field && stored) field.value = stored;
  });
  const source = sessionStorage.getItem("utm_source") || "direct";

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
  toggle.addEventListener("click", function () { setMenu(menu.classList.contains("hidden")); });
  menu.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") setMenu(false); });
  window.addEventListener("resize", function () { if (window.innerWidth >= 768) setMenu(false); });

  /* ---------- CTA click tracking ---------- */
  document.querySelectorAll("[data-cta]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      trackEvent("cta_click", { position: btn.dataset.cta, source: source });
    });
  });

  /* ---------- Sign-up form ---------- */
  const form = document.getElementById("signup-form");
  const message = document.getElementById("form-message");
  const submitBtn = document.getElementById("submit-btn");
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  let startedForm = false;

  form.addEventListener("input", function () {
    if (!startedForm) { startedForm = true; trackEvent("form_start", { source: source }); }
  });

  function setError(fieldId, errorId, text, target) {
    document.getElementById(errorId).textContent = text;
    const el = target || document.getElementById(fieldId);
    el.classList.toggle("invalid", !!text);
    if (fieldId) document.getElementById(fieldId).setAttribute("aria-invalid", text ? "true" : "false");
    return !text;
  }

  function validate() {
    const name = form.elements["name"].value.trim();
    const email = form.elements["email"].value.trim();
    const role = form.querySelector('input[name="role"]:checked');
    let ok = true;
    ok = setError("name", "name-error", name.length < 2 ? "Please enter your name." : "") && ok;
    ok = setError("email", "email-error",
      !email ? "Please enter your email address."
        : !emailPattern.test(email) ? "Please enter a valid email address, e.g. name@example.com." : "") && ok;
    ok = setError(null, "role-error", role ? "" : "Please choose the option that fits you best.",
      form.querySelector(".role-grid")) && ok;
    ok = setError("consent", "consent-error",
      form.elements["consent"].checked ? "" : "Please tick the box so we can store your details and contact you.") && ok;
    return ok;
  }

  function showMessage(type, html) {
    message.className = "form-message " + type;
    message.innerHTML = html;
    message.focus();
  }

  // Re-check a field as soon as the user fixes it
  form.addEventListener("change", function () {
    if (form.querySelector(".invalid")) validate();
  });

  form.addEventListener("submit", async function (e) {
    e.preventDefault();

    if (!validate()) {
      showMessage("error-box", "<strong>Please check the highlighted fields.</strong>");
      const firstInvalid = form.querySelector(".invalid input, input.invalid, .invalid");
      if (firstInvalid && firstInvalid.focus) firstInvalid.focus();
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Sending…";
    try {
      const response = await fetch(FORM_ENDPOINT, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: new FormData(form)
      });
      if (!response.ok) throw new Error("Status " + response.status);

      // Only reached when Formspree confirms the sign-up was saved
      form.reset();
      ["utm_source", "utm_medium", "utm_campaign"].forEach(function (key) {
        const stored = sessionStorage.getItem(key);
        if (stored) document.getElementById(key).value = stored;
      });
      trackEvent("signup_complete", { source: source });
      showMessage("success",
        "<strong>Thanks, you're on the pilot list!</strong> We've saved your details and will email you when a spot opens.");
    } catch (err) {
      showMessage("error-box",
        "<strong>Sorry, your sign-up was not saved.</strong> Please check your connection and try again in a moment.");
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Join the early-access pilot";
    }
  });
});
