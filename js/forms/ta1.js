// Fills the official TA.1 form (Social Security number / registration).
// Field names come from the PDF published by the Tesorería General de la
// Seguridad Social (version 07-2024). The PDF uses generic names such as
// "Texto1", so each one is labelled below with what it holds.

window.FORMS = window.FORMS || {};

window.FORMS.ta1 = {
  file: "forms/ta1.pdf",
  downloadName: "TA1-filled.pdf",

  fill(form, d) {
    const text = (name, value) => {
      if (value) form.getTextField(name).setText(value);
    };
    const check = (name) => form.getCheckBox(name).check();

    // 1.1 / 1.2 Name and sex
    text("Texto1", d.surname1);            // Primer apellido
    text("Texto2", d.surname2);            // Segundo apellido
    text("Texto3", d.firstName);           // Nombre
    text("Texto4", d.sex);                 // Sexo: H or M

    // 1.3 Document type, 1.4 document number
    const docBox = {
      dni: "Casilla de verificación5",
      nie: "Casilla de verificación6",
      passport: "Casilla de verificación7",
    }[d.docType];
    if (docBox) check(docBox);
    text("Texto8", d.docNumber);

    // Birth date, parents, place of birth
    if (d.birthDate) {
      const [year, month, day] = d.birthDate.split("-");
      text("Texto10", day);
      text("Texto11", month);
      text("Texto12", year);
    }
    text("Texto13", d.parentA);            // Progenitor/a A
    text("Texto14", d.parentB);            // Progenitor/a B
    text("Texto15", d.birthPlace);         // Lugar de nacimiento
    text("Texto16", d.birthProvince);      // Provincia de nacimiento
    text("Texto17", d.birthCountry);       // País de nacimiento

    // 1.6 Disability, nationality, 1.7 maiden name
    text("Texto18", d.disability);
    text("Texto19", d.nationality);
    text("Texto20", d.maidenName);

    // 1.8 Address
    text("Texto21", d.streetType);
    text("Texto22", d.streetName);
    text("Texto23", d.block);
    text("Texto24", d.number);
    text("Texto25", d.bis);
    text("Texto26", d.stair);
    text("Texto27", d.floor);
    text("Texto28", d.door);
    text("Texto29", d.postcode);
    text("Texto30", d.municipality);
    text("Texto31", d.province);

    // 1.9 Email, phone and consent to information messages (0 = SÍ, 1 = NO)
    text("Texto32", d.email.toLowerCase());
    text("Texto35", d.phone);
    selectRadio(form, "Si", d.ta1Info ? "0" : "1");

    // 2. Type of request: 0 = afiliación, 1 = asignación de número
    selectRadio(form, "A", d.ta1Request);

    // Documents handed in with the request
    check("Casilla de verificación40");
    text("Texto41", COPY_OF[d.docType] || "DOCUMENTO IDENTIFICATIVO");
    if (d.nie && d.docType !== "nie") {
      check("Casilla de verificación42");
      text("Texto43", "CERTIFICADO NIE");
    }

    // 3. Notifications go to the applicant's address
    selectRadio(form, "d", "0");

    // Place and date of signature
    text("Texto67", d.signPlace);
    text("Texto68", todaySpanish());

    // Office the request is addressed to
    text("Texto71", "DIRECCIÓN PROVINCIAL DE " + d.province);

    // Page 3: the two receipt slips (justificantes)
    const fullName = [d.surname1, d.surname2].filter(Boolean).join(" ") + ", " + d.firstName;
    for (const [nameField, docField, affBox, numBox] of [
      ["Texto72", "Texto74", "Casilla de verificación75", "Casilla de verificación76"],
      ["Texto79", "Texto81", "Casilla de verificación82", "Casilla de verificación83"],
    ]) {
      text(nameField, fullName);
      text(docField, d.docNumber);
      check(d.ta1Request === "0" ? affBox : numBox);
    }
  },
};

const COPY_OF = {
  passport: "PASAPORTE",
  nie: "TARJETA DE EXTRANJERO",
  dni: "DNI",
};

// This PDF's radio buttons all share the export value "Yes" and are told apart
// only by their "on" appearance names (0, 1, 2…), which pdf-lib's select()
// cannot handle. So the chosen button is switched on directly.
function selectRadio(form, name, state) {
  const { PDFName } = PDFLib;
  const field = form.getRadioGroup(name).acroField;
  const chosen = PDFName.of(state);
  field.dict.set(PDFName.of("V"), chosen);
  for (const widget of field.getWidgets()) {
    const on = widget.getOnValue();
    widget.setAppearanceState(on === chosen ? on : PDFName.of("Off"));
  }
}

function todaySpanish() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()}`;
}
