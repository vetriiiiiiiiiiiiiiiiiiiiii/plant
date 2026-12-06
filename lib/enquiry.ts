/** Shared enquiry validation — used by the form (client) and the API route (server). */
export const INTERESTS = ['growing', 'robotics', 'partnership', 'investment', 'other'] as const;
export type Interest = (typeof INTERESTS)[number];

export type EnquiryInput = {
  name: string;
  company: string;
  email: string;
  phone: string;
  country: string;
  interest: string;
  message: string;
  locale?: string;
  website?: string; // honeypot
};

export type ErrorCode = 'required' | 'email' | 'phone' | 'tooLong' | 'tooShort';
export type FieldErrors = Partial<Record<keyof EnquiryInput, ErrorCode>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE = /^\+?[0-9\s().-]{6,20}$/;

/** ISO 3166-1 alpha-2 region codes, localised at runtime with Intl.DisplayNames. */
export const COUNTRIES =
  'AE SA QA KW BH OM AF AL DZ AD AO AG AR AM AU AT AZ BS BD BB BY BE BZ BJ BT BO BA BW BR BN BG BF BI KH CM CA CV CF TD CL CN CO KM CG CD CR CI HR CU CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FJ FI FR GA GM GE DE GH GR GD GT GN GW GY HT HN HK HU IS IN ID IR IQ IE IL IT JM JP JO KZ KE KI KR XK KG LA LV LB LS LR LY LI LT LU MO MG MW MY MV ML MT MH MR MU MX FM MD MC MN ME MA MZ MM NA NR NP NL NZ NI NE NG MK NO PK PW PS PA PG PY PE PH PL PT PR RO RU RW KN LC VC WS SM ST SN RS SC SL SG SK SI SB SO ZA SS ES LK SD SR SE CH SY TW TJ TZ TH TL TG TO TT TN TR TM TV UG UA GB US UY UZ VU VA VE VN YE ZM ZW'.split(' ');

export function validate(input: EnquiryInput): FieldErrors {
  const e: FieldErrors = {};
  const req = (k: keyof EnquiryInput, max: number) => {
    const v = (input[k] ?? '').trim();
    if (!v) e[k] = 'required';
    else if (v.length > max) e[k] = 'tooLong';
  };
  req('name', 120);
  req('email', 200);
  req('country', 4);
  req('interest', 20);
  req('message', 4000);
  if ((input.company ?? '').length > 160) e.company = 'tooLong';
  if (!e.email && !EMAIL.test(input.email.trim())) e.email = 'email';
  const phone = (input.phone ?? '').trim();
  if (phone && !PHONE.test(phone)) e.phone = 'phone';
  if (!e.country && !COUNTRIES.includes(input.country)) e.country = 'required';
  if (!e.interest && !(INTERESTS as readonly string[]).includes(input.interest)) e.interest = 'required';
  if (!e.message && input.message.trim().length < 10) e.message = 'tooShort';
  return e;
}
