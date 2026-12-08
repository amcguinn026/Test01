// Checks for typos and missing answers. Each check gets the field's trimmed
// value and all the answers, and returns a message to show, or "" if fine.
// Used in the browser (window.CHECKS) and by the automated tests (module.exports).

(function () {
  // Spanish province names (and common English spellings) -> postcode prefix.
  const PROVINCE_CODES = {
    "ALAVA": "01", "ARABA": "01", "ARABA/ALAVA": "01", "ALBACETE": "02", "ALICANTE": "03", "ALACANT": "03",
    "ALMERIA": "04", "AVILA": "05", "BADAJOZ": "06", "BALEARES": "07", "ILLES BALEARS": "07",
    "ISLAS BALEARES": "07", "BALEARIC ISLANDS": "07", "BARCELONA": "08", "BURGOS": "09", "CACERES": "10",
    "CADIZ": "11", "CASTELLON": "12", "CASTELLO": "12", "CIUDAD REAL": "13", "CORDOBA": "14",
    "A CORUNA": "15", "LA CORUNA": "15", "CORUNA": "15", "CUENCA": "16", "GIRONA": "17", "GERONA": "17",
    "GRANADA": "18", "GUADALAJARA": "19", "GIPUZKOA": "20", "GUIPUZCOA": "20", "HUELVA": "21",
    "HUESCA": "22", "JAEN": "23", "LEON": "24", "LLEIDA": "25", "LERIDA": "25", "LA RIOJA": "26",
    "RIOJA": "26", "LUGO": "27", "MADRID": "28", "MALAGA": "29", "MURCIA": "30", "NAVARRA": "31",
    "NAVARRE": "31", "OURENSE": "32", "ORENSE": "32", "ASTURIAS": "33", "PALENCIA": "34",
    "LAS PALMAS": "35", "PONTEVEDRA": "36", "SALAMANCA": "37", "SANTA CRUZ DE TENERIFE": "38",
    "TENERIFE": "38", "CANTABRIA": "39", "SEGOVIA": "40", "SEVILLA": "41", "SEVILLE": "41",
    "SORIA": "42", "TARRAGONA": "43", "TERUEL": "44", "TOLEDO": "45", "VALENCIA": "46",
    "VALLADOLID": "47", "BIZKAIA": "48", "VIZCAYA": "48", "BISCAY": "48", "ZAMORA": "49",
    "ZARAGOZA": "50", "SARAGOSSA": "50", "CEUTA": "51", "MELILLA": "52",
  };

  const NIE_LETTERS = "TRWAGMYFPDXBNJZSQVHLCKE";

  // Upper case, without accents: "Málaga" -> "MALAGA"
  function plain(s) {
    return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().trim();
  }

  function normaliseNie(nie) {
    return nie.replace(/[\s.-]/g, "").toUpperCase();
  }

  // An NIE is X, Y or Z, then 7 digits, then a check letter worked out from
  // the rest (X=0, Y=1, Z=2, then the number modulo 23).
  function nieProblem(raw) {
    const nie = normaliseNie(raw);
    const m = nie.match(/^([XYZ])(\d{7})([A-Z])$/);
    if (!m) return "An NIE is a letter X, Y or Z, then 7 digits, then a letter, e.g. X1234567L.";
    const number = Number("XYZ".indexOf(m[1]) + m[2]);
    if (NIE_LETTERS[number % 23] !== m[3]) {
      return "The last letter doesn't match the numbers. Please check your NIE.";
    }
    return "";
  }

  function isoToday() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  const NAME = (v) => (/\d/.test(v) ? "Names shouldn't contain numbers. Please check it." : "");

  const CHECKS = {
    firstName: NAME,
    surname1: NAME,
    surname2: NAME,
    fatherName: NAME,
    motherName: NAME,

    birthDate(v) {
      if (!v) return "";
      if (v > isoToday()) return "Your date of birth can't be in the future.";
      if (v < "1900-01-01") return "Please check the year of your date of birth.";
      return "";
    },

    passportNumber(v) {
      if (!v) return "";
      const p = v.replace(/\s/g, "");
      if (!/^[A-Za-z0-9]{5,20}$/.test(p)) return "A passport number is 5 to 20 letters and digits, without symbols.";
      return "";
    },

    nie(v, d) {
      if (!v) {
        return d.tieType ? "You have a TIE card, so please enter the NIE number printed on it." : "";
      }
      return nieProblem(v);
    },

    postcode(v, d) {
      if (!v) return "";
      if (!/^\d{5}$/.test(v)) return "A Spanish postcode has 5 digits, e.g. 28009.";
      const prefix = v.slice(0, 2);
      if (prefix < "01" || prefix > "52") return "Spanish postcodes start with 01 to 52. Please check it.";
      const expected = PROVINCE_CODES[plain(d.province || "")];
      if (expected && expected !== prefix) {
        return `Postcodes in ${d.province.trim()} start with ${expected}. Please check the postcode or the province.`;
      }
      return "";
    },

    phone(v) {
      if (!v) return "";
      const p = v.replace(/[\s-]/g, "").replace(/^(\+34|0034)/, "");
      if (!/^[67]\d{8}$/.test(p)) return "A Spanish mobile number has 9 digits and starts with 6 or 7.";
      return "";
    },

    email(v) {
      if (!v) return "";
      return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? "" : "Please check your email address, e.g. name@example.com.";
    },

    exReasonDetail(v, d) {
      return d.exReason === "other" && !v ? "Please explain briefly why you need the NIE." : "";
    },

    landlord(v, d) {
      return d.housing === "rental" && !v ? "Please give your landlord's name, as it appears on the contract." : "";
    },

    contractUntil(v, d) {
      if (!v || d.housing !== "rental") return "";
      return v < isoToday() ? "This date has passed. Please check your contract is still valid." : "";
    },
  };

  const api = { CHECKS, nieProblem, normaliseNie, PROVINCE_CODES };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else window.CHECKS = api;
})();
