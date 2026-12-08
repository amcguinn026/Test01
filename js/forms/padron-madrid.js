// Fills Madrid's hoja padronal (town hall registration, empadronamiento).
// The form has no fillable fields, so answers are written onto the page at
// fixed positions. Page 1 is landscape A4 (842 x 595 points); positions are
// measured from the TOP-LEFT corner and `y` is the text baseline.
// Only the first person on the sheet (Nº de orden 1) is filled in.

window.FORMS = window.FORMS || {};

window.FORMS.padron = {
  file: "forms/hoja-padronal-madrid.pdf",
  downloadName: "Hoja-padronal-Madrid-filled.pdf",
  title: "Hoja padronal (Madrid)",

  fill(pdf, d, { text, mark, center }) {
    const p = pdf.getPage(0);

    // ---- Address ----
    text(p, d.streetType, 14, 92, 84);
    text(p, d.streetName, 104, 92, 184);
    text(p, d.number, 14, 123, 56);
    text(p, d.portal, 77, 123, 52);
    text(p, d.stair, 135, 123, 52);
    text(p, d.floor, 192, 123, 47);
    text(p, d.door, 245, 123, 53);

    // Number of people on this sheet
    text(p, "1", 530, 118, 10);

    // ---- Person 1 ----
    text(p, d.firstName, 52, 154, 135);
    text(p, d.surname1, 62, 175, 125);
    text(p, d.surname2, 60, 198, 127);
    if (d.sex === "H") mark(p, 204.5, 144.5);
    if (d.sex === "M") mark(p, 204.5, 178.5);

    if (d.birthDate) {
      const [year, month, day] = d.birthDate.split("-");
      text(p, `${day}/${month}/${year}`, 228, 154, 72);
    }
    text(p, d.birthCountry, 305, 154, 112);
    text(p, [d.birthPlace, d.birthProvince].filter(Boolean).join(", "), 228, 177, 189, 8);
    text(p, d.nationality, 228, 200, 189, 8);

    // Identity document. Non-EU residents with a TIE use the card (T, P or C)
    // and its NIE; EU citizens with an NIE give the NIE plus their passport
    // under Pas/Doc (note 3 on the form); everyone else uses the passport.
    if (d.tieType) {
      mark(p, { T: 509.5, P: 530, C: 549 }[d.tieType], 154.5);
      text(p, d.nie, 446, 171.5, 104, 8);
    } else if (d.nie && d.euCitizen === "yes") {
      mark(p, 488.5, 154.5);
      text(p, d.nie, 446, 171.5, 104, 8);
      text(p, d.passportNumber, 470, 183.5, 80, 8);
    } else {
      mark(p, 462, 154.5);
      text(p, d.passportNumber, 446, 171.5, 104, 8);
    }
    // Education code: one digit in each half of the box
    if (d.education) {
      center(p, d.education[0], 540.5, 197, 8);
      center(p, d.education[1], 553.5, 197, 8);
    }

    // Reason: moving from another municipality or from abroad
    mark(p, 701, 151); // Traslado de residencia
    text(p, d.fromRegion, 568, 177, 145);
    text(p, [d.fromTown, d.fromCountry].filter(Boolean).join(", "), 568, 197, 145);

    text(p, d.phone, 763, 143, 75);
    text(p, d.email.toLowerCase(), 763, 154, 72);

    // ---- Documentación presentada ----
    mark(p, 450, 450.5); // Documento de identidad
    if (d.housing === "authorisation") mark(p, 450, 472.5);
    const proof = housingProof(d);
    if (proof) text(p, proof, 545, 442, 280);

    // ---- Date ----
    const now = new Date();
    text(p, String(now.getDate()), 66, 496, 24);
    text(p, MONTHS_ES[now.getMonth()], 128, 496, 66);
    text(p, String(now.getFullYear()).slice(2), 226, 496, 16);
  },
};

function housingProof(d) {
  switch (d.housing) {
    case "rental":
      return [
        "CONTRATO DE ARRENDAMIENTO",
        d.landlord && `ARRENDADOR: ${d.landlord}`,
        d.contractUntil && `VIGENCIA: ${spanishDate(d.contractUntil)}`,
      ].filter(Boolean).join(" - ");
    case "owner":
      return "ESCRITURA DE COMPRAVENTA";
    case "authorisation":
      return "AUTORIZACIÓN DEL TITULAR DE LA VIVIENDA";
    default:
      return "";
  }
}

