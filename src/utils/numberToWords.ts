import { localizeCurrencySymbol } from './persianDate.ts';

const FA_ONES = ['', 'یک', 'دو', 'سه', 'چهار', 'پنج', 'شش', 'هفت', 'هشت', 'نه'];
const FA_TEENS = ['ده', 'یازده', 'دوازده', 'سیزده', 'چهارده', 'پانزده', 'شانزده', 'هفده', 'هجده', 'نوزده'];
const FA_TENS = ['', '', 'بیست', 'سی', 'چهل', 'پنجاه', 'شصت', 'هفتاد', 'هشتاد', 'نود'];
const FA_HUNDREDS = ['', 'صد', 'دویست', 'سیصد', 'چهارصد', 'پانصد', 'ششصد', 'هفتصد', 'هشتصد', 'نهصد'];
const FA_SCALES = ['', 'هزار', 'میلیون', 'میلیارد', 'تریلیون', 'کوادریلیون'];

const EN_ONES = [
  '', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
  'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'
];
const EN_TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const EN_SCALES = ['', 'thousand', 'million', 'billion', 'trillion', 'quadrillion'];

export function normalizeNumericInput(value: string): string {
  return value
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632));
}

function convertChunkFa(n: number): string {
  const h = Math.floor(n / 100);
  const rem = n % 100;
  const parts: string[] = [];

  if (h > 0) parts.push(FA_HUNDREDS[h]);

  if (rem >= 10 && rem < 20) {
    parts.push(FA_TEENS[rem - 10]);
  } else {
    const t = Math.floor(rem / 10);
    const o = rem % 10;
    if (t > 0) parts.push(FA_TENS[t]);
    if (o > 0) parts.push(FA_ONES[o]);
  }

  return parts.join(' و ');
}

export function numberToPersianWords(num: number): string {
  if (!Number.isFinite(num)) return '';
  const rounded = Math.round(num);
  if (rounded === 0) return 'صفر';

  const isNeg = rounded < 0;
  let n = Math.abs(rounded);
  const chunkParts: string[] = [];
  let scaleIdx = 0;

  while (n > 0) {
    const chunk = n % 1000;
    if (chunk > 0) {
      const chunkWords = convertChunkFa(chunk);
      const scale = FA_SCALES[scaleIdx] || '';
      chunkParts.unshift(scale ? `${chunkWords} ${scale}` : chunkWords);
    }
    n = Math.floor(n / 1000);
    scaleIdx++;
  }

  const result = chunkParts.join(' و ');
  return isNeg ? `منفی ${result}` : result;
}

function convertChunkEn(n: number): string {
  const h = Math.floor(n / 100);
  const rem = n % 100;
  const parts: string[] = [];

  if (h > 0) parts.push(`${EN_ONES[h]} hundred`);

  if (rem > 0 && rem < 20) {
    parts.push(EN_ONES[rem]);
  } else if (rem >= 20) {
    const t = Math.floor(rem / 10);
    const o = rem % 10;
    parts.push(o > 0 ? `${EN_TENS[t]}-${EN_ONES[o]}` : EN_TENS[t]);
  }

  return parts.join(' ');
}

export function numberToEnglishWords(num: number): string {
  if (!Number.isFinite(num)) return '';
  const rounded = Math.round(num);
  if (rounded === 0) return 'Zero';

  const isNeg = rounded < 0;
  let n = Math.abs(rounded);
  const chunkParts: string[] = [];
  let scaleIdx = 0;

  while (n > 0) {
    const chunk = n % 1000;
    if (chunk > 0) {
      const chunkWords = convertChunkEn(chunk);
      const scale = EN_SCALES[scaleIdx] || '';
      chunkParts.unshift(scale ? `${chunkWords} ${scale}` : chunkWords);
    }
    n = Math.floor(n / 1000);
    scaleIdx++;
  }

  const joined = chunkParts.join(' ');
  const full = isNeg ? `minus ${joined}` : joined;
  return full.charAt(0).toUpperCase() + full.slice(1);
}

export function formatCurrencyWords(
  amount: number | undefined | null,
  currencySymbol: string = 'تومان',
  lang: 'fa' | 'en' = 'fa'
): string {
  if (amount === undefined || amount === null || !Number.isFinite(amount)) {
    return '';
  }

  const rounded = Math.round(amount);
  const displayCurrency = localizeCurrencySymbol(currencySymbol, lang);
  const words = lang === 'fa' ? numberToPersianWords(rounded) : numberToEnglishWords(rounded);

  if ((currencySymbol === 'ریال' || currencySymbol === 'IRR') && Math.abs(rounded) >= 10) {
    const tomanVal = Math.round(rounded / 10);
    const tomanWords = lang === 'fa' ? numberToPersianWords(tomanVal) : numberToEnglishWords(tomanVal);
    if (lang === 'fa') {
      return `${words} ریال (معادل ${tomanWords} تومان)`;
    }
    return `${words} IRR (eq. ${tomanWords} Toman)`;
  }

  return `${words} ${displayCurrency}`;
}
