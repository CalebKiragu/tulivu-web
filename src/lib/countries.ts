import { getCountries, getCountryCallingCode, type CountryCode } from "libphonenumber-js/min";
import timezoneCountries from "./timezone-countries.json";

const names = new Intl.DisplayNames(["en"], { type: "region" });
export const countries = getCountries().map((code) => ({
  code, name: names.of(code) ?? code, dial: `+${getCountryCallingCode(code)}`,
})).sort((a, b) => a.name.localeCompare(b.name));

export function detectedCountry(): CountryCode | "" {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const region = new Intl.Locale(navigator.language).region;
  const likely = timezoneCountries[zone as keyof typeof timezoneCountries] ?? region;
  return countries.find(({ code }) => code === likely)?.code ?? "";
}
