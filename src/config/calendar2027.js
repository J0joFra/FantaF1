// ─── CALENDARIO 2027 (provvisorio, nell'app) ─────────────────────────────────
// Dal calendario ufficiale pubblicato su formula1.com. Serve al conto alla
// rovescia di fine stagione finché il 2027 non è nel database: quando F1DB lo
// pubblica, update_db.py lo carica e l'app usa quello (vedi getNextRace).
//
// Le date sono quelle delle gare (la domenica; Las Vegas il sabato sera locale,
// cioè domenica in UTC). Gli orari in UTC non sono ancora ufficiali: sono quelli
// dell'ultima edizione corsa su ogni circuito; Portogallo e Turchia, assenti dal
// 2021, alle 15:00 locali. `iso` è il codice della bandiera.
export const CALENDAR_2027 = [
  { round: 1,  name: 'Bahrain Grand Prix',        iso: 'bh', city: 'Sakhir',      startIso: '2027-03-14T15:00:00Z' },
  { round: 2,  name: 'Saudi Arabian Grand Prix',  iso: 'sa', city: 'Jeddah',      startIso: '2027-03-21T17:00:00Z' },
  { round: 3,  name: 'Australian Grand Prix',     iso: 'au', city: 'Melbourne',   startIso: '2027-04-04T04:00:00Z' },
  { round: 4,  name: 'Japanese Grand Prix',       iso: 'jp', city: 'Suzuka',      startIso: '2027-04-11T05:00:00Z' },
  { round: 5,  name: 'Chinese Grand Prix',        iso: 'cn', city: 'Shanghai',    startIso: '2027-04-18T07:00:00Z' },
  { round: 6,  name: 'Miami Grand Prix',          iso: 'us', city: 'Miami',       startIso: '2027-05-02T17:00:00Z' },
  { round: 7,  name: 'Grand Prix du Canada',      iso: 'ca', city: 'Montréal',    startIso: '2027-05-23T20:00:00Z' },
  { round: 8,  name: 'Grand Prix de Monaco',      iso: 'mc', city: 'Monaco',      startIso: '2027-06-06T13:00:00Z' },
  { round: 9,  name: 'Grande Prémio de Portugal', iso: 'pt', city: 'Portimão',    startIso: '2027-06-20T14:00:00Z' },
  { round: 10, name: 'British Grand Prix',        iso: 'gb', city: 'Silverstone', startIso: '2027-07-04T14:00:00Z' },
  { round: 11, name: 'Austrian Grand Prix',       iso: 'at', city: 'Spielberg',   startIso: '2027-07-11T13:00:00Z' },
  { round: 12, name: 'Belgian Grand Prix',        iso: 'be', city: 'Spa',         startIso: '2027-07-25T13:00:00Z' },
  { round: 13, name: 'Hungarian Grand Prix',      iso: 'hu', city: 'Budapest',    startIso: '2027-08-01T13:00:00Z' },
  { round: 14, name: "Gran Premio d'Italia",      iso: 'it', city: 'Monza',       startIso: '2027-09-05T13:00:00Z' },
  { round: 15, name: 'Gran Premio de España',     iso: 'es', city: 'Madrid',      startIso: '2027-09-12T13:00:00Z' },
  { round: 16, name: 'Azerbaijan Grand Prix',     iso: 'az', city: 'Baku',        startIso: '2027-09-26T11:00:00Z' },
  { round: 17, name: 'Turkish Grand Prix',        iso: 'tr', city: 'Istanbul',    startIso: '2027-10-03T12:00:00Z' },
  { round: 18, name: 'Singapore Grand Prix',      iso: 'sg', city: 'Singapore',   startIso: '2027-10-10T12:00:00Z' },
  { round: 19, name: 'United States Grand Prix',  iso: 'us', city: 'Austin',      startIso: '2027-10-24T20:00:00Z' },
  { round: 20, name: 'Gran Premio de México',     iso: 'mx', city: 'Mexico City', startIso: '2027-10-31T20:00:00Z' },
  { round: 21, name: 'Grande Prêmio de São Paulo',iso: 'br', city: 'São Paulo',   startIso: '2027-11-07T17:00:00Z' },
  { round: 22, name: 'Las Vegas Grand Prix',      iso: 'us', city: 'Las Vegas',   startIso: '2027-11-21T04:00:00Z' },
  { round: 23, name: 'Qatar Grand Prix',          iso: 'qa', city: 'Lusail',      startIso: '2027-12-05T16:00:00Z' },
  { round: 24, name: 'Abu Dhabi Grand Prix',      iso: 'ae', city: 'Abu Dhabi',   startIso: '2027-12-12T13:00:00Z' },
];
