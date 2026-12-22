// What a travel agency can sell. `earns` says how the money is made:
//   commission: r is the share of the selling price you keep, in %
//   markup:     r is what you add on top of your cost, in %
//   fee:        r is a starting amount; it costs you nothing to supply
// `usual` appears only where published trade figures back it. Every r is a starting point
// that the agency can change on the "What to sell" page.
const GROUPS = [
  { k: 'air', n: 'Getting there', i: 'plane' },
  { k: 'stay', n: 'Places to stay', i: 'bed-double' },
  { k: 'cruise', n: 'Cruises and boats', i: 'ship' },
  { k: 'ground', n: 'Getting around', i: 'car-front' },
  { k: 'do', n: 'Things to do', i: 'ticket' },
  { k: 'protect', n: 'Protection', i: 'shield-check' },
  { k: 'papers', n: 'Papers and connection', i: 'stamp' },
  { k: 'special', n: 'Special trips and extras', i: 'gift' },
  { k: 'fees', n: 'Your own fees', i: 'hand-coins' },
];

const PRODUCTS = [
  { k: 'flight', g: 'air', n: 'Flights', i: 'plane', earns: 'markup', r: 5, usual: 'Domestic economy often pays nothing, so add a ticketing fee', w: 'The anchor of most trips. Every other line hangs off it.' },
  { k: 'seat', g: 'air', n: 'Seats and cabin upgrades', i: 'armchair', earns: 'markup', r: 10, w: 'Long-haul, tall travellers, couples who want to sit together.' },
  { k: 'bag', g: 'air', n: 'Extra baggage', i: 'luggage', earns: 'markup', r: 10, w: 'Low-fare tickets, ski gear, long stays. Cheaper now than at the desk.' },
  { k: 'lounge', g: 'air', n: 'Airport lounge passes', i: 'coffee', earns: 'markup', r: 20, w: 'Layovers over three hours and early departures.' },
  { k: 'fast', g: 'air', n: 'Fast track and meet-and-greet', i: 'fast-forward', earns: 'markup', r: 20, w: 'Families, older travellers, tight connections.' },
  { k: 'charter', g: 'air', n: 'Private jets and charters', i: 'plane', earns: 'markup', r: 8, w: 'Groups, sports teams, clients who value time over price.' },
  { k: 'rail', g: 'air', n: 'Rail tickets and passes', i: 'train-front', earns: 'markup', r: 10, w: 'Any European or Japanese trip with more than one city.' },
  { k: 'ferry', g: 'air', n: 'Ferries and coaches', i: 'bus', earns: 'markup', r: 10, w: 'Island hopping and airport-to-resort links.' },

  { k: 'hotel', g: 'stay', n: 'Hotels', i: 'building-2', earns: 'commission', r: 10, usual: 'About 10% of the room rate', w: 'Ask on every flight-only booking.' },
  { k: 'resort', g: 'stay', n: 'All-inclusive resorts', i: 'tree-palm', earns: 'commission', r: 12, usual: 'Usually more than a hotel-only booking', w: 'Families and honeymooners who want one price up front.' },
  { k: 'villa', g: 'stay', n: 'Villas and apartments', i: 'house', earns: 'commission', r: 12, w: 'Groups of six or more, and stays over a week.' },

  { k: 'cruise', g: 'cruise', n: 'Ocean cruises', i: 'ship', earns: 'commission', r: 12, usual: 'About 10–18% of the fare; port charges and taxes usually pay nothing', w: 'Repeat clients. Offer next year’s sailing before this one leaves.' },
  { k: 'river', g: 'cruise', n: 'River cruises', i: 'ship', earns: 'commission', r: 12, w: 'Couples who have done ocean cruises and want something quieter.' },
  { k: 'shore', g: 'cruise', n: 'Shore excursions', i: 'map-pinned', earns: 'markup', r: 15, w: 'Every cruise, one per port. Book before the ship sells out.' },
  { k: 'yacht', g: 'cruise', n: 'Yacht and boat charters', i: 'sailboat', earns: 'markup', r: 12, w: 'Greece, Croatia, the Caribbean, and special birthdays.' },

  { k: 'car', g: 'ground', n: 'Car rental', i: 'car-front', earns: 'commission', r: 8, usual: 'About 5–10% of the rental', w: 'Fly-drive trips and villas outside town.' },
  { k: 'transfer', g: 'ground', n: 'Airport transfers', i: 'bus', earns: 'markup', r: 20, w: 'Every arrival without a rental car.' },
  { k: 'chauffeur', g: 'ground', n: 'Private drivers', i: 'key-round', earns: 'markup', r: 20, w: 'Business clients, weddings, wine regions.' },
  { k: 'rv', g: 'ground', n: 'Motorhomes', i: 'caravan', earns: 'commission', r: 10, w: 'National parks, New Zealand, Iceland.' },
  { k: 'parking', g: 'ground', n: 'Airport parking and hotels', i: 'square-parking', earns: 'commission', r: 10, w: 'Clients who drive to the airport for a morning flight.' },

  { k: 'tour', g: 'do', n: 'Escorted tours and packages', i: 'map-pinned', earns: 'commission', r: 14, usual: 'Often the best rates after insurance; luxury and group tours can pass 20%', w: 'First visits to a country, solo travellers, safaris.' },
  { k: 'excursion', g: 'do', n: 'Day trips and excursions', i: 'ticket', earns: 'markup', r: 15, w: 'Two per week of travel is a comfortable ask.' },
  { k: 'park', g: 'do', n: 'Theme parks and attractions', i: 'ferris-wheel', earns: 'markup', r: 8, w: 'Any trip with children. Timed entry sells out.' },
  { k: 'event', g: 'do', n: 'Concerts, theatre and sport', i: 'music', earns: 'markup', r: 12, w: 'Check what is on during their dates and suggest one.' },
  { k: 'active', g: 'do', n: 'Ski, golf and diving', i: 'snowflake', earns: 'markup', r: 12, w: 'Lift passes, lessons and gear with every ski booking.' },
  { k: 'dining', g: 'do', n: 'Dining and spa', i: 'utensils', earns: 'markup', r: 15, w: 'Anniversaries and honeymoons.' },

  { k: 'insurance', g: 'protect', n: 'Travel insurance', i: 'umbrella', earns: 'commission', r: 25, usual: 'About 20–30% from insurers, less through airlines and cruise lines', w: 'Every trip, every time. Record it if they decline. You may need a licence to sell it.' },
  { k: 'cfar', g: 'protect', n: 'Cancel-for-any-reason cover', i: 'rotate-ccw', earns: 'commission', r: 25, w: 'Expensive trips booked far ahead. Often must be added soon after deposit.' },
  { k: 'medevac', g: 'protect', n: 'Medical evacuation plans', i: 'ambulance', earns: 'commission', r: 15, w: 'Safaris, expeditions, cruises and older travellers.' },
  { k: 'excess', g: 'protect', n: 'Rental car excess cover', i: 'shield-check', earns: 'commission', r: 20, w: 'Every car rental. Far cheaper than the desk.' },

  { k: 'visa', g: 'papers', n: 'Visas and entry permits', i: 'stamp', earns: 'fee', r: 45, w: 'Check entry rules for every passport on the booking.' },
  { k: 'passport', g: 'papers', n: 'Passport renewal help', i: 'id-card', earns: 'fee', r: 60, w: 'Any passport with under six months left after the return date.' },
  { k: 'esim', g: 'papers', n: 'eSIM and roaming data', i: 'smartphone', earns: 'markup', r: 25, w: 'Every trip abroad. Easy yes, no luggage space.' },
  { k: 'fx', g: 'papers', n: 'Travel money', i: 'banknote', earns: 'markup', r: 2, w: 'A week before departure. Selling currency may need a licence.' },

  { k: 'group', g: 'special', n: 'Group travel', i: 'users', earns: 'commission', r: 12, w: 'Reunions, schools, faith groups, clubs. Ask for a free place per group.' },
  { k: 'wedding', g: 'special', n: 'Weddings and honeymoons', i: 'heart', earns: 'commission', r: 12, w: 'One couple can bring thirty guests, each with their own booking.' },
  { k: 'corporate', g: 'special', n: 'Business travel service', i: 'briefcase-business', earns: 'fee', r: 200, w: 'Local companies with regular trips. A monthly fee steadies your income.' },
  { k: 'photo', g: 'special', n: 'Holiday photographer', i: 'camera', earns: 'markup', r: 20, w: 'Proposals, honeymoons, family milestones.' },
  { k: 'gear', g: 'special', n: 'Luggage and travel gear', i: 'luggage', earns: 'markup', r: 30, w: 'First big trip, or a thank-you that carries your name.' },
  { k: 'gift', g: 'special', n: 'Gift vouchers', i: 'gift', earns: 'markup', r: 0, w: 'Holidays and weddings. Cash now, a new client later.' },

  { k: 'plan', g: 'fees', n: 'Trip planning fee', i: 'file-pen-line', earns: 'fee', r: 150, usual: 'Most advisors who charge ask about $100–$300', w: 'Custom trips. Take it before you start the research.' },
  { k: 'ticketing', g: 'fees', n: 'Ticketing fee', i: 'receipt', earns: 'fee', r: 40, w: 'Every air ticket, since the fare itself pays so little.' },
  { k: 'change', g: 'fees', n: 'Change fee', i: 'pencil', earns: 'fee', r: 50, w: 'When a client moves dates after ticketing.' },
  { k: 'cancelfee', g: 'fees', n: 'Cancellation fee', i: 'circle-x', earns: 'fee', r: 100, w: 'The one line that still counts when a booking is cancelled.' },
  { k: 'rush', g: 'fees', n: 'Rush and after-hours service', i: 'siren', earns: 'fee', r: 75, w: 'Travel inside seven days, or calls outside office hours.' },
  { k: 'other', g: 'fees', n: 'Something else', i: 'ellipsis', earns: 'markup', r: 10, w: 'Anything that does not fit another line.' },
];

