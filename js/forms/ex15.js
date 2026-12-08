// Fills form EX-15 (NIE number application, LO 4/2000 and RD 1155/2024).
// This PDF has no fillable fields, so answers are written onto the page at
// fixed positions. Positions are in PDF points measured from the TOP-LEFT
// corner of each A4 portrait page; `y` is the text baseline.

window.FORMS = window.FORMS || {};

window.FORMS.ex15 = {
  file: "forms/ex15.pdf",
  downloadName: "EX15-NIE-filled.pdf",
  title: "EX-15 (NIE)",

  fill(pdf, d, { text, mark }) {
    const p1 = pdf.getPage(0);
    const p2 = pdf.getPage(1);

    // ---- 1) Datos de la persona extranjera ----
    text(p1, d.passportNumber, 102, 174, 205);
    if (d.nie) {
      const nie = splitNie(d.nie);
      if (nie) {
        text(p1, nie.letter, 341, 174, 16);
        text(p1, nie.digits, 372, 174, 135);
        text(p1, nie.control, 538, 174, 24);
      }
    }
    text(p1, d.surname1, 95, 192, 250);
    text(p1, d.surname2, 395, 192, 168);
    text(p1, d.firstName, 85, 210, 260);

    const sexBox = { X: [486, 205.5], H: [515.5, 205.5], M: [546.5, 205.5] }[d.sex];
    if (sexBox) mark(p1, ...sexBox);

    if (d.birthDate) {
      const [year, month, day] = d.birthDate.split("-");
      text(p1, day, 144, 229, 12);
      text(p1, month, 172, 229, 12);
      text(p1, year, 203, 229, 30);
    }
    text(p1, [d.birthPlace, d.birthProvince].filter(Boolean).join(", "), 260, 229, 170);
    text(p1, d.birthCountry, 459, 229, 104);
    text(p1, d.nationality, 101, 247, 228);

    const civilBox = { S: 423, C: 452.5, V: 480.5, D: 509, SP: 537.5 }[d.maritalStatus];
    if (civilBox) mark(p1, civilBox, 242);

    text(p1, d.fatherName, 115, 265, 186);
    text(p1, d.motherName, 386, 265, 177);

    text(p1, streetLine(d), 134, 284, 348);
    text(p1, d.number, 507, 284, 20);
    text(p1, [d.floor, d.door].filter(Boolean).join(" "), 551, 284, 13);
    text(p1, d.municipality, 98, 301, 235);
    text(p1, d.postcode, 361, 301, 66);
    text(p1, d.province, 475, 301, 88);
    text(p1, d.phone, 111, 319, 160);
    text(p1, d.email.toLowerCase(), 312, 319, 250);

    // Consent to electronic notifications (DEHú)
    if (d.exConsent) mark(p1, 52, 635.5);

    // ---- 4) Datos relativos a la solicitud (page 2) ----
    mark(p2, 72.5, 164); // 4.1 Número de Identidad de Extranjero (NIE)

    const reason = {
      economic: [72.5, 246],
      professional: [267, 246],
      social: [445, 246],
      other: [72, 271],
    }[d.exReason];
    if (reason) mark(p2, ...reason);
    text(p2, d.exReasonDetail, 113, 296, 432);

    const place = { office: 72, police: 267, consulate: 480 }[d.exPlace];
    if (place) mark(p2, place, 360.5);

    const situation = { stay: 72, residence: 231.5 }[d.exSituation];
    if (situation) mark(p2, situation, 421);

    // Place and date of signature
    const now = new Date();
    text(p2, d.signPlace, 260, 504, 92);
    text(p2, String(now.getDate()), 367, 504, 15);
    text(p2, MONTHS_ES[now.getMonth()], 400, 504, 74);
    text(p2, String(now.getFullYear()), 490, 504, 27);

    // Footer: province the application is addressed to
    text(p2, d.province, 487, 810, 55);
  },
};


// "X1234567L" or "X-1234567-L" -> { letter: "X", digits: "1234567", control: "L" }
function splitNie(nie) {
  const m = nie.replace(/[\s-]/g, "").match(/^([XYZ])(\d{7})([A-Z])$/);
  return m && { letter: m[1], digits: m[2], control: m[3] };
}

function streetLine(d) {
  const extra = [
    d.portal && `PORTAL ${d.portal}`,
    d.block && `BLOQUE ${d.block}`,
    d.stair && `ESC. ${d.stair}`,
  ].filter(Boolean).join(", ");
  return [`${d.streetType} ${d.streetName}`, extra].filter(Boolean).join(", ");
}
