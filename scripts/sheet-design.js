/*
 * Welt-Einstellung "Design der Bögen".
 *
 * Foundry wählt den Bogen eines Dokuments in dieser Reihenfolge: eigene
 * Zuweisung am Dokument, Welt-Vorgabe "core.sheetClasses", zuletzt der Bogen,
 * der sich als letzter mit "makeDefault" angemeldet hat. Melden mehrere
 * Setting-Module ihren Bogen so an, entscheidet ohne Welt-Vorgabe die
 * Ladereihenfolge. Die Einstellung schreibt die Welt-Vorgabe.
 *
 * Setting-Module melden ihre Designs über den Hook "argasBogenDesigns" an:
 *
 *   Hooks.on('argasBogenDesigns', (designs) => {
 *     designs.push({
 *       id: 'beispiel-design',
 *       label: 'Beispiel – Design',
 *       modul: 'id-des-moduls-mit-den-boegen',
 *       sheetClasses: { Actor: { character: 'swade.BogenKlasse' }, Item: { weapon: 'swade.ItemKlasse' } },
 *       tokenRing: 'id-des-token-rings',   // freiwillig
 *     });
 *   });
 */

const MODULE_ID = 'argas-swade-translation-german';
const DESIGN_EINSTELLUNG = 'bogenDesign';
const RING_EINSTELLUNG = 'bogenDesignTokenRing';
const NSC_EINSTELLUNG = 'bogenDesignNsc';
const DESIGN_HOOK = 'argasBogenDesigns';
const KEINE_VORGABE = 'keine';
const STANDARD = 'standard';

const STANDARD_TYPEN = {
  Actor: ['character', 'npc', 'vehicle'],
  Item: ['ability', 'action', 'ancestry', 'armor', 'consumable', 'edge', 'gear', 'hindrance', 'power', 'shield',
    'skill', 'weapon'],
};

// Kennung -> { id, label, sheetClasses, tokenRing }; das Standard-Design steht an erster Stelle.
const argaDesigns = new Map();

function argaBogenAngemeldet(dokument, typ, bogenId) {
  return typeof bogenId === 'string' && bogenId in (CONFIG[dokument]?.sheetClasses?.[typ] ?? {});
}

function argaDesignPaare(design) {
  const paare = [];
  for (const [dokument, typen] of Object.entries(design?.sheetClasses ?? {})) {
    for (const [typ, bogenId] of Object.entries(typen ?? {})) paare.push([dokument, typ, bogenId]);
  }
  return paare;
}

// Ein Eintrag gilt nur, wenn sein Modul aktiv und jeder genannte Bogen angemeldet ist.
function argaDesignGueltig(eintrag) {
  if (!eintrag || typeof eintrag.id !== 'string' || typeof eintrag.label !== 'string') return false;
  if (!eintrag.id || !eintrag.label || eintrag.id === KEINE_VORGABE || eintrag.id === STANDARD) return false;
  if (game.modules.get(eintrag.modul)?.active !== true) return false;
  const paare = argaDesignPaare(eintrag);
  return paare.length > 0 && paare.every(([dokument, typ, bogenId]) => argaBogenAngemeldet(dokument, typ, bogenId));
}

// Bogen des Systems für einen Typ. Meldet das System mehrere an (NSC), gilt wie
// bei Foundry der zuletzt angemeldete.
function argaSystemBogen(dokument, typ) {
  const eigene = Object.values(game.swade?.sheets ?? {});
  const treffer = Object.values(CONFIG[dokument]?.sheetClasses?.[typ] ?? {}).filter((b) => eigene.includes(b.cls));
  return treffer.length ? treffer[treffer.length - 1].id : null;
}

// Das Standard-Design deckt neben den festen Typen jeden Typ ab, den ein
// angemeldetes Design belegt; sonst bliebe dort beim Zurückstellen ein
// Setting-Bogen stehen.
function argaStandardDesign(angemeldete) {
  const typen = { Actor: new Set(STANDARD_TYPEN.Actor), Item: new Set(STANDARD_TYPEN.Item) };
  for (const design of angemeldete) {
    for (const [dokument, typ] of argaDesignPaare(design)) (typen[dokument] ??= new Set()).add(typ);
  }
  const sheetClasses = {};
  for (const [dokument, menge] of Object.entries(typen)) {
    for (const typ of menge) {
      const bogenId = argaSystemBogen(dokument, typ);
      if (bogenId) (sheetClasses[dokument] ??= {})[typ] = bogenId;
    }
  }
  return { id: STANDARD, label: 'Grundregelwerk (Standardbogen)', sheetClasses };
}

