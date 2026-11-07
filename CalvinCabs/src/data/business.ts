export const business = {
  name: 'Calvin Cab',
  // Parked by the owner; must be added to the footer before launch if Calvin Cab is a limited company.
  legalName: null as string | null,
  url: 'https://calvincab.co.uk',
  phone: { display: '01334 767676', href: 'tel:+441334767676' },
  address: {
    street: '23 Smithy Road',
    locality: 'Balmullo, St Andrews',
    region: 'Fife',
    postcode: 'KY16 0BG',
    country: 'GB',
  },
  areaServed: 'St Andrews and north-east Fife',
  hours: 'Any time, on demand or pre-booked',
  facebook: 'https://www.facebook.com/Calvincab1/',
  sister: {
    name: 'St Andrews Airport Transfer',
    url: 'https://www.standrewsairporttransfer.co.uk/',
  },
};

export type Fare = { destination: string; price: number };

// TODO(owner): confirm per vehicle or per person, MG5 vs Trafic price, one-way, and night/weekend rates.
export const localFares: Fare[] = [
  { destination: 'Leuchars', price: 20 },
  { destination: 'Kingsbarns', price: 30 },
  { destination: 'Dundee', price: 40 },
];

export const perMileRate = 3;

export const airportFaresViaSister: Fare[] = [
  { destination: 'Edinburgh Airport', price: 165 },
  { destination: 'Glasgow Airport', price: 210 },
];

export const fleet = [
  { name: 'MG5', passengers: 4 },
  { name: 'Renault Trafic', passengers: 8, count: 2 },
];

export const features = [
  'Room for golf clubs',
  'Luggage trailer for groups',
  'Electric or hybrid option',
  'Pay by card in the car',
];

export const paymentMethods = [
  'Cash',
  'Card in the car',
  'Online in advance',
  'Invoice or account',
  'Bank transfer',
];

export const driverChecks = [
  'Fife Council licensed',
  'PVG checked',
  'Local knowledge',
  'Regular vehicle inspections',
];