const AIRLINES = 'AA American|DL Delta|UA United|B6 JetBlue|AS Alaska|WN Southwest|NK Spirit|F9 Frontier|HA Hawaiian|AC Air Canada|WS WestJet|AM Aeromexico|BA British Airways|VS Virgin Atlantic|EI Aer Lingus|AF Air France|KL KLM|LH Lufthansa|LX SWISS|OS Austrian|SN Brussels Airlines|AZ ITA Airways|IB Iberia|TP TAP Air Portugal|SK SAS|AY Finnair|FI Icelandair|DY Norwegian|LO LOT Polish|A3 Aegean|TK Turkish|LY El Al|U2 easyJet|FR Ryanair|W6 Wizz Air|VY Vueling|EK Emirates|QR Qatar Airways|EY Etihad|SV Saudia|RJ Royal Jordanian|MS EgyptAir|AT Royal Air Maroc|ET Ethiopian|KQ Kenya Airways|SA South African|AI Air India|6E IndiGo|SQ Singapore Airlines|CX Cathay Pacific|TG Thai|MH Malaysia Airlines|GA Garuda|VN Vietnam Airlines|PR Philippine Airlines|JL Japan Airlines|NH ANA|KE Korean Air|OZ Asiana|CI China Airlines|BR EVA Air|CA Air China|MU China Eastern|CZ China Southern|QF Qantas|VA Virgin Australia|NZ Air New Zealand|FJ Fiji Airways|LA LATAM|AV Avianca|CM Copa|G3 GOL|AD Azul|AR Aerolíneas Argentinas|BW Caribbean Airlines|UP Bahamasair'
  .split('|').map(s => ({ c: s.slice(0, 2), n: s.slice(3) }));