function argaDesignsSammeln() {
  const gemeldet = [];
  try { Hooks.callAll(DESIGN_HOOK, gemeldet); } catch (e) { console.error(`${MODULE_ID} | ${DESIGN_HOOK}`, e); }
  const gueltige = [];
  for (const eintrag of gemeldet) {
    if (!argaDesignGueltig(eintrag) || gueltige.some((d) => d.id === eintrag.id)) continue;
    gueltige.push({
      id: eintrag.id,
      label: eintrag.label,
      sheetClasses: foundry.utils.deepClone(eintrag.sheetClasses),
      tokenRing: typeof eintrag.tokenRing === 'string' ? eintrag.tokenRing : null,
    });
  }
  argaDesigns.clear();
  const standard = argaStandardDesign(gueltige);
  if (argaDesignPaare(standard).length) argaDesigns.set(STANDARD, standard);
  for (const design of gueltige) argaDesigns.set(design.id, design);
}

function argaWeltVorgabe() {
  try { return foundry.utils.deepClone(game.settings.get('core', 'sheetClasses') ?? {}); } catch (e) { return {}; }
}

function argaIstNsc(dokument, typ) {
  return dokument === 'Actor' && typ === 'npc';
}

// Kennung des Designs, dem die Welt-Vorgabe entspricht. Der NSC-Bogen zählt
// dabei nicht mit, weil ihn eine eigene Einstellung bestimmt.
function argaAktuellesDesign(vorgabe = argaWeltVorgabe()) {
  for (const design of argaDesigns.values()) {
    const paare = argaDesignPaare(design).filter(([dokument, typ]) => !argaIstNsc(dokument, typ));
    if (paare.length && paare.every(([dokument, typ, bogenId]) => vorgabe?.[dokument]?.[typ] === bogenId)) {
      return design.id;
    }
  }
  return KEINE_VORGABE;
}

// Typen, die das Design nicht nennt, erhalten den Bogen des Systems. So bleibt
// beim Wechsel zwischen zwei Designs kein Bogen des vorigen stehen.
function argaVorgabeMitDesign(vorgabe, design) {
  const neu = foundry.utils.deepClone(vorgabe ?? {});
  for (const quelle of [argaDesigns.get(STANDARD), design]) {
    for (const [dokument, typ, bogenId] of argaDesignPaare(quelle)) (neu[dokument] ??= {})[typ] = bogenId;
  }
  // Der Charakterbogen ersetzt den NSC-Bogen nur, wenn er auch für NSC angemeldet ist.
  const charakterbogen = design?.sheetClasses?.Actor?.character;
  if (argaNscAlsCharakter() && argaBogenAngemeldet('Actor', 'npc', charakterbogen)) {
    (neu.Actor ??= {}).npc = charakterbogen;
  }
  return neu;
}

// Entfernt nur Einträge, die auf einen Bogen eines bekannten Designs zeigen.
function argaVorgabeOhneDesigns(vorgabe) {
  const neu = foundry.utils.deepClone(vorgabe ?? {});
  const bekannte = new Set();
  for (const design of argaDesigns.values()) {
    for (const [, , bogenId] of argaDesignPaare(design)) bekannte.add(bogenId);
  }
  for (const [dokument, typ] of argaDesignPaare(argaDesigns.get(STANDARD))) {
    if (bekannte.has(neu[dokument]?.[typ])) delete neu[dokument][typ];
  }
  return neu;
}

