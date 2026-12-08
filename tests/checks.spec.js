// Tests for the typo checks on their own, without a browser page.
const { test, expect } = require("@playwright/test");
const { CHECKS, nieProblem, normaliseNie } = require("../js/checks.js");

test.describe("NIE check letter", () => {
  for (const nie of ["X1234567L", "Y1234567X", "Z1234567R", "x-1234567-l", "Y 1234567 X"]) {
    test(`accepts ${nie}`, () => expect(nieProblem(nie)).toBe(""));
  }
  test("rejects a wrong check letter", () => {
    expect(nieProblem("X1234567A")).toMatch(/last letter/);
  });
  test("rejects the wrong shape", () => {
    for (const nie of ["A1234567L", "X123456L", "12345678Z", "X12345678L"]) {
      expect(nieProblem(nie)).toMatch(/letter X, Y or Z/);
    }
  });
  test("tidies spaces, dots and dashes", () => {
    expect(normaliseNie(" y-1234.567 x ")).toBe("Y1234567X");
  });
  test("is required only when there is a TIE card", () => {
    expect(CHECKS.nie("", {})).toBe("");
    expect(CHECKS.nie("", { tieType: "T" })).toMatch(/TIE card/);
  });
});

test.describe("postcode", () => {
  test("accepts a Madrid postcode in Madrid", () => {
    expect(CHECKS.postcode("28009", { province: "MADRID" })).toBe("");
  });
  test("ignores accents and case in the province", () => {
    expect(CHECKS.postcode("29001", { province: "Málaga" })).toBe("");
  });
  test("catches a postcode from another province", () => {
    expect(CHECKS.postcode("08001", { province: "MADRID" })).toMatch(/start with 28/);
  });
  test("catches the wrong length and impossible prefixes", () => {
    expect(CHECKS.postcode("2800", {})).toMatch(/5 digits/);
    expect(CHECKS.postcode("99000", {})).toMatch(/01 to 52/);
  });
});

test.describe("other answers", () => {
  test("phone numbers", () => {
    expect(CHECKS.phone("612 345 678")).toBe("");
    expect(CHECKS.phone("+34612345678")).toBe("");
    expect(CHECKS.phone("0034 712345678")).toBe("");
    expect(CHECKS.phone("91234567")).toMatch(/9 digits/);
    expect(CHECKS.phone("912345678")).toMatch(/starts with 6 or 7/);
  });
  test("names", () => {
    expect(CHECKS.firstName("Seán")).toBe("");
    expect(CHECKS.surname1("Sm1th")).toMatch(/numbers/);
  });
  test("dates of birth", () => {
    expect(CHECKS.birthDate("1990-04-07")).toBe("");
    expect(CHECKS.birthDate("2999-01-01")).toMatch(/future/);
    expect(CHECKS.birthDate("1850-01-01")).toMatch(/year/);
  });
  test("emails and passports", () => {
    expect(CHECKS.email("name@example.com")).toBe("");
    expect(CHECKS.email("name@example")).toMatch(/email/);
    expect(CHECKS.passportNumber("PA1234567")).toBe("");
    expect(CHECKS.passportNumber("PA-123")).toMatch(/5 to 20/);
  });
  test("answers that depend on others", () => {
    expect(CHECKS.landlord("", { housing: "owner" })).toBe("");
    expect(CHECKS.landlord("", { housing: "rental" })).toMatch(/landlord/);
    expect(CHECKS.exReasonDetail("", { exReason: "other" })).toMatch(/why/);
    expect(CHECKS.contractUntil("2000-01-01", { housing: "rental" })).toMatch(/passed/);
  });
});
