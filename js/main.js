// Collects the answers, fills the official PDFs in the browser and downloads
// them. Nothing is sent to a server.

const STORAGE_KEY = "spain-forms-answers";
const FORM_ORDER = ["ex15", "padron", "ta1"];
const formEl = document.getElementById("details");
const statusEl = document.getElementById("status");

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
  data.nie = data.nie.replace(/[\s-]/g, "");
  return data;
}

function labelOf(el) {
  return el.closest("label").firstChild.textContent.replace("*", "").trim();
}

// Checks required fields and formats, and points to the first problem.
function validate() {
  for (const el of formEl.elements) {
    const value = el.value ? el.value.trim() : "";
    if (el.required && !value) {
      return fail(el, `Please fill in “${labelOf(el)}”.`);
    }
    if (value && el.pattern && !new RegExp(`^(?:${el.pattern})$`).test(value)) {
      return fail(el, `“${labelOf(el)}” doesn't look right. Please check it.`);
    }
  }
  const d = collectAnswers();
  if (d.tieType && !d.nie) {
    return fail(formEl.elements.nie, "You have a TIE card, so please also enter the NIE number printed on it.");
  }
  return true;
}

function fail(el, message) {
  el.focus();
  showStatus(message, true);
  return false;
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

async function run(button, task) {
  if (!validate()) return;
  const buttons = document.querySelectorAll(".actions button");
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
    run(button, async (answers) => {
      const formId = button.dataset.form;
      const pdf = await fillForm(formId, answers);
      download(await pdf.save(), window.FORMS[formId].downloadName);
    })
  );
}

document.getElementById("download-all").addEventListener("click", (e) =>
  run(e.target, async (answers) => {
    const combined = await PDFLib.PDFDocument.create();
    for (const formId of FORM_ORDER) {
      // The TA.1's filled fields keep their printed appearance when copied, so
      // no flattening is needed (flattening this PDF leaves it slightly broken).
      const pdf = await fillForm(formId, answers);
      const pages = await combined.copyPages(pdf, pdf.getPageIndices());
      pages.forEach((p) => combined.addPage(p));
    }
    download(await combined.save(), "Spain-forms-filled.pdf");
  })
);

// ---------- Optional saving in this browser only ----------

document.getElementById("save").addEventListener("click", () => {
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
  localStorage.setItem(STORAGE_KEY, JSON.stringify(raw));
  showStatus("Your answers are saved in this browser.");
});

document.getElementById("clear").addEventListener("click", () => {
  if (!confirm("Clear all your answers?")) return;
  localStorage.removeItem(STORAGE_KEY);
  formEl.reset();
  showStatus("All answers cleared.");
});

function restoreSaved() {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
  if (!saved) return;
  for (const el of formEl.elements) {
    if (!el.name || !(el.name in saved)) continue;
    if (el.type === "radio") el.checked = el.value === saved[el.name];
    else if (el.type === "checkbox") el.checked = saved[el.name];
    else el.value = saved[el.name];
  }
  showStatus("Your saved answers have been loaded.");
}

restoreSaved();
