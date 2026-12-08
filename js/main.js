// The questionnaire: one step per screen, answer checks, and filling and
// downloading the official PDFs in the browser. Nothing is sent to a server.

const STORAGE_KEY = "spain-forms-answers";
const FORM_ORDER = ["ex15", "padron", "ta1"];
const formEl = document.getElementById("details");
const statusEl = document.getElementById("status");
const { CHECKS } = window.CHECKS;

document.getElementById("year").textContent = new Date().getFullYear();

// ---------- Answers ----------

// Spanish forms must be filled in capital letters.
function collectAnswers() {
  const data = {};
  for (const el of formEl.elements) {
    if (!el.name) continue;
    if (el.type === "radio") {
      if (el.checked) data[el.name] = el.value;
    } else if (el.type === "checkbox") {
      data[el.name] = el.checked;
    } else if (el.tagName === "INPUT" && el.type === "text") {
      // Typed answers go in capitals; choices from lists keep their codes.
      data[el.name] = el.value.trim().toUpperCase();
    } else {
      data[el.name] = el.value.trim();
    }
  }
  data.nie = window.CHECKS.normaliseNie(data.nie);
  data.passportNumber = data.passportNumber.replace(/\s/g, "");
  data.phone = data.phone.replace(/[\s-]/g, "").replace(/^(\+34|0034)/, "");
  return data;
}

// ---------- Showing only what applies ----------

// Landlord questions only matter with a rental contract.
function updateConditionalFields() {
  const rental = formEl.elements.housing.value === "rental";
  for (const name of ["landlord", "contractUntil"]) {
    const label = formEl.elements[name].closest("label");
    label.hidden = !rental;
    if (!rental) setError(formEl.elements[name], "");
  }
}
formEl.elements.housing.addEventListener("change", updateConditionalFields);

// ---------- Checking answers ----------

function isVisible(el) {
  return !el.closest("[hidden]");
}

function messageFor(el, answers) {
  if (!el.name || el.type === "radio" || el.type === "checkbox" || !isVisible(el)) return "";
  const value = el.value.trim();
  if (el.required && !value) return "Please fill in this question.";
  const check = CHECKS[el.name];
  return check ? check(value, answers) : "";
}

function setError(el, message) {
  const label = el.closest("label");
  let note = label.querySelector(".field-error");
  if (!message) {
    el.removeAttribute("aria-invalid");
    el.removeAttribute("aria-describedby");
    if (note) note.remove();
    return;
  }
  if (!note) {
    note = document.createElement("span");
    note.className = "field-error";
    note.id = `${el.name}-error`;
    label.appendChild(note);
  }
  note.textContent = message;
  el.setAttribute("aria-invalid", "true");
  el.setAttribute("aria-describedby", note.id);
}

function checkField(el, answers = collectAnswers()) {
  const message = messageFor(el, answers);
  setError(el, message);
  return !message;
}

// Checks every field in a step; returns the first one with a problem.
function checkStep(panel) {
  const answers = collectAnswers();
  let first = null;
  for (const el of panel.querySelectorAll("input, select")) {
    if (!checkField(el, answers) && !first) first = el;
  }
  return first;
}

// Check a field once someone has left it, and again as they fix it.
formEl.addEventListener("focusout", (e) => {
  if (e.target.name) {
    e.target.dataset.touched = "true";
    checkField(e.target);
  }
});
formEl.addEventListener("input", (e) => {
  if (e.target.getAttribute("aria-invalid")) checkField(e.target);
});

// Some answers depend on others: re-check those when the other one changes.
const DEPENDS_ON = {
  province: ["postcode"],
  tieType: ["nie"],
  exReason: ["exReasonDetail"],
  housing: ["landlord", "contractUntil"],
};
formEl.addEventListener("change", (e) => {
  for (const name of DEPENDS_ON[e.target.name] || []) {
    const el = formEl.elements[name];
    if (el.dataset.touched || el.getAttribute("aria-invalid")) checkField(el);
  }
});

// ---------- One step per screen ----------

const panels = [...formEl.querySelectorAll("fieldset.card"), document.getElementById("download")];
const QUESTION_STEPS = panels.length - 1;
let current = 0;
let furthest = 0;