function argaGleich(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

// Welt-Einstellungen melden ihre Änderung an jeden Client; geschrieben wird nur von einem.
function argaZustaendig() {
  try { return game.users.activeGM?.isSelf === true; } catch (e) { return false; }
}

function argaGewaehltesDesign() {
  try { return game.settings.get(MODULE_ID, DESIGN_EINSTELLUNG); } catch (e) { return KEINE_VORGABE; }
}

function argaRingGewuenscht() {
  try { return game.settings.get(MODULE_ID, RING_EINSTELLUNG) === true; } catch (e) { return false; }
}

function argaNscAlsCharakter() {
  try { return game.settings.get(MODULE_ID, NSC_EINSTELLUNG) === true; } catch (e) { return false; }
}

// Liefert true, wenn der Ring umgestellt wurde. Foundry übernimmt einen anderen
// Ring erst nach dem Neuladen.
async function argaRingAngleichen(design) {
  const ring = design?.tokenRing;
  if (!ring || !argaRingGewuenscht()) return false;
  if (!(ring in (CONFIG.Token?.ring?.configLabels ?? {}))) return false;
  if (game.settings.get('core', 'dynamicTokenRing') === ring) return false;
  await game.settings.set('core', 'dynamicTokenRing', ring);
  return true;
}

function argaNeuladenAnbieten() {
  try { foundry.applications.settings.SettingsConfig.reloadConfirm({ world: true }); } catch (e) {}
}

// Die Einstellungen werden im selben Formular gespeichert und melden ihre
// Änderung einzeln. Die Anlässe werden gesammelt und nach kurzer Wartezeit
// gemeinsam abgearbeitet; dann sind alle Werte geschrieben.
const argaAnlass = { design: false, nsc: false, ring: false };

let argaAnwendenLaeuft = false;

async function argaDesignAnwenden() {
  argaAnwendenLaeuft = true;
  try { await argaDesignAnwendenJetzt(); } finally { argaAnwendenLaeuft = false; }
}

async function argaDesignAnwendenJetzt() {
  const anlass = { ...argaAnlass };
  argaAnlass.design = argaAnlass.nsc = argaAnlass.ring = false;
  if (!argaZustaendig()) return;
  const wunsch = argaGewaehltesDesign();
  const vorgabe = argaWeltVorgabe();
  const geaendert = wunsch !== argaAktuellesDesign(vorgabe);
  // Nach jeder Änderung wird das Neuladen angeboten: Eine entfernte Vorgabe
  // stellt Foundry erst dann wieder her, und Bögen von Token-Akteuren und von
  // Gegenständen im Besitz eines Akteurs wechseln vorher nicht.
  let neuladen = false;
  let neu = null;
  if (wunsch === KEINE_VORGABE) {
    if (geaendert) neu = argaVorgabeOhneDesigns(vorgabe);
  } else if (argaDesigns.has(wunsch) && (geaendert || anlass.nsc)) {
    neu = argaVorgabeMitDesign(vorgabe, argaDesigns.get(wunsch));
  }
  if (neu && !argaGleich(neu, vorgabe)) {
    await game.settings.set('core', 'sheetClasses', neu);
    neuladen = true;
  }
  if (geaendert || anlass.ring) neuladen = (await argaRingAngleichen(argaDesigns.get(wunsch))) || neuladen;
  if (neuladen) argaNeuladenAnbieten();
}

// Die Welt-Vorgabe lässt sich auch über Foundrys Standardbögen oder ein Makro
// ändern. Der gespeicherte Wert folgt deshalb dem tatsächlichen Stand. Das Nachziehen selbst darf die Vorgabe nicht anwenden: Zwischen Nachziehen und
// entprelltem Anwenden kann sie schon wieder geändert worden sein.
let argaAbgleichLaeuft = false;
async function argaDesignAbgleichen() {
  if (!argaZustaendig()) return;
  // Eine anstehende oder laufende Auswahl hat Vorrang; ihr Schreiben der
  // Welt-Vorgabe stößt den Abgleich erneut an.
  if (argaAnlass.design || argaAnwendenLaeuft) return;
  const stand = argaAktuellesDesign();
  if (argaGewaehltesDesign() === stand) return;
  argaAbgleichLaeuft = true;
  try { await game.settings.set(MODULE_ID, DESIGN_EINSTELLUNG, stand); } catch (e) {} finally { argaAbgleichLaeuft = false; }
}

function argaDesignEinstellungenRegistrieren() {
  const choices = { [KEINE_VORGABE]: 'Keine Vorgabe' };
  for (const design of argaDesigns.values()) choices[design.id] = design.label;
  const entprellt = foundry.utils.debounce(() => argaDesignAnwenden(), 150);
  const anwenden = (anlass) => { argaAnlass[anlass] = true; entprellt(); };
  game.settings.register(MODULE_ID, DESIGN_EINSTELLUNG, {
    name: 'Design der Bögen',
    hint: 'Sofern weitere Module aus der Arga\'s Translation - Reihe aktiviert sind, kann hier das Design für Charakterbögen, Fahrzeuge und Gegenstände gewählt werden. Wird „Keine Vorgabe“ gewählt, entscheidet Foundry meist anhand der Ladereihenfolge über das verwendete Design. Manuell bereits zugewiesene Designs bleiben erhalten. Einzelne Bögen lassen sich weiterhin in den Kern-Einstellungen unter „Standardblätter“ festlegen. Ein zum Design gehörender Token-Ring wird nur umgestellt, wenn dies weiter unten ausdrücklich ausgewählt wurde.',
    scope: 'world',
    config: true,
    type: String,
    choices,
    default: KEINE_VORGABE,
    onChange: () => { if (!argaAbgleichLaeuft) anwenden('design'); },
  });
  game.settings.register(MODULE_ID, NSC_EINSTELLUNG, {
    name: 'NSC verwenden den Charakterbogen',
    hint: 'Nichtspielercharaktere erhalten den Charakterbogen des gewählten Designs statt des kompakten NSC-Bogens des Grundregelwerks. Wirkt nur, wenn oben ein Design gewählt ist.',
    scope: 'world',
    config: true,
    type: Boolean,
    default: false,
    onChange: () => anwenden('nsc'),
  });
  game.settings.register(MODULE_ID, RING_EINSTELLUNG, {
    name: 'Token-Ring ebenfalls umstellen',
    hint: 'Stellt mit dem Design der Bögen auch das Aussehen des dynamischen Token-Rings um, sofern das gewählte Design einen eigenen Ring mitbringt. Das betrifft nur Token, bei denen der Ring eingeschaltet ist.',
    scope: 'world',
    config: true,
    type: Boolean,
    default: false,
    onChange: (wert) => { if (wert === true) anwenden('ring'); },
  });
}

Hooks.once('ready', () => {
  // Bögen sind erst nach dem Hook "setup" in CONFIG eingetragen.
  argaDesignsSammeln();
  argaDesignEinstellungenRegistrieren();
  argaDesignAbgleichen();

  const abgleichen = foundry.utils.debounce(() => argaDesignAbgleichen(), 300);
  const beiVorgabe = (einstellung) => { if (einstellung?.key === 'core.sheetClasses') abgleichen(); };
  Hooks.on('createSetting', beiVorgabe);
  Hooks.on('updateSetting', beiVorgabe);
});

// Das Formular zeigt den tatsächlichen Stand, auch wenn der gespeicherte Wert noch nicht nachgezogen ist.
Hooks.on('renderSettingsConfig', (app, element) => {
  const wurzel = (element instanceof HTMLElement) ? element : (element?.[0] ?? app?.element);
  const auswahl = wurzel?.querySelector?.(`select[name="${MODULE_ID}.${DESIGN_EINSTELLUNG}"]`);
  if (!auswahl) return;
  auswahl.value = argaAktuellesDesign();
  argaDesignAbgleichen();

  // Ohne gewähltes Design haben die beiden Häkchen keine Wirkung.
  const haekchen = [NSC_EINSTELLUNG, RING_EINSTELLUNG]
    .map((name) => wurzel.querySelector(`input[name="${MODULE_ID}.${name}"]`))
    .filter(Boolean);
  const ausgrauen = () => {
    const ohne = auswahl.value === KEINE_VORGABE;
    for (const feld of haekchen) {
      feld.disabled = ohne;
      const zeile = feld.closest('.form-group');
      if (zeile) zeile.style.opacity = ohne ? '0.5' : '';
    }
  };
  auswahl.addEventListener('change', ausgrauen);
  ausgrauen();
});
