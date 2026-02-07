// Map ISO 3166-1 alpha-2 codes to country names
const countryCodeToName: Record<string, string> = {
  US: "United States",
  GB: "United Kingdom",
  SE: "Sweden",
  DE: "Germany",
  FR: "France",
  IN: "India",
  NL: "Netherlands",
  LT: "Lithuania",
  IE: "Ireland",
  IT: "Italy",
  CA: "Canada",
  TR: "Turkey",
  ES: "Spain",
  PL: "Poland",
  AU: "Australia",
  BR: "Brazil",
  JP: "Japan",
  CN: "China",
  RU: "Russia",
  KR: "South Korea",
  MX: "Mexico",
  AR: "Argentina",
  ZA: "South Africa",
  NO: "Norway",
  DK: "Denmark",
  FI: "Finland",
  CH: "Switzerland",
  AT: "Austria",
  BE: "Belgium",
  PT: "Portugal",
  GR: "Greece",
  CZ: "Czech Republic",
  RO: "Romania",
  HU: "Hungary",
  NZ: "New Zealand",
  SG: "Singapore",
  TH: "Thailand",
  ID: "Indonesia",
  MY: "Malaysia",
  PH: "Philippines",
  VN: "Vietnam",
  IL: "Israel",
  SA: "Saudi Arabia",
  AE: "United Arab Emirates",
  EG: "Egypt",
  NG: "Nigeria",
  KE: "Kenya",
  CL: "Chile",
  CO: "Colombia",
  PE: "Peru",
  VE: "Venezuela",
  UA: "Ukraine",
  BY: "Belarus",
  HR: "Croatia",
  RS: "Serbia",
  BG: "Bulgaria",
  SK: "Slovakia",
  SI: "Slovenia",
  EE: "Estonia",
  LV: "Latvia",
  IS: "Iceland",
  LU: "Luxembourg",
  MT: "Malta",
  CY: "Cyprus",
};

// Reverse mapping: country names to codes
const countryNameToCode: Record<string, string> = Object.fromEntries(
  Object.entries(countryCodeToName).map(([code, name]) => [name, code]),
);

/**
 * Converts an ISO 3166-1 alpha-2 country code to a flag emoji
 */
function countryCodeToFlag(code: string): string {
  if (code.length !== 2) {
    return "🌍"; // Default globe emoji
  }

  const codePoints = code
    .toUpperCase()
    .split("")
    .map((char) => 127397 + char.charCodeAt(0));

  return String.fromCodePoint(...codePoints);
}

/**
 * Gets a flag emoji for a country name or code
 */
export function getCountryFlag(countryNameOrCode: string): string {
  // If it's already a 2-letter code, use it directly
  if (countryNameOrCode.length === 2 && /^[A-Z]{2}$/i.test(countryNameOrCode)) {
    return countryCodeToFlag(countryNameOrCode.toUpperCase());
  }

  // Try to find the code from the name
  const code = countryNameToCode[countryNameOrCode];
  if (code) {
    return countryCodeToFlag(code);
  }

  // Default globe emoji if we can't find a match
  return "🌍";
}

/**
 * Converts a country code to a full country name
 */
export function getCountryName(countryCodeOrName: string): string {
  // If it's already a full name (not a 2-letter code), return it
  if (countryCodeOrName.length > 2 || !/^[A-Z]{2}$/i.test(countryCodeOrName)) {
    // Check if it's already a known country name
    if (countryNameToCode[countryCodeOrName]) {
      return countryCodeOrName;
    }
    // Otherwise return as-is (might be a country name we don't have in our mapping)
    return countryCodeOrName;
  }

  // Convert code to name
  const name = countryCodeToName[countryCodeOrName.toUpperCase()];
  return name || countryCodeOrName;
}