function panelTitle(panel) {
  const legend = panel.querySelector("legend");
  if (!legend) return "Download your forms";
  return [...legend.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE).map((n) => n.textContent).join("").trim();
}

const progress = document.createElement("div");
progress.className = "progress";
progress.innerHTML = `
  <div class="progress-meta">
    <span class="progress-count"></span>
  </div>
  <div class="progress-bar" aria-hidden="true"><span></span></div>
  <ol class="progress-steps">
    ${panels.map((p, i) => `<li><button type="button" data-step="${i}" aria-label="${i < QUESTION_STEPS ? `Step ${i + 1}: ` : ""}${panelTitle(p)}">${i < QUESTION_STEPS ? i + 1 : "✓"}</button></li>`).join("")}
  </ol>`;
formEl.prepend(progress);

panels.forEach((panel, i) => {
  const nav = document.createElement("div");
  nav.className = "step-nav";
  const back = i > 0 ? `<button type="button" class="btn btn-ghost" data-go="back">Back</button>` : "<span></span>";
  const next =
    i < QUESTION_STEPS
      ? `<button type="button" class="btn btn-green" data-go="next">${i === QUESTION_STEPS - 1 ? "Review and download" : `Next: ${panelTitle(panels[i + 1])}`}</button>`
      : "";
  nav.innerHTML = back + next;
  panel.appendChild(nav);
});

function goTo(index, { focus = true } = {}) {
  current = index;
  furthest = Math.max(furthest, index);
  panels.forEach((p, i) => (p.hidden = i !== index));

  const atEnd = index === QUESTION_STEPS;
  progress.querySelector(".progress-count").textContent = atEnd ? "All steps done" : `Step ${index + 1} of ${QUESTION_STEPS}`;
  progress.querySelector(".progress-bar span").style.width = `${(index / QUESTION_STEPS) * 100}%`;
  progress.querySelectorAll("[data-step]").forEach((b) => {
    const i = Number(b.dataset.step);
    b.disabled = i > furthest;
    b.classList.toggle("done", i < index || (i <= furthest && i !== index));
    if (i === index) b.setAttribute("aria-current", "step");
    else b.removeAttribute("aria-current");
  });

  if (focus) {
    progress.scrollIntoView({ behavior: "smooth", block: "start" });
    const heading = panels[index].querySelector("legend, h2");
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }
}

formEl.addEventListener("click", (e) => {
  const go = e.target.closest("[data-go]");
  if (go) {
    if (go.dataset.go === "back") return goTo(current - 1);
    const bad = checkStep(panels[current]);
    if (bad) return bad.focus();
    return goTo(current + 1);
  }
  const step = e.target.closest("[data-step]");
  if (step) goTo(Number(step.dataset.step));
});

// Pressing Enter in a text box moves to the next step instead of doing nothing.
formEl.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && e.target.tagName === "INPUT" && e.target.type !== "checkbox" && e.target.type !== "radio") {
    e.preventDefault();
    panels[current].querySelector('[data-go="next"]')?.click();
  }
});

// Before downloading, check every step and go back to the first problem.
function checkAll() {
  for (let i = 0; i < QUESTION_STEPS; i++) {
    const bad = checkStep(panels[i]);
    if (bad) {
      goTo(i);
      bad.focus();
      return false;
    }
  }
  return true;
}

function showStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.className = isError ? "error" : "success";
}

// ---------- Filling ----------

// Helpers for forms without fillable fields: positions are in points from the
// top-left corner of the page, and `y` is the text baseline.
function overlayHelpers(font) {
  const black = PDFLib.rgb(0, 0, 0);
  return {
    // Writes text, shrinking it to fit `maxWidth` if necessary.
    text(page, value, x, y, maxWidth, size = 9) {
      if (!value) return;
      let s = size;
      while (s > 5 && font.widthOfTextAtSize(value, s) > maxWidth) s -= 0.25;
      page.drawText(value, { x, y: page.getHeight() - y, size: s, font, color: black });
    },
    // Writes short text centred horizontally on cx.
    center(page, value, cx, y, size = 9) {
      if (!value) return;
      const w = font.widthOfTextAtSize(value, size);
      page.drawText(value, { x: cx - w / 2, y: page.getHeight() - y, size, font, color: black });
    },
    // Draws an X centred on (cx, cy), for tick boxes and circles.
    mark(page, cx, cy, size = 9) {
      const w = font.widthOfTextAtSize("X", size);
      page.drawText("X", {
        x: cx - w / 2,
        y: page.getHeight() - cy - size * 0.35,
        size,
        font,
        color: black,
      });
    },
  };
}

