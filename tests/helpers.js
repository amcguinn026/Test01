// Sample answers for a made-up person, and a helper that goes through the
// questionnaire step by step, filling in whatever is on the current screen.
const SAMPLE = {
  firstName: "Seán Pádraig", surname1: "Ó Briain", surname2: "Murphy", sex: "H",
  birthDate: "1990-04-07", maritalStatus: "S", birthPlace: "Galway", birthProvince: "County Galway",
  birthCountry: "Irlanda", nationality: "Irlandesa", fatherName: "Pádraig", motherName: "Máire",
  education: "46", euCitizen: "yes", passportNumber: "PA1234567", nie: "y-1234567-x",
  streetName: "de Alcalá", number: "123", portal: "2", stair: "A", floor: "3", door: "B",
  postcode: "28009", fromCountry: "Irlanda", fromTown: "Dublín", fromRegion: "Consulado en Dublín",
  email: "sean.obriain@example.com", phone: "612 345 678", exReason: "professional",
  exReasonDetail: "Contrato de trabajo", exSituation: "residence", exConsent: true,
  housing: "rental", landlord: "María García López", contractUntil: "2030-12-31", ta1Info: true,
};

const STEPS = 8;

function currentPanel(page) {
  return page.locator("#details > fieldset:not([hidden]), #details > section:not([hidden])");
}

async function fillCurrentStep(page, answers = SAMPLE) {
  const panel = currentPanel(page);
  for (const [name, value] of Object.entries(answers)) {
    const field = panel.locator(`[name="${name}"]`);
    if ((await field.count()) !== 1 || !(await field.isVisible())) continue;
    const tag = await field.evaluate((el) => (el.type === "checkbox" ? "checkbox" : el.tagName));
    if (tag === "SELECT") await field.selectOption(value);
    else if (tag === "checkbox") await field.setChecked(value);
    else await field.fill(value);
  }
}

async function next(page) {
  await currentPanel(page).locator('[data-go="next"]').click();
}

// Answers every step and arrives at the download screen.
async function completeQuestionnaire(page, answers = SAMPLE) {
  for (let i = 0; i < STEPS; i++) {
    await fillCurrentStep(page, answers);
    await next(page);
  }
}

module.exports = { SAMPLE, STEPS, currentPanel, fillCurrentStep, next, completeQuestionnaire };
