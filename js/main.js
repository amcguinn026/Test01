// Collects the answers, fills the official PDF in the browser and downloads it.
// Nothing is sent to a server.

const STORAGE_KEY = "spain-forms-answers";
const formEl = document.getElementById("details");
const statusEl = document.getElementById("status");

document.getElementById("year").textContent = new Date().getFullYear();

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
  return data;
}

function showStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.className = isError ? "error" : "success";
}

// Checks the required fields and points the person to the first missing one.
function validate() {
  for (const el of formEl.elements) {
    if (el.required && !el.value.trim()) {
      el.focus();
      const label = el.closest("label").firstChild.textContent.trim();
      showStatus(`Please fill in “${label}”.`, true);
      return false;
    }
    if (el.value && el.pattern && !new RegExp(`^(?:${el.pattern})$`).test(el.value.trim())) {
      el.focus();
      const label = el.closest("label").firstChild.textContent.trim();
      showStatus(`“${label}” doesn't look right. Please check it.`, true);
      return false;
    }
  }
  return true;
}

async function downloadFilled(formId) {
  if (!validate()) return;
  const spec = window.FORMS[formId];
  const button = document.getElementById(`download-${formId}`);
  button.disabled = true;
  showStatus("Filling in your form…");

  try {
    const bytes = await fetch(spec.file).then((r) => {
      if (!r.ok) throw new Error(`Could not load ${spec.file}`);
      return r.arrayBuffer();
    });
    const pdf = await PDFLib.PDFDocument.load(bytes);
    const form = pdf.getForm();
    spec.fill(form, collectAnswers());
    form.updateFieldAppearances();

    const out = await pdf.save();
    const url = URL.createObjectURL(new Blob([out], { type: "application/pdf" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = spec.downloadName;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    showStatus("Done! Check the downloaded form, print it and sign it by hand.");
  } catch (err) {
    console.error(err);
    showStatus("Sorry, something went wrong while filling in the form. Please try again.", true);
  } finally {
    button.disabled = false;
  }
}

document.getElementById("download-ta1").addEventListener("click", () => downloadFilled("ta1"));

// Optional saving in this browser only.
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