async function fillForm(formId, answers) {
  const spec = window.FORMS[formId];
  const response = await fetch(spec.file);
  if (!response.ok) throw new Error(`Could not load ${spec.file}`);
  const pdf = await PDFLib.PDFDocument.load(await response.arrayBuffer());
  const font = await pdf.embedFont(PDFLib.StandardFonts.Helvetica);
  spec.fill(pdf, answers, overlayHelpers(font));
  return pdf;
}

function download(bytes, filename) {
  const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

async function run(task) {
  if (!checkAll()) return;
  const buttons = document.querySelectorAll(".actions .buttons button");
  buttons.forEach((b) => (b.disabled = true));
  showStatus("Filling in your forms…");
  try {
    await task(collectAnswers());
    showStatus("Done! Check the downloaded forms, print them and sign them by hand.");
  } catch (err) {
    console.error(err);
    showStatus("Sorry, something went wrong while filling in the forms. Please try again.", true);
  } finally {
    buttons.forEach((b) => (b.disabled = false));
  }
}

for (const button of document.querySelectorAll("[data-form]")) {
  button.addEventListener("click", () =>
    run(async (answers) => {
      const formId = button.dataset.form;
      const pdf = await fillForm(formId, answers);
      download(await pdf.save(), window.FORMS[formId].downloadName);
    })
  );
}

document.getElementById("download-all").addEventListener("click", () =>
  run(async (answers) => {
    const combined = await PDFLib.PDFDocument.create();
    for (const formId of FORM_ORDER) {
      // The TA.1's filled fields keep their printed appearance when copied, so
      // no flattening is needed (flattening this PDF leaves it slightly broken).
      const pdf = await fillForm(formId, answers);
      const pages = await combined.copyPages(pdf, pdf.getPageIndices());
      pages.forEach((p) => combined.addPage(p));
    }
    download(await combined.save(), "Mudando-Spanish-forms-filled.pdf");
  })
);

// ---------- Optional saving in this browser only ----------

function rawAnswers() {
  const raw = {};
  for (const el of formEl.elements) {
    if (!el.name) continue;
    if (el.type === "radio") {
      if (el.checked) raw[el.name] = el.value;
    } else if (el.type === "checkbox") {
      raw[el.name] = el.checked;
    } else {
      raw[el.name] = el.value;
    }
  }
  return raw;
}

document.getElementById("save").addEventListener("click", () => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(rawAnswers()));
  showStatus("Your answers are saved in this browser.");
});

document.getElementById("clear").addEventListener("click", () => {
  if (!confirm("Clear all your answers?")) return;
  localStorage.removeItem(STORAGE_KEY);
  formEl.reset();
  for (const el of formEl.elements) {
    if (el.name) {
      setError(el, "");
      delete el.dataset.touched;
    }
  }
  updateConditionalFields();
  showStatus("");
  formEl.querySelector(".saved-note")?.remove();
  furthest = 0;
  goTo(0);
});

function restoreSaved() {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
  if (!saved) return false;
  for (const el of formEl.elements) {
    if (!el.name || !(el.name in saved)) continue;
    if (el.type === "radio") el.checked = el.value === saved[el.name];
    else if (el.type === "checkbox") el.checked = saved[el.name];
    else el.value = saved[el.name];
  }
  return true;
}

// ---------- Start ----------

formEl.classList.add("wizard");
const restored = restoreSaved();
updateConditionalFields();
if (restored) {
  // Let people with saved answers jump to any step.
  furthest = QUESTION_STEPS;
  const note = document.createElement("p");
  note.className = "saved-note";
  note.textContent = "Your saved answers have been loaded. Use the numbers above to jump to any step.";
  progress.after(note);
}
goTo(0, { focus: false });
