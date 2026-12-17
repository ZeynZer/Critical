// Les dates sont celles du calendrier local des quêtes. Convertir les dates
// seules en jours entiers évite les écarts de 23 h ou 25 h au changement d'heure.
const dayNumber = day => Date.parse(day + 'T00:00:00Z') / 86400000;
export const milestones = [
  [1,'Étincelle','100 Voidium',100],
  [3,'Flamme orange','300 Voidium',300],
  [7,'Flamme bleue','Pack Étoile','etoile'],
  [14,'Flamme violette','1 000 Voidium',1000],
  [30,'Soleil','Couronne solaire'],
  [60,'Supernova','Pack Nébuleuse','nebuleuse'],
  [100,'Trou noir','Halo de singularité'],
  [365,'Galaxie','Spirale galactique']
];
export function advance(previous, day) {
  const gap = previous ? dayNumber(day) - dayNumber(previous.day) : 1;
  if (!(gap >= 1)) return null;
  const protectedDay = gap === 2 && !!previous.shield;
  const reset = gap > 1 && !protectedDay;
  const count = reset ? 1 : (previous?.count || 0) + 1;
  const record = previous?.record || 0;
  // Le record sert aussi de registre des paliers déjà reçus.
  const reward = count > record ? milestones.find(m => m[0] === count) : null;
  const shield = count % 7 === 0 || (!reset && !protectedDay && !!previous?.shield);
  const recent = [...(reset ? [] : previous?.recent || []), day].slice(-7);
  return {state:{day,count,record:Math.max(record,count),shield,recent},reset,protectedDay,reward};
}

// Objectif, seuil, durée, consigne, nom, règle, visuel du Codex.
const trials = [
  ['tier',7,90,'Crée un Soleil','Gravité lunaire','moon',3],
  ['chain',4,90,'Enchaîne 4 fusions','Réaction en chaîne','chain',8],
  ['score',3500,90,'Marque 3 500 points','Compression','narrow',5],
  ['tier',7,90,'Crée un Soleil','Éclipse','eclipse',10],
  ['fusions',25,60,'Réalise 25 fusions','Harmonie','fusion',6],
  ['score',2500,75,'Marque 2 500 points','Pluie solaire','solar',7],
  ['depth',2,90,'Atteins le secteur 3','Ascension','rise',9]
];
export function trial(day) {
  const n = dayNumber(day);
  return trials[((n % trials.length) + trials.length) % trials.length];
}
export const rules = {moon:'Gravité réduite',narrow:'Cuve resserrée',eclipse:'Prochains astres masqués',solar:'Davantage de planètes'};
