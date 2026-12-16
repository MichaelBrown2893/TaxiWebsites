import prices from './prices.json';
import farePages from './fare-pages.json';
import { formatPounds } from '../lib/prices.mjs';

export const business = {
  name: 'St Andrews Airport Transfer',
  // Parked by the owner; must be added to the footer before launch if the business is a limited company.
  legalName: null as string | null,
  url: 'https://www.standrewsairporttransfer.co.uk',
  phone: { display: '07817 461979', href: 'tel:+447817461979' },
  landline: { display: '01334 767676', href: 'tel:+441334767676' },
  email: 'standrewsairporttransfer@gmail.com',
  address: {
    street: '23 Smithy Road',
    locality: 'Balmullo, St Andrews',
    region: 'Fife',
    postcode: 'KY16 0BG',
    country: 'GB',
  },
  areaServed: ['St Andrews', 'Fife', 'Edinburgh Airport', 'Glasgow Airport'],
  hours: 'Any time, pre-booked',
  facebook: 'https://www.facebook.com/StAndrewsAirportTransfer/',
  /** Google Analytics 4 Measurement ID (public, safe to commit). null = no analytics and no cookie banner.
   * Google's script only loads after a visitor accepts, and only on the live address (see Consent.astro). */
  ga4Id: 'G-BFFN6FDH28' as string | null,
  sister: {
    name: 'Calvin Cab',
    url: 'https://calvincab.co.uk/',
    golfUrl: 'https://calvincab.co.uk/golf-course-taxi/',
  },
};

export type Fare = { destination: string; price: number; href?: string };

// Confirmed by the owner (Dec 2026): prices are fixed (not metered), per journey (each way, not return) and cover the
// whole vehicle. They are NOT always the same for every vehicle, but the site doesn't mention that (owner's choice,
// Dec 2026). The prices listed are the minimum ("from"): the exact fixed price depends on the customer's requirements, quoted on the booking form or by phone.
// The only listed extra is meet-and-greet.

// The prices come from the owner's Google Sheet: scripts/prices.mjs checks it and writes src/data/prices.json, and
// a GitHub Action does that on a schedule and republishes the site. Pages for a fare are listed in fare-pages.json.
const pageFor = (fare: Fare): Fare => {
  const page = (farePages as Record<string, { href: string } | string>)[fare.destination];
  return typeof page === 'object' ? { ...fare, href: page.href } : { ...fare };
};

export const airportFares: Fare[] = prices.airport.map(pageFor);

export const golfFares: Fare[] = prices.golf.map(pageFor);

/** Local journeys, run by the sister company. */
export const localFaresViaSister: Fare[] = prices.local.map(pageFor);

export const meetAndGreetPrice = formatPounds(prices.meetAndGreet);

/** Display text: "3", or "2.50" if the owner sets pence. */
export const perMileRate = formatPounds(prices.perMile);

/** "A, B and C" */
export const listAnd = (items: string[]) => new Intl.ListFormat('en-GB', { type: 'conjunction' }).format(items);

export function fareFor(fares: Fare[], destination: string): number {
  const fare = fares.find((item) => item.destination === destination);
  if (!fare) throw new Error(`No fare for ${destination}`);
  return fare.price;
}

export const airportIncluded = [
  'Flight tracking, so your driver knows when you land',
  'Room for golf clubs and luggage',
  'Luggage trailer for groups',
];

/** Optional extras, shown apart from what's included. */
export const airportExtras = [`Meet-and-greet in arrivals with a name board: £${meetAndGreetPrice}`];

export const golfIncluded = [
  'Room for golf clubs',
  '8-seat Renault Trafics for groups',
  'Luggage trailer when you need more space',
];

export const fleet = [
  { name: 'MG5', passengers: 4 },
  { name: 'Renault Trafic', passengers: 8, count: 2 },
];

export const paymentMethods = ['Cash', 'Card in the car', 'Online when you book', 'Bank transfer', 'Invoice, for business accounts'];

/** One sentence for FAQs and fare cards. "Account" means a business that's set up to be invoiced, not a card account. */
export const paymentSummary =
  'Cash, card in the car, online when you book, or bank transfer. Businesses with an account can pay by invoice.';

export const driverChecks = ['Fife Council licensed', 'PVG checked', 'Local knowledge', 'Regular vehicle inspections'];

/** The email address split at the @, so pages can let it wrap there (user@<wbr>domain) instead of mid-word on phones. */
export const emailParts = (() => {
  const [user, domain] = business.email.split('@');
  return { user, domain };
})();
