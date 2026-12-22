"""Builds geo.js: the airport list and the land outline for the route map.

    npm install
    python3 tools/make-geo.py path/to/airports.csv [output file, default geo.js]

airports.csv is the OurAirports download (public domain): https://ourairports.com/data/
"""
import csv,json,os,subprocess,sys
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
rows=list(csv.DictReader(open(sys.argv[1],encoding='utf8')))
ok=[r for r in rows if len(r['iata_code'])==3 and r['iata_code'].isalpha() and r['scheduled_service']=='yes']
L=[r for r in ok if r['type']=='large_airport']
extra=set("MLE AUA PLS SXM JTR JMK ZNZ BOB CUR BON GCM NAS FPO UVF SLU BGI GND ANU SKB STT STX EYW HHH ACK MVY ASE JAC EGE HDN MTJ SUN FCA BZN OGG KOA LIH ITO CZM LIR SJO BZE RTB HOG VRA CCC SNU HAV PUJ POP LRM SDQ MBJ KIN RAK FEZ AGA ESU SSH HRG LXR ASW ETM JRO SEZ MRU RUN NAN PPT RAR DPS LOP USM HKT KBV CNX PQC DAD CXR SGN REP LPQ IBZ MAH PMI TFS LPA ACE FUE FNC PDL TIV DBV SPU ZAD HER CHQ RHO KGS CFU ZTH OLB CAG CTA PMO NAP VCE FLR PSA BRI SZG INN CMF KEF AEY FAE LYR IVL RVN KTT TOS BOO ALF LCY BOD NCE BIQ AJA BIA CUZ IGU GPS USH FTE BRC MDZ PTY CTG SMR BAQ MID CUN SJD PVR ZIH HUX OAX LTO MRY PSP SBA HPN ISP SWF LGA EWR JFK BUR SNA LGB OAK SJC MDW DAL HOU SFB PIE SRQ RSW PBI FLL JNU KTN SIT YQB YYC YLW YXE YHZ VFA LVI WDH MUB BBK HDS MQP PLZ GRJ ZQN DUD HBA HTI PPP AYQ BME CNS OOL MCY SBH AXA EIS VIJ TAB".split())
have={r['iata_code'] for r in L}
M=[r for r in ok if r['iata_code'] in extra-have]
print(len(L),len(M),sorted(extra-have-{r['iata_code'] for r in M}))
fix=dict(ATH='Athens',NRT='Tokyo Narita',HND='Tokyo Haneda',DPS='Bali',PLS='Turks & Caicos',AUA='Aruba',CUR='Curaçao',GCM='Grand Cayman',SXM='St Maarten',HNL='Honolulu',KEF='Reykjavik',LGW='London Gatwick',LHR='London Heathrow',STN='London Stansted',LTN='London Luton',LCY='London City',JFK='New York JFK',LGA='New York LaGuardia',EWR='Newark',CDG='Paris',ORY='Paris Orly',BVA='Paris Beauvais',MXP='Milan',LIN='Milan Linate',KIX='Osaka',ZNZ='Zanzibar',JRO='Kilimanjaro',SEZ='Seychelles',MRU='Mauritius',BOB='Bora Bora',PPT='Tahiti',LIR='Liberia, Costa Rica',OGG='Maui',KOA='Kona',LIH='Kauai',JTR='Santorini',JMK='Mykonos',IAD='Washington Dulles',DCA='Washington',ICN='Seoul',PVG='Shanghai',PEK='Beijing',GIG='Rio de Janeiro',EZE='Buenos Aires',SJD='Los Cabos',PVR='Puerto Vallarta',SFB='Orlando Sanford',MDW='Chicago Midway',ORD='Chicago',IST='Istanbul',SAW='Istanbul Sabiha',NCE='Nice',BGI='Barbados',UVF='St Lucia',NAS='Nassau',MBJ='Montego Bay',CMN='Casablanca',RAK='Marrakesh',LIM='Lima',CUZ='Cusco',CPT='Cape Town',JNB='Johannesburg',AKL='Auckland',ZQN='Queenstown',NAN='Fiji',PMI='Palma',FNC='Madeira',CTG='Cartagena',ETM='Eilat',HKT='Phuket',USM='Koh Samui',MCO='Orlando',DFW='Dallas',CVG='Cincinnati',BSL='Basel',GVA='Geneva',MLE='Maldives',BER='Berlin',FCO='Rome',CIA='Rome Ciampino',YYZ='Toronto',YUL='Montreal',SVO='Moscow',BKK='Bangkok',DMK='Bangkok Don Mueang',SIN='Singapore',HKG='Hong Kong',KUL='Kuala Lumpur',CGK='Jakarta',MEL='Melbourne',SYD='Sydney',DOH='Doha',AUH='Abu Dhabi',DXB='Dubai',DWC='Dubai World Central',TLV='Tel Aviv',AMM='Amman',CAI='Cairo')
out=[]
for r in sorted(L+M,key=lambda r:r['iata_code']):
    c=r['municipality'] or r['name']
    c=fix.get(r['iata_code']) or c.split('(')[0].split('/')[0].split(',')[0].strip()
    out.append('|'.join([r['iata_code'],c,r['iso_country'],'%.1f'%float(r['latitude_deg']),'%.1f'%float(r['longitude_deg'])]))
import re
topo=json.loads(subprocess.check_output(['node','-e','''
const t=JSON.parse(require("fs").readFileSync("node_modules/world-atlas/land-110m.json"));
const g=require("topojson-client").feature(t,t.objects.land);process.stdout.write(JSON.stringify(g))'''],cwd=ROOT))
fs=topo.get('features',[topo])
d='';n=0
for f in fs:
    g=f['geometry'];P=[g['coordinates']] if g['type']=='Polygon' else g['coordinates']
    for p in P:
        for ring in p:
            if all(c[1]<-59 for c in ring):continue
            u=[list(ring[0])]
            for c in ring[1:]:
                x=c[0]
                while x-u[-1][0]>180:x-=360
                while u[-1][0]-x>180:x+=360
                u.append([x,c[1]])
            ring=u
            f1=lambda v:('%.1f'%v).rstrip('0').rstrip('.') if '.' in '%.1f'%v else '%.1f'%v
            d+='M'+'L'.join(f1(c[0])+' '+f1(-c[1]) for c in ring[:-1])+'Z';n+=len(ring)
print(n,len(d))
js='''// Geography used by the route map and the airport picker.
// Airports: OurAirports (public domain). One line each: code|city|country|lat|lon
const AIRPORT_ROWS = `
%s
`;
// World land outline: Natural Earth 1:110m (public domain), as an SVG path in plain
// longitude / negative latitude degrees.
const LAND = "%s";
'''%('\n'.join(out),d)
open(sys.argv[2] if len(sys.argv)>2 else os.path.join(ROOT,'geo.js'),'w',encoding='utf8').write(js)
print(len(js))
for k in ['JFK','LHR','FCO','CDG','MLE','CUN','TLV','NRT','MIA','DPS','MCO','AUA','PUJ','EWR','ATH','BCN','DXB','BKK','ZRH','HNL','PLS']:
    print([o for o in out if o.startswith(k+'|')])
