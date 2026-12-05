/*
 * Gewichts-Umrechnung lb -> kg.
 *
 * Bei "weightUnit": "metric" rechnet SWADE die Traglast um (Faktor /2), laesst
 * "system.weight" der Gegenstaende aber unveraendert - ein 10-lb-Item zeigt dann
 * "10 kg" statt 5 kg. Der Pfund-Wert wird deshalb als Flag am Item gesichert und
 * "system.weight" auf die eingestellte Einheit umgerechnet. Das Flag macht das
 * Umschalten verlustfrei umkehrbar und verhindert doppeltes Halbieren.
 */

const MODULE_ID = 'argas-swade-translation-german';
const WEIGHT_FLAG = 'weightLbs'; // Originalgewicht in Pfund (lb), als Flag am Item

function argaActive() {
  try {
    if (game.settings.get('core', 'language') !== 'de') return false;
    return game.settings.get(MODULE_ID, 'moduleDisabled') !== true;
  } catch (e) { return false; }
}

function isMetric() {
  try { return game.settings.get('swade', 'weightUnit') === 'metric'; }
  catch (e) { return false; }
}

function roundWeight(n) {
  return Math.round(n * 1000) / 1000;
}

function weightForMode(lb, metric) {
  const v = Number(lb);
  if (!Number.isFinite(v)) return lb;
  return metric ? roundWeight(v / 2) : roundWeight(v);
}

function compendiumSourceOf(item, data) {
  return item?._stats?.compendiumSource
      ?? data?._stats?.compendiumSource
      ?? item?.flags?.core?.sourceId
      ?? data?.flags?.core?.sourceId
      ?? null;
}

// preCreate laeuft vor dem Anlegen, die Werte lassen sich daher per
// updateSource() setzen.
Hooks.on('preCreateItem', (item, data, options, userId) => {
  if (!argaActive()) return;

  // Nur Weltdaten, nie Kompendiums-Inhalte.
  if (item.pack ?? item.parent?.pack ?? options?.pack) return;

  // Bereits markiert (z. B. Kopie von Akteur zu Akteur) -> nicht erneut halbieren.
  if (foundry.utils.getProperty(item, `flags.${MODULE_ID}.${WEIGHT_FLAG}`) != null) return;

  const value = item.system?.weight;
  if (typeof value !== 'number' || !Number.isFinite(value)) return;

  const metric = isMetric();

  // Aus dem Kompendium gezogen: die Zahl ist immer Pfund.
  if (compendiumSourceOf(item, data)) {
    const updates = { [`flags.${MODULE_ID}.${WEIGHT_FLAG}`]: value };
    if (metric) updates['system.weight'] = weightForMode(value, true);
    item.updateSource(updates);
    return;
  }

  // Selbst angelegt: die Zahl steht schon in der eingestellten Einheit; gemerkt
  // wird nur der Pfund-Gegenwert.
  item.updateSource({
    [`flags.${MODULE_ID}.${WEIGHT_FLAG}`]: metric ? roundWeight(value * 2) : value,
  });
});

// Option an den Updates der Umrechnung selbst; sie fuehren das Flag eigenstaendig.
const UMRECHNUNG = { argaGewichtsUmrechnung: true };

// Ein von Hand geaendertes Gewicht zieht das Flag nach, sonst stellte die
// naechste Umrechnung den alten Wert wieder her. Die eingegebene Zahl steht in
// der eingestellten Einheit. Gegenstaende ohne Flag bleiben ohne.
Hooks.on('preUpdateItem', (item, changes, options) => {
  if (options?.argaGewichtsUmrechnung) return;
  if (item.pack ?? item.parent?.pack) return;
  const neu = foundry.utils.getProperty(changes, 'system.weight');
  if (typeof neu !== 'number' || !Number.isFinite(neu)) return;
  const pfad = `flags.${MODULE_ID}.${WEIGHT_FLAG}`;
  if (foundry.utils.getProperty(changes, pfad) !== undefined) return;
  if (foundry.utils.getProperty(item, pfad) == null) return;
  foundry.utils.setProperty(changes, pfad, isMetric() ? roundWeight(neu * 2) : neu);
});

// `sourceMetric` = Einheit, in der Gegenstaende OHNE Flag derzeit stehen (beim
// Umschalten also die vorherige). Liefert null, wenn nichts zu tun ist.
function buildItemWeightUpdate(item, metric, sourceMetric = metric) {
  const current = item.system?.weight;
  if (typeof current !== 'number' || !Number.isFinite(current)) return null;

  const flagged = foundry.utils.getProperty(item, `flags.${MODULE_ID}.${WEIGHT_FLAG}`);
  // Flag 0 bei eingetragenem Gewicht: Das Gewicht wurde nach dem Anlegen von
  // Hand gesetzt und steht in der bisherigen Einheit; es gilt, nicht das Flag.
  const veraltet = (flagged === 0 && current !== 0);
  const hasFlag = (typeof flagged === 'number' && Number.isFinite(flagged) && !veraltet);

  // Ohne Flag und ohne Einheitenwechsel ist die gemeinte Einheit unbekannt -
  // unberuehrt lassen statt raten.
  if (!hasFlag && !veraltet && sourceMetric === metric) return null;

  const lb = hasFlag ? flagged : (sourceMetric ? roundWeight(current * 2) : current);
  const target = weightForMode(lb, metric);

  const needFlag = (flagged !== lb);
  const needWeight = (current !== target);
  if (!needFlag && !needWeight) return null;

  const upd = { _id: item.id };
  if (needWeight) upd['system.weight'] = target;
  if (needFlag) upd[`flags.${MODULE_ID}.${WEIGHT_FLAG}`] = lb;
  return upd;
}

