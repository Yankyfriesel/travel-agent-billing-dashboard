// Sample books, shown only until the agency starts its own. Built in memory around today's
// date and never saved. In Hebrew the words come from hebrew.js, by the English ones. The people, hotels and prices are invented; phone numbers are 555.
function sampleBooks(t = today()) {
  const people = [
    ['Elena Marsh', 'person', 'elena.marsh@example.com', '(555) 014-2210', 'Aisle, vegetarian', 610],
    ['The Okafor family', 'person', 'n.okafor@example.com', '(555) 014-7741', 'Four seats together', 900],
    ['Harbor & Finch LLP', 'company', 'travel@harborfinch.example.com', '(555) 014-3300', 'Refundable fares only', null],
    ['Daniel Reyes', 'person', 'd.reyes@example.com', '(555) 014-9082', 'Window', 210],
    ['Ruth and Sam Adler', 'person', 'adlers@example.com', '(555) 014-1187', 'Kosher meals', 1200],
    ['Priya Nair', 'person', 'priya.nair@example.com', '(555) 014-6625', 'Aisle, no nuts', 1500],
    ['Tom Whitfield', 'person', 'tom.w@example.com', '(555) 014-4419', 'Extra legroom', 95],
    ['Northside Choir', 'company', 'secretary@northsidechoir.example.com', '(555) 014-5150', 'Group of 18', null],
    ['Mina Sato', 'person', 'mina.sato@example.com', '(555) 014-8830', 'Window, front', 800],
    ['Grace Lindqvist', 'person', 'grace.l@example.com', '(555) 014-2764', '', 1100],
    ['Marcus Bell', 'person', 'marcus.bell@example.com', '(555) 014-3917', 'Late flights', 400],
    ['Coastline Studio', 'company', 'ops@coastline.example.com', '(555) 014-6008', 'Invoice monthly', null],
  ];
  const clients = people.map(([name, type, email, phone, prefs, exp], i) => ({ id: 'c' + i, name: tr(name), type, email, phone, prefs: prefs && tr(prefs), passportExpiry: exp ? addDays(t, exp) : '', passportCountry: exp ? 'US' : '', createdOn: addDays(t, -600 + i * 9) }));
  // client | trip | booked (days ago) | leaves (days from now) | nights | travellers | status | route | airline | flight | cabin | fare cost each | stay | stay cost per night | extras | share paid
  const T = `
0|Rome and the Amalfi Coast|41|9|10|2|ticketed|JFK-FCO|DL|182|Economy|612|Hotel Santa Lucia|188|ins tr ex plan tix|.5
1|Orlando with the children|33|5|7|5|ticketed|EWR-MCO|UA|1473|Economy|214|Lakeshore Family Resort|236|park tr tix|1
2|London partner meetings|12|3|4|2|ticketed|JFK-LHR|BA|178|Business|2380|The Aldwych Row|342|chauf lounge tix|0
3|Lisbon long weekend|19|24|4|1|confirmed|EWR-LIS|TP|202|Economy|438|Casa do Rio|142|ins|.4
4|Anniversary in the Maldives|64|31|12|2|confirmed|JFK-MLE|QR|702|Business|3240|Coral Atoll Villas|610|ins dine photo plan tr|.6
5|Bali retreat|27|46|14|1|confirmed|LAX-DPS|SQ|37|Economy|890|Ubud Garden Stay|96|ins ex esim visa|.5
6|Tokyo and Kyoto|50|62|11|2|confirmed|SFO-HND|NH|107|Premium|1360|Asakusa House|178|rail esim plan|.3
7|Vienna concert tour|88|74|8|18|confirmed|JFK-VIE|OS|88|Economy|574|Hotel Donauhof|96|ins event tr plan|.45
8|Santorini proposal trip|8|118|7|2|confirmed|BOS-JTR|A3|691|Economy|742|Caldera White|264|photo dine yacht|.25
10|Cancún all-inclusive|15|38|6|2|confirmed|ATL-CUN|DL|1826|Economy|286|Playa Serena|0|resort:1480 ins tr|.5
11|Berlin trade fair|6|52|5|3|confirmed|JFK-BER|LH|405|Economy|636|Hotel Spreeblick|154|tix lounge|0
9|Alaska cruise|21|150|7|2|quote||||||||cruise:2890 shore ins|0
3|Iceland ring road|4|85|8|2|quote|EWR-KEF|FI|622|Economy|418|||rv:1290 excess ins|0
0|Paris in spring|95|-52|6|2|ticketed|JFK-CDG|AF|7|Economy|528|Hôtel du Marais|204|ins event tr tix|1
1|Aruba beach week|140|-96|7|5|ticketed|JFK-AUA|B6|957|Economy|322|Palm Bay Suites|298|tr excur tix|1
2|Zurich client visit|76|-61|3|1|ticketed|JFK-ZRH|LX|15|Business|2610|Hotel Limmat|318|chauf tix|1
2|Chicago offsite|118|-101|2|6|ticketed|LGA-ORD|AA|343|Economy|168|Riverfront Tower|212|tix|1
4|Mediterranean cruise|230|-120|12|2|ticketed|JFK-BCN|IB|6250|Economy|604|||cruise:4980 shore ins medevac tr plan|1
5|Cape Town and safari|205|-88|13|2|ticketed|JFK-CPT|QR|1369|Economy|1040|Kloof Street House|168|tour:3900 ins esim medevac plan|1
6|Patagonia trek|260|-170|15|1|ticketed|MIA-EZE|LA|8|Economy|812|Estancia del Lago|138|tour:2350 ins gear|1
7|Prague festival trip|340|-240|6|22|ticketed|JFK-PRG|DL|210|Economy|548|Hotel Vltava|84|ins tr plan|1
8|Seoul food week|150|-70|8|1|ticketed|SFO-ICN|KE|24|Economy|864|Hanok Stay Bukchon|132|dine esim|1
9|Norway fjords|185|-130|9|2|ticketed|JFK-OSL|SK|908|Economy|566|Bryggen Inn|172|ferry rail ins plan|1
10|Las Vegas birthday|72|-44|3|4|ticketed|ATL-LAS|DL|1189|Economy|236|The Meridian Strip|148|event tix|1
11|Los Angeles shoot|58|-40|5|4|ticketed|JFK-LAX|B6|523|Economy|298|Venice Canal Lofts|226|car excess tix bag|.7
9|Dubai stopover|44|-14|4|2|ticketed|JFK-DXB|EK|202|Economy|702|Marina Heights|166|excur tr visa|.6
3|Barcelona match weekend|126|-83|3|3|ticketed|EWR-BCN|UA|120|Economy|486|Casa Gràcia|158|event tix|1
0|Marrakesh and the Atlas|300|-215|7|2|ticketed|JFK-RAK|AT|201|Economy|584|Riad Zellij|118|ins excur tr plan|1
1|Hawaii family reunion|385|-290|9|5|ticketed|LAX-HNL|HA|3|Economy|364|Waikiki Shores|276|car ins excur|1
5|Lima and Cusco|420|-330|10|1|ticketed|MIA-LIM|LA|2481|Economy|438|Casa Barranco|94|tour:1680 ins|1
4|Jerusalem and the Galilee|455|-380|11|2|ticketed|JFK-TLV|LY|8|Economy|918|Mamilla View|232|tour:2140 ins tr plan|1
8|Queenstown adventure|480|-400|12|1|ticketed|LAX-AKL|NZ|5|Economy|1120|Lakeside Lodge|146|active ins car|1
10|Nassau getaway|360|-330|4|2|cancelled|MIA-NAS|UP|202|Economy|188|Bay Street Inn|162|cancel|.08
11|Toronto workshop|395|-370|3|4|ticketed|LGA-YYZ|AC|715|Economy|226|King West Hotel|174|tix|1
2|Singapore conference|510|-470|5|2|ticketed|JFK-SIN|SQ|23|Business|4120|Marina Quarter|268|lounge chauf tix|1
7|Danube river cruise|284|-205|7|6|ticketed|JFK-BUD|LO|27|Economy|602|||river:9400 ins tr|1
0|Costa Rica rainforest|438|-360|8|2|ticketed|JFK-LIR|B6|1791|Economy|396|Casa Colibrí|188|ins excur car|1
8|Whistler ski week|425|-330|6|2|ticketed|SFO-YVR|AC|561|Economy|242|Blackcomb Lodge|284|active ins|1
6|Dolomites hut to hut|470|-385|9|1|ticketed|MIA-MXP|AZ|631|Economy|588|Rifugio Alto|112|tour:1420 ins|1
9|Edinburgh in August|505|-440|6|2|ticketed|JFK-EDI|DL|208|Economy|664|Old Town Rooms|198|event ins tix|1
1|Paris with the children|545|-470|6|5|ticketed|EWR-CDG|UA|57|Economy|498|Résidence Voltaire|232|park tr ins|1
5|Athens and Naxos|560|-455|10|2|ticketed|JFK-ATH|A3|601|Economy|712|Plaka House|128|ferry ins excur|1
4|Caribbean winter cruise|590|-500|10|2|ticketed||||||||cruise:5200 shore ins medevac plan|1
11|Miami product shoot|620|-600|4|6|ticketed|LGA-MIA|AA|1153|Economy|212|Collins Court|186|bag car tix|1
2|Frankfurt board week|655|-635|4|3|ticketed|JFK-FRA|LH|401|Business|2490|Main Quarter|296|chauf tix lounge|1
3|Mexico City food trip|690|-650|5|2|ticketed|EWR-MEX|AM|429|Economy|314|Casa Roma|118|dine ins|1
7|Salzburg singing week|530|-425|7|26|ticketed|JFK-MUC|LH|411|Economy|586|Gasthof Mirabell|92|ins event plan|1
10|Bell wedding in Jamaica|610|-480|5|22|ticketed|ATL-MBJ|DL|1925|Economy|318|Half Moon Cove|236|ins tr dine photo plan|1`.trim().split('\n').map(l => l.split('|'));

  // Extras: product, name on the invoice, supplier, quantity rule, cost, selling price
  const X = {
    ins: ['insurance', 'Comprehensive trip cover', 'Harbourline Insurance', 'pax', 96, 128], tr: ['transfer', 'Private airport transfers, both ways', 'CityLink Cars', 1, 118, 145],
    ex: ['excursion', 'Pompeii with a private guide', 'Campania Walks', 'pax', 92, 115], excur: ['excursion', 'Guided day trip', 'Local Days', 'pax', 84, 105],
    plan: ['plan', 'Trip planning', '', 1, 0, 150], tix: ['ticketing', 'Ticketing service', '', 'pax', 0, 40], park: ['park', 'Four-day park tickets', 'Park Direct', 'pax', 462, 498],
    chauf: ['chauffeur', 'Chauffeur, airport and meetings', 'Blackfriars Cars', 1, 390, 475], lounge: ['lounge', 'Business lounge, outbound', 'Lounge Access Co', 'pax', 42, 55],
    dine: ['dining', 'Chef’s table dinner', 'Concierge Table', 1, 240, 290], photo: ['photo', 'Two-hour photo session', 'Golden Hour Photo', 1, 310, 380],
    esim: ['esim', '10 GB travel eSIM', 'RoamCard', 'pax', 18, 26], visa: ['visa', 'Entry visa handling', 'Consular Desk', 'pax', 35, 80], rail: ['rail', '7-day rail pass', 'Rail Passes Direct', 'pax', 334, 372],
    event: ['event', 'Reserved seats', 'Stage Door Tickets', 'pax', 88, 104], yacht: ['yacht', 'Sunset catamaran, private', 'Aegean Sail', 1, 620, 720], excess: ['excess', 'Rental excess cover', 'Harbourline Insurance', 1, 64, 82],
    shore: ['shore', 'Shore excursion set', 'Port Days', 'pax', 285, 340], medevac: ['medevac', 'Medical evacuation plan', 'Harbourline Insurance', 'pax', 110, 134], ferry: ['ferry', 'Fjord ferry tickets', 'Fjordline', 'pax', 74, 84],
    car: ['car', 'Midsize car, full week', 'Roadway Rentals', 1, 342, 378], bag: ['bag', 'Two extra bags', 'JetBlue', 2, 70, 80], gear: ['gear', 'Expedition duffel', 'Trailhead Supply', 1, 88, 120],
    active: ['active', 'Guided canyon day', 'Southern Peaks', 1, 210, 245], cancel: ['cancelfee', 'Cancellation handling', '', 1, 0, 100],
    cruise: ['cruise', 'Balcony cabin', 'Blue Meridian Cruises', 1], river: ['river', 'Three river-view cabins', 'Blue Meridian Cruises', 1], tour: ['tour', 'Escorted small-group tour', 'Farfield Journeys', 'pax'], resort: ['resort', 'All-inclusive, ocean view', 'Playa Serena', 1], rv: ['rv', 'Two-berth motorhome', 'Nordic Campers', 1],
  };
  const COMM = { cruise: 1.15, river: 1.14, tour: 1.17, resort: 1.14, rv: 1.11 };
  const agents = ['Ana', 'Joel', 'Ana', 'Mei'];
  const bookings = T.map((r, i) => {
    const [ci, title, ago, inn, nights, pax, status, route, al, no, cls, fare, stay, rate, extras, paid] = r;
    const bookedOn = addDays(t, -ago), departOn = addDays(t, +inn), returnOn = addDays(departOn, +nights), settled = +ago > 30, id = 's' + i;
    const items = [];
    if (route) {
      const [fr, to] = route.split('-'), A = airport(fr), B = airport(to), mins = Math.round((gcKm(A, B) / 840 * 60 + 35) / 5) * 5;
      const leg = (day, from, dest, n, h, m) => {
        const dep = toDate(day + 'T' + p2(h) + ':' + p2(m)), arr = new Date(+dep + (mins + Math.round((dest.lo - from.lo) / 15) * 60) * 6e4);
        const f = d => ymd(d) + 'T' + p2(d.getHours()) + ':' + p2(d.getMinutes());
        return { al, no: String(n), fr: from.c, to: dest.c, dep: f(dep), arr: f(arr), cls, seat: +pax === 1 ? (11 + i % 20) + 'A' : '' };
      };
      const h = gcKm(A, B) > 5000 ? 17 + i % 5 : 7 + i % 6;
      items.push({ id: id + 'f', kind: 'flight', desc: plain(tr('{a} to {b}, return', { a: A.n, b: B.n })), supplier: AIRLINES.find(a => a.c === al).n, conf: 'QWERTYUPLKJHGFDSAZXCVBNM'.slice(i % 18, i % 18 + 3) + (100 + i * 37 % 900), qty: +pax, cost: +fare, sell: Math.round(+fare * (cls === 'Business' ? 1.07 : 1.06)), segs: [leg(departOn, A, B, +no, h, (i * 5) % 60), leg(returnOn, B, A, +no + 1, 10 + i % 5, (i * 10) % 60)], bags: tr(cls === 'Economy' ? '1 checked bag' : '2 checked bags') });
    }
    if (stay && +rate) { const rooms = Math.ceil(+pax / 2); items.push({ id: id + 'h', kind: +rate > 230 && +nights > 5 && +pax > 1 ? 'resort' : 'hotel', desc: tr(rooms > 1 ? '{n} nights, {r} rooms' : '{n} nights', { n: +nights, r: rooms }), supplier: stay, conf: 'H' + (48210 + i * 173), qty: +nights * rooms, cost: +rate, sell: Math.round(+rate / .88) }); }
    for (const e of extras.split(' ').filter(Boolean)) {
      const [k, c] = e.split(':'), [kind, desc, supplier, q, cost, sell] = X[k];
      items.push({ id: id + k, kind, desc: tr(desc), supplier, qty: q === 'pax' ? +pax : q, cost: c ? +c : cost, sell: c ? Math.round(+c * COMM[k] / 10) * 10 : sell });
    }
    for (const it of items) { it.paidOut = status !== 'quote' && !!it.cost && (+inn < 0 || (settled && i % 3 !== 1)); it.due = it.paidOut ? '' : addDays(departOn, +inn > 30 ? -30 : -2); it.keep = 'both'; }
    const b = { id, ref: 'T-' + (1034 - i * 1), clientId: 'c' + ci, title: tr(title), bookedOn, departOn, returnOn, pax: +pax, status, agent: tr(agents[i % 4]), items, payments: [], taxRate: 0, dueOn: addDays(bookedOn, 21) > addDays(departOn, -7) && +inn < 40 ? addDays(departOn, -2) : addDays(bookedOn, 30), notes: '' };
    const due = money(b).due, amt = r2(Math.round(due * +paid));
    if (amt > 0) b.payments = +paid === 1 && due > 2000 ? [{ id: id + 'p1', on: addDays(bookedOn, 1), amount: Math.round(due * .3), how: 'Card' }, { id: id + 'p2', on: addDays(bookedOn, Math.min(24, +ago)), amount: r2(due - Math.round(due * .3)), how: 'Bank transfer' }] : [{ id: id + 'p1', on: addDays(bookedOn, 1), amount: amt, how: 'Card' }];
    if (status === 'cancelled') b.payments = [{ id: id + 'p1', on: addDays(bookedOn, 1), amount: 100, how: 'Card' }];
    return b;
  });
  // Give references and invoice numbers in the order the trips were booked.
  [...bookings].sort((a, b) => a.bookedOn < b.bookedOn ? -1 : 1).forEach((b, i) => { b.ref = 'T-' + (1001 + i); if (b.status !== 'quote') { b.invoiceNo = 1001 + i; b.invoicedOn = b.bookedOn; } });
  return { clients, bookings, agency: { name: tr('Sample agency'), currency: 'USD', prefix: 'INV-', terms: 14, taxRate: 0, taxName: 'Tax' } };
}
