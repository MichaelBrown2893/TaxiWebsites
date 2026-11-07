export const business = {
  name: 'Back9Tours',
  // Parked by the owner; must be added to the footer before launch if the business is a limited company.
  legalName: null as string | null,
  url: 'https://www.back9tours.co.uk',
  // TODO(owner): confirm whether Back9Tours should have its own phone number and email address.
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
  areaServed: ['St Andrews', 'Fife', 'Scotland'],
  hours: 'Any time, pre-booked',
  family: {
    airport: { name: 'St Andrews Airport Transfer', url: 'https://www.standrewsairporttransfer.co.uk/' },
    local: { name: 'Calvin Cab', url: 'https://calvincab.co.uk/' },
  },
};

export type Fare = { destination: string; price: number; href?: string };

// TODO(owner): confirm per vehicle or per person, MG5 vs Trafic price, one-way, and night/weekend rates.
export const courseFares: Fare[] = [
  { destination: 'Kingsbarns', price: 30, href: '/courses/#st-andrews' },
  { destination: 'Carnoustie', price: 80, href: '/courses/#day-trips' },
  { destination: 'Gleneagles', price: 150, href: '/courses/#day-trips' },
];

export const airportFares: Fare[] = [
  { destination: 'Edinburgh Airport', price: 165 },
  { destination: 'Glasgow Airport', price: 210 },
];

export const meetAndGreetPrice = 20;
export const perMileRate = 3;

export function fareFor(fares: Fare[], destination: string): number {
  const fare = fares.find((item) => item.destination === destination);
  if (!fare) throw new Error(`No fare for ${destination}`);
  return fare.price;
}

export const standrewsCourses = [
  'The Old Course and the other St Andrews Links courses',
  'The Castle Course',
  "The Duke's",
  'Fairmont St Andrews',
  'Kingsbarns Golf Links',
];

export const fleet = [
  { name: 'MG5', passengers: 4 },
  { name: 'Renault Trafic', passengers: 8, count: 2 },
];

export const paymentMethods = ['Cash', 'Card in the car', 'Online in advance', 'Invoice or account', 'Bank transfer'];

export const driverChecks = ['Fife Council licensed', 'PVG checked', 'Local knowledge', 'Regular vehicle inspections'];