// Bildschirmfuellender Hinweis fuer lange Laeufe. In grossen Welten blockiert die
// Umrechnung die Oberflaeche sekundenlang; ohne Hinweis wirkt das wie ein Absturz.
// Eigenes Element statt Foundry-Fenster, damit es auch bei stockender
// Oberflaeche stehen bleibt. `null` entfernt den Hinweis.
const WAIT_ID = 'arga-weight-wait';
function waitNotice(text) {
  let el = document.getElementById(WAIT_ID);
  if (text === null) { el?.remove(); return; }
  if (!el) {
    el = document.createElement('div');
    el.id = WAIT_ID;
    el.setAttribute('role', 'status');
    el.style.cssText = 'position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;'
      + 'background:rgba(0,0,0,0.65);cursor:wait;';
    const box = document.createElement('div');
    box.style.cssText = 'max-width:32rem;padding:1.2rem 1.6rem;border-radius:8px;background:#1d1d1d;color:#f0f0f0;'
      + 'border:1px solid #777;font-size:1.05rem;line-height:1.5;text-align:center;box-shadow:0 0 24px rgba(0,0,0,0.8);';
    el.appendChild(box);
    document.body.appendChild(el);
  }
  el.firstElementChild.innerHTML = text;
}
// Gibt dem Browser Gelegenheit, den Hinweis zu zeichnen, bevor gerechnet wird.
const nextPaint = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));

// Knopf im Begruessungsfenster und updateSetting-Hook stossen die Umrechnung
// fuer denselben Wechsel beide an; ein zweiter Aufruf haengt sich an den
// laufenden an, statt jeden Gegenstand doppelt zu schreiben.
let runningConversion = null;

// Erfasst Gegenstaende der Welt-Akteure und des Gegenstands-Verzeichnisses;
// Kompendien und nicht-verknuepfte Token-Akteure bleiben unberuehrt.
async function convertAllItemWeights(metric = isMetric(), sourceMetric = metric) {
  if (!game.user?.isGM) {
    ui.notifications?.warn('Die Gewichts-Umrechnung kann nur der Spielleiter ausführen.');
    return 0;
  }
  if (runningConversion) return runningConversion;
  runningConversion = runConversion(metric, sourceMetric);
  try { return await runningConversion; } finally { runningConversion = null; }
}

async function runConversion(metric, sourceMetric) {
  const perActor = [];
  for (const actor of game.actors) {
    const updates = [];
    for (const item of actor.items) {
      const upd = buildItemWeightUpdate(item, metric, sourceMetric);
      if (upd) updates.push(upd);
    }
    if (updates.length) perActor.push({ actor, updates });
  }
  const freie = [];
  for (const item of game.items ?? []) {
    const upd = buildItemWeightUpdate(item, metric, sourceMetric);
    if (upd) freie.push(upd);
  }
  const total = perActor.reduce((n, a) => n + a.updates.length, 0) + freie.length;
  if (!total) return 0;

  const einheit = metric ? 'Kilogramm' : 'Pfund';
  const notice = (done) => waitNotice(
    `<strong>Gewichte werden auf ${einheit} umgerechnet …</strong><br>${done} von ${total} Gegenständen<br>`
    + '<span style="opacity:0.8;font-size:0.9em;">Das kann in großen Welten einige Zeit dauern. Bitte das Fenster nicht schließen.</span>');
  notice(0);
  await nextPaint();

  let changed = 0;
  try {
    for (const { actor, updates } of perActor) {
      try {
        await actor.updateEmbeddedDocuments('Item', updates, { ...UMRECHNUNG });
        changed += updates.length;
      } catch (e) {
        console.error(`${MODULE_ID} | Gewichts-Umrechnung bei Akteur "${actor.name}":`, e);
      }
      notice(changed);
    }
    if (freie.length) {
      try {
        await CONFIG.Item.documentClass.updateDocuments(freie, { ...UMRECHNUNG });
        changed += freie.length;
      } catch (e) {
        console.error(`${MODULE_ID} | Gewichts-Umrechnung im Gegenstands-Verzeichnis:`, e);
      }
    }
  } finally {
    waitNotice(null);
  }
  return changed;
}

// Deutung fuer Gegenstaende ohne Flag beim Umschalten: stand die Welt vorher auf
// imperial, ist deren Zahl ein Pfund-Wert.
let lastKnownMetric = false;
Hooks.once('ready', () => { lastKnownMetric = isMetric(); });

Hooks.on('updateSetting', async (setting) => {
  if (!argaActive()) return;
  const key = setting?.key ?? `${setting?.namespace ?? ''}.${setting?.name ?? ''}`;
  if (key !== 'swade.weightUnit') return;

  const previousMetric = lastKnownMetric;
  const metric = isMetric();
  lastKnownMetric = metric;
  if (previousMetric === metric) return; // Einstellung neu geschrieben, aber gleicher Wert

  // Nur ein Spielleiter rechnet um, sonst laufen die Updates doppelt.
  const activeGM = game.users?.activeGM ?? null;
  if (activeGM ? (game.user !== activeGM) : !game.user?.isGM) return;

  ui.notifications?.info(`Gewichtseinheit geändert – Item-Gewichte werden auf ${metric ? 'metrisch (kg)' : 'imperial (lb)'} umgerechnet …`);
  const n = await convertAllItemWeights(metric, previousMetric);
  ui.notifications?.info(`Gewichts-Umrechnung abgeschlossen: ${n} Gegenstände aktualisiert.`);
});

Hooks.once('init', () => {
  const mod = game.modules.get(MODULE_ID);
  if (!mod) return;
  mod.api = Object.assign(mod.api ?? {}, {
    weight: { isMetric, weightForMode, WEIGHT_FLAG, convertAllItemWeights, waitNotice },
  });
});
