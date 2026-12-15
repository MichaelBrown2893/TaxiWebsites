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
  sister: {
    name: 'Calvin Cab',
    url: 'https://calvincab.co.uk/',
    golfUrl: 'https://calvincab.co.uk/golf-course-taxi/',
  },
};

export type Fare = { destination: string; price: number; href?: string };

// Confirmed by the owner (Dec 2026): prices are fixed (not metered), per journey (each way, not return), cover the
// whole vehicle, and are the same whether the MG5 or a Renault Trafic is sent. The prices listed are the minimum
// ("from"): the exact fixed price depends on the customer's requirements, quoted on the booking form or by phone.
// The only listed extra is meet-and-greet.

export const airportFares: Fare[] = [
  { destination: 'Edinburgh Airport', price: 155, href: '/edinburgh-airport-to-st-andrews/' },
  { destination: 'Glasgow Airport', price: 200, href: '/glasgow-airport-to-st-andrews/' },
  // Aberdeen and Dundee have no pages of their own (owner's decision): listed in the fare tables only.
  { destination: 'Aberdeen Airport', price: 265 },
  { destination: 'Dundee Airport', price: 50 },
];

export const golfFares: Fare[] = [
  { destination: 'Carnoustie', price: 80, href: '/golf-transfers/carnoustie/' },
  { destination: 'Gleneagles', price: 169, href: '/golf-transfers/gleneagles/' },
];

export const localFaresViaSister: Fare[] = [
  { destination: 'Leuchars', price: 20 },
  { destination: 'Kingsbarns', price: 30 },
  { destination: 'Dundee', price: 40 },
];

export const meetAndGreetPrice = 20;

export const perMileRate = 3;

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
