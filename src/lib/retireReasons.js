// ─── MOTIVI DEI RITIRI, TRADOTTI ─────────────────────────────────────────────
// F1DB salva il motivo in inglese (race_reason_retired). Qui ci sono tutti
// quelli comparsi dal 2020 in poi; un motivo che non è in tabella si mostra
// com'è, in inglese, invece di sparire. Per aggiungerne uno basta una riga.
//
//   [it, fr, es, de]
const T = {
  "Collision":                   ["Collisione", "Collision", "Colisión", "Kollision"],
  "Collision damage":            ["Danni da collisione", "Dégâts de collision", "Daños por colisión", "Kollisionsschaden"],
  "Accident":                    ["Incidente", "Accident", "Accidente", "Unfall"],
  "Accident damage":             ["Danni da incidente", "Dégâts d'accident", "Daños por accidente", "Unfallschaden"],
  "Accident in qualifying":      ["Incidente in qualifica", "Accident en qualifications", "Accidente en clasificación", "Unfall im Qualifying"],
  "Accident on formation lap":   ["Incidente nel giro di formazione", "Accident dans le tour de formation", "Accidente en la vuelta de formación", "Unfall in der Einführungsrunde"],
  "Car damaged in qualifying":   ["Auto danneggiata in qualifica", "Voiture endommagée en qualifications", "Coche dañado en clasificación", "Auto im Qualifying beschädigt"],
  "Spun off":                    ["Testacoda", "Tête-à-queue", "Trompo", "Dreher"],
  "Engine":                      ["Motore", "Moteur", "Motor", "Motor"],
  "Power unit":                  ["Power unit", "Groupe propulseur", "Unidad de potencia", "Antriebseinheit"],
  "Power loss":                  ["Perdita di potenza", "Perte de puissance", "Pérdida de potencia", "Leistungsverlust"],
  "Turbo":                       ["Turbo", "Turbo", "Turbo", "Turbo"],
  "Turbocharger":                ["Turbocompressore", "Turbocompresseur", "Turbocompresor", "Turbolader"],
  "Gearbox":                     ["Cambio", "Boîte de vitesses", "Caja de cambios", "Getriebe"],
  "Transmission":                ["Trasmissione", "Transmission", "Transmisión", "Kraftübertragung"],
  "Clutch":                      ["Frizione", "Embrayage", "Embrague", "Kupplung"],
  "Differential":                ["Differenziale", "Différentiel", "Diferencial", "Differenzial"],
  "Driveshaft hub":              ["Mozzo del semiasse", "Moyeu de transmission", "Buje del palier", "Antriebswellennabe"],
  "Brakes":                      ["Freni", "Freins", "Frenos", "Bremsen"],
  "Hydraulics":                  ["Idraulica", "Hydraulique", "Hidráulica", "Hydraulik"],
  "Suspension":                  ["Sospensioni", "Suspension", "Suspensión", "Aufhängung"],
  "Steering":                    ["Sterzo", "Direction", "Dirección", "Lenkung"],
  "Handling":                    ["Problemi di guidabilità", "Problèmes de tenue de route", "Problemas de manejo", "Fahrverhalten"],
  "Vibrations":                  ["Vibrazioni", "Vibrations", "Vibraciones", "Vibrationen"],
  "Chassis":                     ["Telaio", "Châssis", "Chasis", "Chassis"],
  "Undertray":                   ["Fondo", "Fond plat", "Fondo plano", "Unterboden"],
  "Front wing":                  ["Ala anteriore", "Aileron avant", "Alerón delantero", "Frontflügel"],
  "Rear wing":                   ["Ala posteriore", "Aileron arrière", "Alerón trasero", "Heckflügel"],
  "Broken seat":                 ["Sedile rotto", "Siège cassé", "Asiento roto", "Gebrochener Sitz"],
  "Electrical":                  ["Impianto elettrico", "Problème électrique", "Sistema eléctrico", "Elektrik"],
  "Electronics":                 ["Elettronica", "Électronique", "Electrónica", "Elektronik"],
  "Battery":                     ["Batteria", "Batterie", "Batería", "Batterie"],
  "Safety switch":               ["Interruttore di sicurezza", "Interrupteur de sécurité", "Interruptor de seguridad", "Sicherheitsschalter"],
  "Throttle":                    ["Acceleratore", "Accélérateur", "Acelerador", "Gaspedal"],
  "Overheating":                 ["Surriscaldamento", "Surchauffe", "Sobrecalentamiento", "Überhitzung"],
  "Cooling system":              ["Raffreddamento", "Refroidissement", "Refrigeración", "Kühlsystem"],
  "Radiator":                    ["Radiatore", "Radiateur", "Radiador", "Kühler"],
  "Water pressure":              ["Pressione dell'acqua", "Pression d'eau", "Presión del agua", "Wasserdruck"],
  "Water leak":                  ["Perdita d'acqua", "Fuite d'eau", "Fuga de agua", "Wasserleck"],
  "Coolant leak":                ["Perdita di liquido di raffreddamento", "Fuite de liquide de refroidissement", "Fuga de refrigerante", "Kühlmittelleck"],
  "Oil leak":                    ["Perdita d'olio", "Fuite d'huile", "Fuga de aceite", "Ölleck"],
  "Oil pressure":                ["Pressione dell'olio", "Pression d'huile", "Presión del aceite", "Öldruck"],
  "Fuel system":                 ["Alimentazione", "Système d'alimentation", "Sistema de combustible", "Kraftstoffsystem"],
  "Fuel pump":                   ["Pompa della benzina", "Pompe à essence", "Bomba de combustible", "Benzinpumpe"],
  "Fuel pressure":               ["Pressione della benzina", "Pression d'essence", "Presión de combustible", "Benzindruck"],
  "Fuel leak":                   ["Perdita di benzina", "Fuite d'essence", "Fuga de combustible", "Benzinleck"],
  "Puncture":                    ["Foratura", "Crevaison", "Pinchazo", "Reifenschaden"],
  "Puncture damage":             ["Danni da foratura", "Dégâts de crevaison", "Daños por pinchazo", "Schaden durch Reifenschaden"],
  "Tyre":                        ["Gomma", "Pneu", "Neumático", "Reifen"],
  "Tyre shortage":               ["Gomme esaurite", "Manque de pneus", "Falta de neumáticos", "Reifenmangel"],
  "Wheel":                       ["Ruota", "Roue", "Rueda", "Rad"],
  "Wheel nut":                   ["Dado della ruota", "Écrou de roue", "Tuerca de la rueda", "Radmutter"],
  "Pit stop issue":              ["Problema al pit stop", "Problème au stand", "Problema en el pit stop", "Boxenstopp-Problem"],
  "Mechanical":                  ["Guasto meccanico", "Problème mécanique", "Avería mecánica", "Technischer Defekt"],
  "Withdrew":                    ["Ritirato dalla squadra", "Retiré par l'équipe", "Retirado por el equipo", "Zurückgezogen"],
  "Injury":                      ["Infortunio", "Blessure", "Lesión", "Verletzung"],
  "Unwell":                      ["Indisposto", "Malade", "Indispuesto", "Unwohlsein"],
  // Squalifiche
  "Illegal skid block wear":     ["Usura irregolare del pattino", "Usure irrégulière du patin", "Desgaste irregular del patín", "Unzulässiger Plankenverschleiß"],
  "Car underweight":             ["Auto sotto il peso minimo", "Voiture sous le poids minimum", "Coche por debajo del peso mínimo", "Auto untergewichtig"],
  "Fuel sample":                 ["Campione di benzina non conforme", "Échantillon de carburant non conforme", "Muestra de combustible no conforme", "Kraftstoffprobe"],
  "Received outside assistance": ["Aiuto esterno non consentito", "Aide extérieure", "Ayuda externa", "Fremde Hilfe erhalten"],
};

const IDX = { it: 0, fr: 1, es: 2, de: 3 };

/** Il motivo del ritiro nella lingua dell'app; com'è, se non lo conosciamo. */
export function retireReason(reason, lang) {
  if (!reason) return reason;
  const i = IDX[lang];
  if (i == null) return reason;          // inglese (o lingua non prevista)
  return T[reason]?.[i] ?? reason;
}
