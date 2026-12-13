// Checkout helpers for Pakistani addresses and phone numbers.

/**
 * A Pakistani mobile in the local 03XXXXXXXXX form, which couriers and the
 * store's confirmation calls use. Accepts +92 / 0092 / 92 prefixes, spaces
 * and dashes. Other international numbers (+ and 10-15 digits) are kept as
 * typed. Returns null for anything that can't be a reachable number.
 */
export function normalizePhone(input: string): string | null {
  const trimmed = input.trim();
  const digits = trimmed.replace(/\D+/g, '');

  let local: string | null = null;
  if (/^03\d{9}$/.test(digits)) local = digits;
  else if (/^923\d{9}$/.test(digits)) local = `0${digits.slice(2)}`;
  else if (/^00923\d{9}$/.test(digits)) local = `0${digits.slice(4)}`;
  else if (/^3\d{9}$/.test(digits)) local = `0${digits}`;
  if (local) return local;

  // Not Pakistani: allow a full international number.
  if (/^(\+|00)/.test(trimmed) && !/^(\+|00)92/.test(trimmed) && digits.length >= 10 && digits.length <= 15) {
    return `+${digits.replace(/^00/, '')}`;
  }
  return null;
}

/** Suggestions for the city field; any other city can still be typed. */
export const PAKISTAN_CITIES = [
  'Karachi', 'Lahore', 'Islamabad', 'Rawalpindi', 'Faisalabad', 'Multan', 'Peshawar', 'Quetta',
  'Gujranwala', 'Sialkot', 'Hyderabad', 'Bahawalpur', 'Sargodha', 'Sukkur', 'Larkana', 'Sheikhupura',
  'Rahim Yar Khan', 'Jhang', 'Dera Ghazi Khan', 'Gujrat', 'Sahiwal', 'Wah Cantt', 'Mardan', 'Kasur',
  'Okara', 'Mingora', 'Nawabshah', 'Chiniot', 'Kotli', 'Kamoke', 'Hafizabad', 'Sadiqabad',
  'Mirpur Khas', 'Burewala', 'Kohat', 'Khanewal', 'Dera Ismail Khan', 'Turbat', 'Muzaffargarh',
  'Abbottabad', 'Mandi Bahauddin', 'Shikarpur', 'Jacobabad', 'Jhelum', 'Khanpur', 'Khairpur',
  'Khuzdar', 'Pakpattan', 'Hub', 'Daska', 'Gojra', 'Muridke', 'Bahawalnagar', 'Samundri',
  'Jaranwala', 'Chishtian', 'Attock', 'Vehari', 'Kot Abdul Malik', 'Ferozwala', 'Chakwal',
  'Gujranwala Cantt', 'Kamalia', 'Umerkot', 'Ahmedpur East', 'Kot Addu', 'Wazirabad', 'Mansehra',
  'Layyah', 'Mirpur', 'Swabi', 'Chaman', 'Taxila', 'Nowshera', 'Khushab', 'Shahdadkot', 'Mianwali',
  'Jauharabad', 'Muzaffarabad', 'Gilgit', 'Skardu', 'Charsadda', 'Bannu', 'Haripur', 'Toba Tek Singh',
  'Narowal', 'Lodhran', 'Bhakkar', 'Badin', 'Thatta', 'Dadu', 'Ghotki', 'Tando Adam', 'Tando Allahyar',
];
