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

// Confirmed by the owner (Dec 2026): fares are per journey (each way, not return), cover the whole vehicle, and cost
// the same whether the MG5 or a Renault Trafic is sent. The only extra is meet-and-greet.
// The student page splits fares per person because one fare covers the whole vehicle, up to 8 passengers.
// If the 8-seater ever costs more, set this to false: the split disappears.
export const fareCoversWholeVehicle = true;

export const airportFares: Fare[] = [
  { destination: 'Edinburgh Airport', price: 165, href: '/edinburgh-airport-to-st-andrews/' },
  { destination: 'Glasgow Airport', price: 210, href: '/glasgow-airport-to-st-andrews/' },
];

export const golfFares: Fare[] = [
  { destination: 'Carnoustie', price: 80, href: '/golf-transfers/carnoustie/' },
  { destination: 'Gleneagles', price: 150, href: '/golf-transfers/gleneagles/' },
];

export const localFaresViaSister: Fare[] = [
  { destination: 'Leuchars', price: 20 },
  { destination: 'Kingsbarns', price: 30 },
  { destination: 'Dundee', price: 40 },
];

export const meetAndGreetPrice = 20;

/** Each person's share when a fixed fare is split equally, to the penny. */
export function farePerPerson(price: number, people: number): number {
  return Math.round((price / people) * 100) / 100;
}
export const perMileRate = 3;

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
