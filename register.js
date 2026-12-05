const MODULE_ID = 'argas-swade-translation-german';

function argaModuleDisabled() {
  try { return game.settings.get(MODULE_ID, 'moduleDisabled') === true; } catch (e) { return false; }
}

// Ohne das Originalmodul findet keine Übersetzung statt. Die `requires`-Angabe
// in module.json lässt sich entfernen, daher zusätzlich diese Laufzeit-Prüfung.
function coreRulesActive() {
  try { return game.modules.get('swade-core-rules')?.active === true; } catch (e) { return false; }
}

function argaActive() {
  if (game.settings.get('core', 'language') !== 'de') return false;
  if (!coreRulesActive()) return false;
  return !argaModuleDisabled();
}

// Settings bringen eigene Charakterbögen mit. Auf einem solchen Bogen erscheint
// das eigene Branding nur, wenn eine Übersetzung des Settings vorliegt; auf dem
// Bogen des Systems erscheint es immer. Schlüssel ist die Kennung, die ein
// Setting seinem Bogen mitgibt, Wert die Modul-ID der Übersetzung.
const BRANDING_UEBERSETZTE_SETTINGS = {
  'swadesfc-sheet': 'argas-swade-scifi-companion-german',
  'swadehc-sheet': 'argas-swade-horror-companion-german',
};

// Settings melden ihren Bogen unter dem Namen des Systems an ("swade"), leiten
// ihn aber von dessen Bogenklasse ab. Die Herkunft ist daher nicht der
// Registrierung zu entnehmen, sondern der Klasse selbst: Der Bogen des Systems
// ist eine der unter `game.swade.sheets` veröffentlichten Klassen, ein
// Setting-Bogen eine Ableitung davon.
function argaSystemBogen(app) {
  const eigene = Object.values(game.swade?.sheets ?? {});
  if (!eigene.length) return true;
  return eigene.includes(app?.constructor);
}

function argaBrandingErlaubt(app, wurzel) {
  try {
    if (argaSystemBogen(app)) return true;
    for (const kennung of Object.keys(BRANDING_UEBERSETZTE_SETTINGS)) {
      if (!wurzel?.classList?.contains(kennung)) continue;
      return game.modules.get(BRANDING_UEBERSETZTE_SETTINGS[kennung])?.active === true;
    }
    return false;
  } catch (e) { return true; }
}

// Steuert die Regeln in styles/branding.css. Die Klasse sitzt am einzelnen
// Bogen, nicht am Dokumentkörper: In derselben Welt können Bögen des Systems
// und eines Settings gleichzeitig offen sein. Ruht die Übersetzung - englische
// Anzeigesprache oder abgeschaltetes Modul -, tritt das Logo des Systems wieder
// an ihre Stelle.
function argaBrandingKlasseSetzen(app, element) {
  const dokument = app?.document ?? app?.object;
  if (dokument?.documentName !== 'Actor') return;
  const wurzel = (element instanceof HTMLElement) ? element : (app?.element?.[0] ?? app?.element);
  if (!(wurzel instanceof HTMLElement)) return;
  wurzel.classList.toggle('arga-branding-de', argaActive() && argaBrandingErlaubt(app, wurzel));
}

Hooks.on('renderApplicationV2', argaBrandingKlasseSetzen);
Hooks.on('renderApplication', argaBrandingKlasseSetzen);

let argaSettingsRegistered = false;
function argaRegisterSettings() {
  if (argaSettingsRegistered) return;
  argaSettingsRegistered = true;
  game.settings.register(MODULE_ID, 'moduleDisabled', {
    name: 'Modul deaktivieren',
    hint: 'Deaktiviert die deutsche Übersetzung, unabhängig von der eingestellten Sprache. Charaktere und Items, die unter Nutzung der übersetzten Kompendien in der Spielwelt erstellt wurden, bleiben jedoch weiterhin deutsch. Zum schnellen Wechsel zwischen Deutsch und Englisch wird das bereitgestellte Makro empfohlen.',
    scope: 'client',
    config: true,
    type: Boolean,
    default: false,
    requiresReload: true,
  });
  game.settings.register(MODULE_ID, 'ordnerSortierungVoreingestellt', {
    scope: 'world',
    config: false,
    type: Boolean,
    default: false,
  });
  game.settings.register(MODULE_ID, 'hideMacroPack', {
    name: '"Makros (Arga)" ausblenden',
    hint: 'Die Anzeige des Kompendiums mit Arga\'s Makros in der Sidebar wird unterbunden. Bereits in die Makroleiste gezogene Makros stehen aber weiterhin zur Verfügung.',
    scope: 'client',
    config: true,
    type: Boolean,
    default: false,
    onChange: () => { try { ui.compendium?.render(); } catch (e) {} },
  });
  game.settings.register(MODULE_ID, 'welcomeDismissed', {
    name: 'Begrüßungsfenster ausblenden',
    hint: 'Das Begrüßungsfenster wird ausgeblendet, solange alle Voraussetzungen erfüllt sind. Fehlt später wieder eine davon – etwa die metrische Gewichtseinheit –, erscheint es erneut. Nach einem Update des Moduls erscheint es einmal wieder.',
    scope: 'client',
    config: true,
    type: Boolean,
    default: false,
    // Greift beim Haken im Fenster ebenso wie in den Moduleinstellungen.
    onChange: (wert) => {
      if (wert !== true) return;
      try { game.settings.set(MODULE_ID, 'welcomeDismissedVersion', argaModulVersion()); } catch (e) {}
    },
  });
  // Merker: Modulversion, bei der das Begrüßungsfenster ausgeblendet wurde.
  game.settings.register(MODULE_ID, 'welcomeDismissedVersion', {
    scope: 'client',
    config: false,
    type: String,
    default: '',
  });
  // Merker: Stelle in der Reihenfolge der Benny-Animationen des Begrüßungsfensters.
  game.settings.register(MODULE_ID, 'welcomeBenny', {
    scope: 'client',
    config: false,
    type: Number,
    default: 0,
  });
  // Merker: Bild des nächsten einzelnen Bennys (0–5).
  game.settings.register(MODULE_ID, 'welcomeBennyBild', {
    scope: 'client',
    config: false,
    type: Number,
    default: 0,
  });
}

// Englische Aktionsnamen -> Deutsch. Genutzt vom actionButtons-Converter und vom
// Anzeige-Patch fuer die vom System eingefuegten Aktions-Knoepfe weiter unten -
// eine Tabelle, damit beide Wege identisch uebersetzen.
const ACTION_NAME_MAP = {
  "Damage": "Schaden",
  "Disarm Limb (Strength)": "Entwaffnen vermeiden (Treffer Gliedmaße)",
  "Disarm Hand (Strength)": "Entwaffnen vermeiden (Treffer Hand)",
  "Fear Check": "Furchtprobe",
  "Fear Roll": "Wurf auf Furchttabelle",
  "Frenzy": "Schneller Angriff",
  "Oppose Grapple": "Verteidigen",
  "Crush": "Zerquetschen",
  "Improved Frenzy": "Blitzschneller Angriff",
  "Heal Self": "Heilung anwenden (Token auswählen)",
  "Money Talks": "Lass Geld fließen (+2)",
  "Busting Heads": "Schädel einschlagen (+2)",
  "Resist (Vigor)": "Widerstehen (Konstitution)",
  "Knockout Poison": "K.O.-Gift",
  "Lethal Poison": "Tödliches Gift",
  "Mild Poison": "Leichtes Gift",
  "Paralyzing Poison": "Lähmendes Gift",
  "Athletics": "Athletik",
  "Oppose (Strength)": "Verteidigen (Stärke)",
  "Oppose (Athletics)": "Verteidigen (Athletik)",
  "Avoid Prone": "Sturz vermeiden",
  "Avoid Prone (raise)": "Sturz vermeiden (gg. Steigerung)",
  "Heal Selected": "Ausgewählte heilen",
  "Resist": "Widerstehen",
  "Unwilling Target": "Unwilliges Ziel",
  "Apply Status": "Status anwenden",
  "Apply Effect": "Effekt anwenden",
  "Remove Status": "Status entfernen",
  "Shake Off": "Effekt abschütteln",
  "Shake Off (Strong)": "Effekt abschütteln (Stark)",
  "Spirit": "Willenskraft",
  "Spirit (Raise)": "Willenskraft (Steigerung)",
  "Vigor": "Konstitution",
  "Vigor (Raise)": "Konstitution (Steigerung)",
  "Touch Attack": "Berührungsangriff",
  "Damage (3d6)": "Schaden (3W6)",
  "Smite Weapons": "Waffen verzaubern",
  "Add Edges": "Talent hinzufügen",
  "Bash (d12)": "Hieb (W12)",
  "d10+d6": "Stoßen (W10+W6)",
  "Push": "Stoßen",
  "RoF 2 Attack": "FR 2 Angriff",
  "RoF 3 Attack": "FR 3 Angriff",
  "RoF 4 Attack": "FR 4 Angriff",
  "RoF 5 Attack": "FR 5 Angriff",
  "RoF 2 Reaction Fire": "FR 2 Reaktionsfeuer",
  "RoF 3 Reaction Fire": "FR 3 Reaktionsfeuer",
  "RoF 4 Reaction Fire": "FR 4 Reaktionsfeuer",
  "Snapfire": "Schnellschuss-Malus",
  "Snapfire RoF 2": "Schnellschuss-Malus FR 2 Angriff",
  "Snapfire RoF 3": "Schnellschuss-Malus FR 3 Angriff",
  "Snapfire RoF 4": "Schnellschuss-Malus FR 4 Angriff",
  "Snapfire RoF 5": "Schnellschuss-Malus FR 5 Angriff",
  "Short Range": "Kurze Entfernung",
  "Medium Range": "Mittlere Entfernung",
  "Long Range": "Weite Entfernung",
  "Close Range": "Kurze Entfernung",
  "Close Range AP": "Kurze Entfernung PB",
  "Slugs": "Flintenlaufgeschosse",
  "Double Barrel Slugs": "Doppellauf Flintenlaufgeschosse",
  "Double-Barrel Short Range": "Doppellauf Kurze Entfernung",
  "Double-Barrel Medium Range": "Doppellauf Mittlere Entfernung",
  "Double-Barrel Long Range": "Doppellauf Weite Entfernung",
  "Single Shot": "Einzelschuss",
  "One-handed": "Einhändig",
  "Attached to Rifle": "Am Gewehr befestigt",
  "Fighting": "Kämpfen",
  "Athletics (throwing)": "Athletik (Werfen)",
  "Overcharge": "Überladen",
  "Three-Round Burst": "3-Schuss-Feuerstoß",
  "A-2 Three-Round Burst": "3-Schuss-Feuerstoß",
  "Nonlethal Damage": "Betäubungsschaden",
  "Rollover (Raise Damage)": "Todesrolle (Steigerungsschaden)",
  "Bombard, Precise Location": "Bombardieren, Genaue Koordinaten",
  "Bombard, Rough Location": "Bombardieren, Grobe Koordinaten",
  "Inflict Poison": "Gift injizieren",
  "Resist Poison": "Widerstehen (Gift)",
  "Resist Poison (-4)": "Widerstehen (Gift, -4)",
  "Wild Attack": "Rücksichtsloser Angriff",
  "Apply Cards": "Karte(n) anbieten",
  "Attempt to Acquire Skill": "Fertigkeit erwerben",
  "Support (Performance)": "Unterstützen (Darbietung)",
  "Support (Persuasion)": "Unterstützen (Überreden)",
  "Test (Intimidation)": "Herausfordern (Einschüchtern)",
  "Test (Taunt)": "Herausfordern (Provozieren)",
  "Resist Test (Smarts)": "Herausforderung widerstehen (Verstand)",
  "Resist Test (Spirit)": "Herausforderung widerstehen (Willenskraft)",
  "ROF2": "FR 2",
  "ROF3": "FR 3",
  "ROF4": "FR 4",
  "ROF5": "FR 5",
  "ROF6": "FR 6",
  "Double Tap": "Doppelschuss",
  "Double Tap with 3RB": "Doppelschuss mit Dreier-Feuerstoß",
  "Dual-Linked": "Gekoppelte Waffe (2-fach)",
  "Dual-Linked Damage": "Gekoppelte Waffe (2-fach) Schaden",
  "Quad-Linked": "Gekoppelte Waffe (4-fach)",
  "Quad-Linked Damage": "Gekoppelte Waffe (4-fach) Schaden",
  "Shotgun — Bonus": "Schrotflinte — Bonus",
  "Shotgun — Short Range (Base)": "Schrotflinte — Kurze Entfernung (Basis)",
  "Shotgun — Medium Range (Base)": "Schrotflinte — Mittlere Entfernung (Basis)",
  "Shotgun — Long Range (Base)": "Schrotflinte — Weite Entfernung (Basis)",
  "Shotgun — DB Short Range": "Schrotflinte — Doppellauf Kurze Entfernung",
  "Shotgun — DB Medium Range": "Schrotflinte — Doppellauf Mittlere Entfernung",
  "Shotgun — DB Long Range": "Schrotflinte — Doppellauf Weite Entfernung",
  "Shotgun — Slugs (Trait)": "Schrotflinte — Flintenlaufgeschosse (Probe)",
  "Shotgun — Slugs (Damage)": "Schrotflinte — Flintenlaufgeschosse (Schaden)",
  "Shotgun — Double Barrel Slugs (Damage)": "Schrotflinte — Doppellauf Flintenlaufgeschosse (Schaden)",
  // Wortlaut muss mit argas-swade-scifi-companion-german uebereinstimmen: beide
  // Module schreiben system.actions.additional, bei abweichenden Werten
  // entschiede die Auswertungsreihenfolge.
  "Bash": "Zuschlagen",
};

// Englische Ausprägungstexte der Mächte (system.trapping) -> Deutsch. Nötig für
// in Akteure eingebettete Mächte: die haben keine Eintragsdaten und blieben
// sonst englisch. Werte wörtlich aus den Pack-Einträgen.
const POWER_TRAPPING_MAP = {
  "Concentration, a dull glow around the protected character, a fetish": "Konzentration, ein schwaches Leuchten um den beschützten Charakter, ein Fetisch.",   // Arcane Protection
  "Holy items, arcane symbols, handful of salt": "Heilige Gegenstände, arkane Symbole, eine Handvoll Salz.",   // Banish
  "Fire, ice, thorns, force, bones, energy.": "Feuer, Eis, Dornen, Kraftfeld, Knochen, Energie.",   // Barrier
  "The caster concentrates and gestures with his hands.": "Der Wirker konzentriert sich und gestikuliert mit den Händen.",   // Beast Friend
  "Balls of fire, ice, light, darkness, colored bolts, swarm of insects": "Bälle aus Feuer, Eis, Licht, Dunkelheit, farbige Geschosse, Insektenschwärme.",   // Blast
  "Bright flash of light, sand in eyes, confusion": "Heller Lichtblitz, Sand in den Augen, Verwirrung.",   // Blind
  "Fire, ice, light, darkness, colored bolts, a stream of insects": "Feuer, Eis, Licht, Dunkelheit, farbige Geschosse, Insektenschwärme.",   // Bolt
  "Physical change, glowing aura, potions": "Körperliche Veränderung, leuchtende Aura, Tränke.",   // Boost/Lower Trait
  "Dissolving into the earth and appearing elsewhere.": "Mit der Erde verschmelzen und anderswo wieder auftauchen.",   // Burrow
  "A shower of flames, light or other matter of energy.": "Ein Schwall aus Flammen, Licht oder anderer Materie oder Energie.",   // Burst
  "Hypnotic lights, brief illusions, loud noises.": "Hypnotisches Licht, kurze Illusionen, laute Geräusche.",   // Confusion
  "Fiery aura, spikes, electrical field": "Flammenaura, Stacheln, elektrisches Feld",   // Damage Field
  "Glowing eyes, dilated pupils, sonic sight": "Leuchtende Augen, erweiterte Pupillen, Ultraschall-Sicht.",   // Darksight
  "Mystical shield, gust of wind, phantom servant that intercepts missiles": "Mystischer Schild, Windstoß, Geist der Geschosse abfängt.",   // Deflection
  "Waving hands, whispered words.": "Handgewedel, geflüsterte Worte.",   // Detect/Conceal Arcana
  "Malleable features, illusionary appearance, hair of new form": "Verformbare Züge, illusionäres Aussehen, Haare der neuen Gestalt.",   // Disguise
  "Waving hands, whispered words": "Handgewedel, geflüsterte Worte.",   // Dispel
  "Seances, prayers, demonic interrogation.": "Seancen, Gebete, dämonisches Verhör.",   // Divination
  "Prayer, whispered words, gestures": "Gebete, geflüsterte Worte, Gesten.",   // Drain Power Points
  "A few simple gestures": "Einige einfache Gesten.",   // Elemental Manipulation
  "Concentration, a warm or sympathetic smile, exchanging a pleasantry": "Konzentration, ein warmes oder mitfühlendes Lächeln, Nettigkeiten austauschen.",   // Empathy
  "Glue bomb, vines, handcuffs, webs.": "Leimbombe, Ranken, Handschellen, Netze.",   // Entangle
  "A mark on the forehead, potions, gills.": "Ein Zeichen auf der Stirn, Tränke, Kiemen.",   // Environmental Protection
  "Invisibly marked targets, guiding winds, eagle eyes": "Mega-Zoom-Brille, Projektion des eigenen Bewusstseins, Adleraugen.",   // Farsight
  "Gestures, eldritch energy, cold chills": "Gesten, unheimliche Energie, kaltes Schaudern.",   // Fear
  "Gusty winds, wings, broomsticks": "Windstöße, Schwingen, Hexenbesen.",   // Fly
  "Gestures, words of power, potions": "Gesten, Worte der Macht, Tränke.",   // Growth/Shrink
  "Whirlwind, chaotic poltergeists, repulsion field": "Wirbelwind, chaotische Poltergeister, Abstoßungsfeld.",   // Havoc
  "Laying on hands, touching the victim with a holy symbol, prayer": "Hände auflegen, das Opfer mit einem heiligen Symbol berühren, Gebete.",   // Healing
  "Magical spells, holograms, \"ethereal materializers\"": "Magische Zauberformeln, Hologramme, „Äthermaterialisatoren“",   // Illusion
  "Ghost form, body of shadow, gaseous transformation": "Geistergestalt, Schattenkörper, Verwandlung in Gas.",   // Intangibility
  "Powder, potion, iridescent lights": "Pulver, Trank, schillernde Lichter.",   // Invisibility
  "Illusionary torch, sunlight, darkness, thick fogs": "Illusionäre Fackel, Sonnenlicht, Dunkelheit, dichter Nebel.",   // Light / Darkness
  "Headpieces, talismans, of Tao or other gods, crystals": "Kopfschmuck, Talismane von Tao oder anderen Göttern, Kristalle.",   // Mind Link
  "Psionic invasion, soulsight": "Psionisches Eindringen, Seelensicht.",   // Mind Reading
  "A noxious drink, parasites, touching the target's temples": "Ein abscheuliches Getränk, Parasiten, Berührung der Schläfen des Ziels.",   // Mind Wipe
  "Touching the object, glowing hands": "Gegenstand berühren, leuchtende Hände",   // Object Reading
  "A mystical glow, hardened skin, ethereal armor, a mass of nanites": "Ein mystisches Leuchten, gehärtete Haut, ätherische Rüstung, eine Masse aus Naniten.",   // Protection
  "Glowing eyes, trance-like state, a swinging pocket watch, voodoo dolls.": "Leuchtende Augen, tranceartiger Zustand, eine baumelnde Taschenuhr, Voodoo-Puppen.",   // Puppet
  "Prayer, tonics": "Gebete, Tonikum",   // Relief
  "Elaborate ceremonies, rare plants, magical amulets, divine intervention": "Komplexe Zeremonien, seltene Pflanzen, magische Amulette, göttliche Intervention.",   // Resurrection
  "\"Morphing\", talismans, tattoos": "„Morphen“, Talismane, Tätowierungen.",   // Shape Change
  "Slowing time, blurred motion, a slippery patch of oil or ice": "Verlangsamte Zeit, verschwommene Bewegungen, ein rutschiger Fleck Öl oder Eis.",   // Sloth/Speed
  "A lullaby, blowing powder or sand at targets": "Ein Wiegenlied, Pulver oder Sand auf die Ziele pusten.",   // Slumber
  "A colored glow, runes, sigils, crackling energy, barbs grow from the blade": "Ein farbiges Leuchten, Runen, knisternde Energie, Stacheln (die aus der Klinge wachsen).",   // Smite
  "Magical effects, a brief ripple in the air, a bell or chime that starts or stops ringing": "Magische Effekte, ein kurzes Kräuseln in der Luft, eine Glocke oder ein Klingen, das beginnt oder aufhört.",   // Sound/Silence
  "Words, pictures, hand motions": "Worte, Bilder, Handbewegungen.",   // Speak Language
  "Bolts of energy, stun bombs, sonic booms, burst of blinding light": "Energiegeschosse, Betäubungsbomben, Überschallknall, blendendes Licht.",   // Stun
  "Clay figure that grows into a servant, a tattoo that comes to life.": "Lehmfigur, die zu einem Diener heranwächst; eine Tätowierung, die zum Leben erwacht.",   // Summon Ally
  "A wave of the hand, magic wand, steely gaze": "Ein Wedeln mit der Hand, Zauberstab, stählerner Blick.",   // Telekinesis
  "A cloud of smoke, \"phasing\" out, change into a bolt of lightning": "Eine Wolke aus Rauch; „Ausblenden“; Verwandlung in einen Blitz.",   // Teleport
  "Spider-like visage, prickly hairs on hands and feet": "Spinnenartiges Aussehen, stachelige Haare an Händen und Füßen.",   // Wall Walker
  "Gestures, prayer, whispered words, concentration": "Gesten, Gebete, geflüsterte Worte, Konzentration.",   // Warrior's Gift
  "Carving symbols on corpses, throwing bones, graveyards, \"leather\" books": "Symbole in eine Leiche schneiden, Knochen werfen, Friedhöfe, Bücher mit „Ledereinband“.",   // Zombie
};

// Prüft, ob ein Converter im Kompendium des Grundregelwerks läuft. Eingebettete
// Items stecken in einem Hilfs-Kompendium, das nur das Ursprungspaket nennt.
// Ohne Angabe gilt das Kompendium als eigenes.
const argaCorePack = (kompendium) => {
  const daten = kompendium?.metadata;
  if (!daten) return true;
  const kennung = String(daten.id ?? daten.collection ?? daten.name ?? '');
  if (kennung) return kennung.startsWith('swade-core-rules');
  const paket = String(daten.packageName ?? daten.ownerPackageName ?? '');
  return paket ? paket === 'swade-core-rules' : true;
};

const converters = {
  // Ausprägung einer Macht (system.trapping). Eintrags-Übersetzung hat Vorrang,
  // sonst Nachschlagen für eingebettete Mächte ohne Eintragsdaten. Unbekanntes
  // liefert undefined, damit Babele das Feld nicht schreibt: Item.power gilt
  // modulübergreifend, ein zurückgegebener Originaltext überschriebe die
  // Ausprägung fremder SWADE-Module.
  "powerTrapping": (original, translation) => {
    if (typeof translation === 'string' && translation) return translation;
    if (typeof original !== 'string') return undefined;
    return POWER_TRAPPING_MAP[original];
  },

  "armorActions": (original, translation) => {
    return (translation && typeof translation === 'object') ? translation : undefined;
  },

  "edgeCategory": (category) => {
    const map = {
      "Background": "Hintergrund",
      "Combat": "Kampf",
      "Leadership": "Anführer",
      "Power": "Macht",
      "Professional": "Experte",
      "Social": "Sozial",
      "Weird": "Übersinnlich",
      "Legendary": "Legendär",
      "Edge Actions": "Talent-Aktionen",
      // Reparatur-Eintrag: Die Woerterbuecher schluesseln nach dem ENGLISCHEN
      // Wert, deshalb erreicht die Zeile darueber Welten nicht, in denen der
      // alte deutsche Wert schon steht. Nicht entfernen.
      "Vorteilsaktionen": "Talent-Aktionen",
      "": ""
    };
    return map[category];
  },

  "actionCategory": (category) => {
    const map = {
      "Adventure Toolkit": "Informationsbeschaffung",
      "Edges": "Talente",
      "Healing": "Heilung",
      "Situational Rules": "Situative Regeln",
      "Special Ability Actions": "Spezialfähigkeiten",
      "Weapon Actions": "Waffenaktionen",
      "": ""
    };
    return map[category];
  },

  // Für in Akteure eingebettete Aktionen: dort greift die Pack-Zuordnung von
  // swade-actions nur, wenn Babele das Item über seinen Namen in diesem Pack
  // findet. Nur in Packs des Grundregelwerks.
  "coreActionCategory": (category, _translation, _quelle, kompendium) => {
    if (!argaCorePack(kompendium)) return undefined;
    return converters.actionCategory(category);
  },

  "armorCategory": (category) => {
    const map = {
      "Futuristic": "Futuristisch",
      "Modern": "Modern",
      "Medieval & Ancient": "Mittelalterlich & Antik",
      "Shields": "Schilde",
      "": ""
    };
    return map[category];
  },

  "firearmsCategory": (category) => {
    const map = {
      "Lasers (Futuristic)": "Laser (Futuristisch)",
      "Rifles": "Gewehre",
      "Shotguns": "Schrotflinten",
      "Machine Guns": "Maschinengewehre",
      "Pistols": "Pistolen",
      "Submachine Guns": "Maschinenpistolen",
      "Vehicular Weapons": "Fahrzeugwaffen",
      "": ""
    };
    return map[category];
  },

  "abilityCategory": (category) => {
    const map = {
      "Special Ability": "Spezialfähigkeit",
      "": ""
    };
    return map[category];
  },

  "equipmentCategory": (category) => {
    const map = {
      "Adventuring Gear": "Ausrüstung (Allg.)",
      "Computers & Electronics": "Computer & Elektronik",
      "Firearms Accessories": "Feuerwaffenzubehör",
      "Food": "Nahrung",
      "Laser Battery": "Munition (Laser)",
      "Personal Defense": "Selbstverteidigung",
      "Shotgun": "Munition (Schrot)",
      "Surveillance": "Überwachung",
      "Ammo": "Munition (primitiv)",
      "Animals and Tack": "Tiere und Zubehör",
      "Weapon Magazine": "Munition (Magazine)",
      "Bullet": "Munition (Patronen)",
      "Cannon": "Munition (Kanonen)",
      "Clothing": "Kleidung",
      "": ""
    };
    return map[category];
  },

  // Nur exakt "Charges" wird ersetzt, damit selbst vergebene Ladungsnamen
  // unangetastet bleiben; alle übrigen Felder bleiben erhalten.
  // Array-Feld: mergeObject ersetzt es als Ganzes. Die Zuordnung gilt für alle
  // Item-Typen und damit auch in Packs fremder Module; dort greift sie nur bei
  // Verbrauchsgegenständen. Ohne Ersetzung liefert der Converter undefined.
  "chargeNames": (charges, _uebersetzung, quelle, kompendium) => {
    if (!Array.isArray(charges)) return undefined;
    if (quelle?.type !== 'consumable' && !argaCorePack(kompendium)) return undefined;
    if (!charges.some((c) => c && typeof c === 'object' && c.name === 'Charges')) return undefined;
    return charges.map((c) =>
      (c && typeof c === 'object' && c.name === 'Charges')
        ? { ...c, name: 'Ladungen' }
        : c
    );
  },

  "ancestralCategory": (category) => {
    const map = {
      "Core Ancestry": "Abstammung (Grundeigenarten)",
      "Negative": "Abstammung (negativ)",
      "Positive": "Abstammung (positiv)",
      "": ""
    };
    return map[category];
  },

  "rankRequirement": (requirements) => {
    if (!Array.isArray(requirements)) return undefined;

    const RANK = {
      0: "Anfänger",
      1: "Fortgeschritten",
      2: "Veteran",
      3: "Heroisch",
      4: "Legendär"
    };

    const ATTR = {
      "agility":  "Geschicklichkeit",
      "smarts":   "Verstand",
      "spirit":   "Willenskraft",
      "strength": "Stärke",
      "vigor":    "Konstitution"
    };

    const SKILL = {
      "academics":       "Geisteswissenschaften",
      "athletics":       "Athletik",
      "battle":          "Kriegskunst",
      "boating":         "Seefahrt",
      "commonKnowledge": "Allgemeinwissen",
      "driving":         "Fahren",
      "electronics":     "Elektronik",
      "faith":           "Glaube",
      "fighting":        "Kämpfen",
      "focus":           "Fokus",
      "gambling":        "Glücksspiel",
      "hacking":         "Hacken",
      "healing":         "Heilen",
      "intimidation":    "Einschüchtern",
      "language":        "Sprache",
      "notice":          "Wahrnehmung",
      "occult":          "Okkultismus",
      "performance":     "Darbietung",
      "persuasion":      "Überreden",
      "piloting":        "Pilot",
      "psionics":        "Psionik",
      "repair":          "Reparieren",
      "research":        "Recherche",
      "riding":          "Reiten",
      "science":         "Naturwissenschaften",
      "shooting":        "Schießen",
      "spellcasting":    "Zaubern",
      "stealth":         "Heimlichkeit",
      "survival":        "Überleben",
      "taunt":           "Provozieren",
      "thievery":        "Diebeskunst",
      "weirdScience":    "Verrückte Wissenschaft",
      "weird-science":   "Verrückte Wissenschaft"
    };

    const EDGE_LABEL = {
      "Acrobat": "Akrobat",
      "Arcane Background (Gifted)": "Arkaner Hintergrund (Begabt)",
      "Arcane Background (Magic)": "Arkaner Hintergrund (Magie)",
      "Arcane Background (Miracles)": "Arkaner Hintergrund (Wunder)",
      "Arcane Background (Psionics)": "Arkaner Hintergrund (Psionik)",
      "Arcane Background (Weird Science)": "Arkaner Hintergrund (Verrückte Wissenschaft)",
      "Arcane Resistance": "Arkane Resistenz",
      "Attractive": "Attraktiv",
      "Block": "Block",
      "Brave": "Mutig",
      "Brawler": "Raufbold",
      "Command": "Anführer",
      "Counterattack": "Riposte",
      "Dodge": "Ausweichen",
      "Expert in affected Trait": "Experte in betr. Fertigkeit",
      "Extraction": "Rückzug",
      "Fame": "Bekannt",
      "First Strike": "Erstschlag",
      "Frenzy": "Schneller Angriff",
      "Hard To Kill": "Schwer zu töten",
      "Level Headed": "Kühler Kopf",
      "Luck": "Glück",
      "Martial Artist": "Kampfkünstler",
      "Martial Warrior": "Kampfkunstmeister",
      "Nerves of Steel": "Schmerzresistenz",
      "Professional in affected Trait": "Profi in betr. Fertigkeit",
      "Rapid Fire": "Schnellfeuer",
      "Rapid Recharge": "Schnelle Machtregeneration",
      "Rich": "Reich",
      "Strong Willed": "Starker Wille",
      "Sweep": "Rundumschlag",
      "Tactician": "Taktiker",
      "Tough as Nails": "Zäh wie Leder",
      "Trademark Weapon": "Lieblingswaffe",
      "Weapon Master": "Waffenmeister",
      "Work the Room": "Rampensau"
    };

    const HINDRANCE = {
      "Bloodthirsty": "Blutrünstig",
      "Mean": "Gemein",
      "Ruthless": "Skrupellos",
      "Ugly": "Hässlich"
    };

    const OTHER = {
      "Arcane Background (Any)": "Arkaner Hintergrund (beliebig)",
      "arcane skill W10+": "Arkane Fertigkeit W10+",
      "arcane skill W8+": "Arkane Fertigkeit W8+",
      "arcane skill d10+": "Arkane Fertigkeit W10+",
      "arcane skill d8+": "Arkane Fertigkeit W8+",
      "maximum die type possible in affected Trait": "Maximaler Würfeltyp in betr. Fertigkeit",
      "skill with the chosen weapon of W8+": "Fertigkeit in betr. Waffe W8+",
      "skill with the chosen weapon of d8+": "Fertigkeit in betr. Waffe W8+",
      "Wild Card": "Wildcard",
      "Any Arcane Background": "Beliebiger Arkaner Hintergrund"
    };

    const RANK_LABEL = {
      "Novice": "Anfänger",
      "Seasoned": "Fortgeschritten",
      "Veteran": "Veteran",
      "Heroic": "Heroisch",
      "Legendary": "Legendär"
    };

    const ATTR_LABEL = {
      "Agility": "Geschicklichkeit",
      "Smarts": "Verstand",
      "Spirit": "Willenskraft",
      "Strength": "Stärke",
      "Vigor": "Konstitution"
    };

    const SKILL_LABEL = {
      "Academics": "Geisteswissenschaften",
      "Athletics": "Athletik",
      "Battle": "Kriegskunst",
      "Boating": "Seefahrt",
      "Common Knowledge": "Allgemeinwissen",
      "Driving": "Fahren",
      "Electronics": "Elektronik",
      "Faith": "Glaube",
      "Fighting": "Kämpfen",
      "Focus": "Fokus",
      "Gambling": "Glücksspiel",
      "Hacking": "Hacken",
      "Healing": "Heilen",
      "Intimidation": "Einschüchtern",
      "Language": "Sprache",
      "Notice": "Wahrnehmung",
      "Occult": "Okkultismus",
      "Performance": "Darbietung",
      "Persuasion": "Überreden",
      "Piloting": "Pilot",
      "Psionics": "Psionik",
      "Repair": "Reparieren",
      "Research": "Recherche",
      "Riding": "Reiten",
      "Science": "Naturwissenschaften",
      // Reparatur-Eintrag für Welten, in denen "Wissenschaft W8+" steht.
      "Wissenschaft": "Naturwissenschaften",
      "Shooting": "Schießen",
      "Spellcasting": "Zaubern",
      "Stealth": "Heimlichkeit",
      "Survival": "Überleben",
      "Taunt": "Provozieren",
      "Thievery": "Diebeskunst",
      "Weird Science": "Verrückte Wissenschaft"
    };

    const ergebnis = requirements.map(req => {
      const t = {...req};
      switch (req.type) {

        case "rank":
          if (RANK[req.value] !== undefined) t.label = RANK[req.value];
          break;

        case "attribute":
          if (ATTR[req.selector]) t.label = ATTR[req.selector];
          break;

        case "skill":
          if (SKILL[req.selector]) t.label = SKILL[req.selector];
          break;

        case "edge":
          // IDs sind im SWADE-Original oft leer → Fallback auf Label
          if (EDGE_LABEL[req.label]) {
            t.label = EDGE_LABEL[req.label];
          }
          break;

        case "hindrance":
          if (HINDRANCE[req.label]) t.label = HINDRANCE[req.label];
          break;

        case "wildCard":
          t.label = "Wildcard";
          break;

        case "other":
          if (req.label) {
            let label = req.label;
            // 1. Exakte Treffer (Ränge, Sonderbegriffe, bekannte Freitexte)
            if (RANK_LABEL[label]) { t.label = RANK_LABEL[label]; break; }
            if (OTHER[label]) { t.label = OTHER[label]; break; }
            // 2. Attribut + Würfel: "Agility d8+" → "Geschicklichkeit W8+"
            for (const [en, de] of Object.entries(ATTR_LABEL)) {
              if (label.startsWith(en)) { label = label.replace(en, de); break; }
            }
            // 3. Fertigkeit + Würfel: "Fighting d6+" → "Kämpfen W6+"
            for (const [en, de] of Object.entries(SKILL_LABEL)) {
              if (label.startsWith(en)) { label = label.replace(en, de); break; }
            }
            // 4. Würfelnotation: d4 → W4, d6 → W6, etc.
            label = label.replace(/\bd(\d+)/g, "W$1");
            t.label = label;
          }
          break;
      }
      return t;
    });
    // Nichts übersetzt → `undefined` statt einer Vollkopie (siehe "actionButtons").
    return ergebnis.some((t, i) => t.label !== requirements[i]?.label) ? ergebnis : undefined;
  },

  "powerRank": (rank) => {
    const map = {
      "Novice": "Anfänger",
      "Seasoned": "Fortgeschritten",
      "Veteran": "Veteran",
      "Heroic": "Heroisch",
      "Legendary": "Legendär"
    };
    return map[rank];
  },

  "weaponCategory": (cat) => {
    const map = {
      "Blackpowder Weapons": "Schwarzpulver",
      "Melee Weapons, Futuristic": "Nahkampf (futuristisch)",
      "Melee Weapons, Modern": "Nahkampf (modern)",
      "Melee Weapons, Medieval": "Nahkampf (mittelalterlich)",
      "Natural/Improvised Weapons": "Improvisiert / Natürlich",
      "Ranged Weapons, Medieval": "Fernkampf (mittelalterlich)",
      "Ranged Weapons, Modern": "Fernkampf (modern)"
    };
    return map[cat];
  },

  "specialWeaponCategory": (cat) => {
    const map = {
      "Cannons": "Kanonen",
      "Catapults": "Katapulte",
      "Flamethrowers": "Flammenwerfer",
      "Grenades": "Granaten",
      "Mines": "Minen",
      "Missiles": "Raketen",
      "Rocket Launchers & Torpedoes": "Werfer & Torpedos",
      "Vehicular Weapons": "Fahrzeugwaffen"
    };
    return map[cat];
  },

  // Reichweite bei Mächten (system.range): "Sm"/"Smarts" → "Verstand",
  // "x 2"/"x2" → "×2" (Malzeichen wie im deutschen Regelwerk). Unverändertes
  // liefert undefined (siehe "actionButtons").
  "powerRange": (range) => {
    if (!range || typeof range !== 'string') return undefined;
    const ersetzt = range
      .replace(/Smarts/g, "Verstand")
      .replace(/\bSm\b/g, "Verstand")
      .replace(/\bx\s*(\d)/g, "×$1")
      .replace(/\bTouch\b/g, "Berührung")
      .replace(/\bSelf\b/g, "Selbst")
      .replace(/\bCone Template\b/g, "Kegelschablone")
      .replace(/Sound/g, "Geräusch")
      .replace(/Silence/g, "Stille");
    return ersetzt === range ? undefined : ersetzt;
  },

  "powerDuration": (duration) => {
    if (!duration || typeof duration !== 'string') return undefined;
    const fullMap = {
      "A brief conversation of about five minutes": "Ein kurzes Gespräch von etwa fünf Minuten",
      "Until the end of the victim's next turn": "Bis zum Ende des nächsten Zugs des Opfers",
    };
    if (fullMap[duration]) return fullMap[duration];
    const ersetzt = duration
      .replace(/\bInstant\b/g, "Sofort")
      .replace(/\bSpecial\b/g, "Speziell")
      .replace(/\bOne Hour\b/g, "Eine Stunde")
      .replace(/\bOne hour\b/g, "Eine Stunde")
      .replace(/\bone hour\b/g, "eine Stunde")
      .replace(/\b[Mm]inutes\b/g, "Minuten")
      .replace(/\bdetect\b/g, "Entdecken")
      .replace(/\bconceal\b/g, "Verbergen")
      .replace(/\bboost\b/g, "Erhöhen")
      .replace(/\blower\b/g, "Senken")
      .replace(/\bSound\b/g, "Geräusch")
      .replace(/\bSilence\b/g, "Stille")
      .replace(/\bslot\b/g, "Trägheit")
      .replace(/\bspeed\b/g, "Beschleunigung");
    return ersetzt === duration ? undefined : ersetzt;
  },

  // system.actions.trait: der deutsche Wert muss zum Fertigkeits-/Attributnamen
  // auf dem Charakterbogen passen, sonst findet SWADE die Probe nicht.
  // Unbekanntes liefert `undefined` statt des Originals (siehe "actionButtons").
  // Trägt die Eintrags-Übersetzung ein „Aktionen"-Objekt, stellt sich dieses
  // Wörterbuch zurück: sonst belegen Typ- und Pack-Zuordnung denselben Pfad mit
  // verschiedenen Werten und der Welt-Konverter schreibt sie abwechselnd.
  "actionTrait": (trait, translation, _quelle, _kompendium, alle) => {
    if (typeof translation === 'string' && translation) return translation;
    if (alle?.Aktionen && typeof alle.Aktionen === 'object') return undefined;
    if (typeof trait !== 'string' || !trait) return undefined;
    const map = {
      "Persuasion": "Überreden",
      "Intimidation": "Einschüchtern",
      "Fighting": "Kämpfen",
      "Athletics": "Athletik",
      "Vigor": "Konstitution",
      "Strength": "Stärke",
      "Shooting": "Schießen",
      "Healing": "Heilen",
      "Notice": "Wahrnehmung",
      "Stealth": "Heimlichkeit",
      "Common Knowledge": "Allgemeinwissen",
      "Academics": "Geisteswissenschaften",
      "Battle": "Kriegskunst",
      "Boating": "Seefahrt",
      "Driving": "Fahren",
      "Electronics": "Elektronik",
      "Faith": "Glaube",
      "Focus": "Fokus",
      "Gambling": "Glücksspiel",
      "Hacking": "Hacken",
      "Occult": "Okkultismus",
      "Performance": "Darbietung",
      "Piloting": "Pilot",
      "Psionics": "Psionik",
      "Repair": "Reparieren",
      "Research": "Recherche",
      "Riding": "Reiten",
      "Science": "Naturwissenschaften",
      // Reparatur-Eintrag für Welten mit dem alten Wert.
      "Wissenschaft": "Naturwissenschaften",
      "Spellcasting": "Zaubern",
      "Survival": "Überleben",
      "Taunt": "Provozieren",
      "Thievery": "Diebeskunst",
      "Weird Science": "Verrückte Wissenschaft",
      // Probenname: Das System vergleicht mit seinem eigenen Attributnamen.
      "Agility": "Geschick",
      "Smarts": "Verstand",
      "Spirit": "Willenskraft",
    };
    return map[trait];
  },

  // GILT AUCH FÜR "actionTrait" UND "weaponNotes":
  // Auf system.notes, system.actions.additional und system.actions.trait
  // schreibt auch argas-swade-scifi-companion-german, dort unter anderen
  // Feldnamen. Babele hält die Zuordnungen deshalb für eigenständig und wendet
  // beide nacheinander auf denselben Pfad an – wer zuletzt schreibt, gewinnt.
  // Ein Converter darf hier also NUR zurückgeben, was er wirklich übersetzt hat:
  // bei Objekten ein Teilobjekt (Babele mischt es per mergeObject ein), sonst
  // `undefined`. Gibt er den Originalwert zurück, überschreibt er damit die
  // fertige Übersetzung des anderen Moduls.
  "actionButtons": (additional, translation, _quelle, _kompendium, alle) => {
    const nameMap = ACTION_NAME_MAP;
    const traitMap = {
      "Persuasion": "Überreden",
      "Intimidation": "Einschüchtern",
      "Fighting": "Kämpfen",
      "Athletics": "Athletik",
      "Vigor": "Konstitution",
      "Strength": "Stärke",
      "Shooting": "Schießen",
      "Healing": "Heilen",
      "Notice": "Wahrnehmung",
      "Stealth": "Heimlichkeit",
      "Common Knowledge": "Allgemeinwissen",
      "Academics": "Geisteswissenschaften",
      "Battle": "Kriegskunst",
      "Boating": "Seefahrt",
      "Driving": "Fahren",
      "Electronics": "Elektronik",
      "Faith": "Glaube",
      "Focus": "Fokus",
      "Gambling": "Glücksspiel",
      "Hacking": "Hacken",
      "Occult": "Okkultismus",
      "Performance": "Darbietung",
      "Piloting": "Pilot",
      "Psionics": "Psionik",
      "Repair": "Reparieren",
      "Research": "Recherche",
      "Riding": "Reiten",
      "Science": "Naturwissenschaften",
      // Reparatur-Eintrag für Welten mit dem alten Wert.
      "Wissenschaft": "Naturwissenschaften",
      "Spellcasting": "Zaubern",
      "Survival": "Überleben",
      "Taunt": "Provozieren",
      "Thievery": "Diebeskunst",
      "Weird Science": "Verrückte Wissenschaft",
      // Probenname: Das System vergleicht mit seinem eigenen Attributnamen.
      "Agility": "Geschick",
      "Smarts": "Verstand",
      "Spirit": "Willenskraft",
    };
    if (translation && typeof translation === 'object') return translation;
    // Eintrag mit „Aktionen"-Objekt hat Vorrang – siehe "actionTrait".
    if (alle?.Aktionen && typeof alle.Aktionen === 'object') return undefined;
    if (!additional || typeof additional !== 'object' || Array.isArray(additional)) return undefined;
    const patch = {};
    for (const [key, val] of Object.entries(additional)) {
      const uebersetzt = {};
      if (val?.name && nameMap[val.name]) {
        uebersetzt.name = nameMap[val.name];
      }
      if (val?.override && traitMap[val.override]) {
        uebersetzt.override = traitMap[val.override];
      }
      if (Object.keys(uebersetzt).length) patch[key] = uebersetzt;
    }
    return Object.keys(patch).length ? patch : undefined;
  },

  // Wie "actionButtons", aber nur in Packs des Grundregelwerks: bei Ausrüstung
  // bringen andere Module eigene, teils abweichend benannte Aktionen mit.
  "coreActionButtons": (additional, translation, quelle, kompendium, alle) => {
    if (!argaCorePack(kompendium)) return undefined;
    return converters.actionButtons(additional, translation, quelle, kompendium, alle);
  },

  // Rang, Reichweite und Dauer von Mächten ohne Eintragsdaten (eingebettet in
  // Akteuren des Bestiariums), nur im Grundregelwerk: Item.power gilt
  // modulübergreifend, andere Module übersetzen diese Felder selbst.
  "corePowerRank": (rank, _translation, _quelle, kompendium) => {
    if (!argaCorePack(kompendium)) return undefined;
    return converters.powerRank(rank);
  },

  "corePowerRange": (range, _translation, _quelle, kompendium) => {
    if (!argaCorePack(kompendium)) return undefined;
    return converters.powerRange(range);
  },

  // "Sm" als Dauer steht so in den Originaldaten (Unsichtbarkeit des Lich).
  "corePowerDuration": (duration, _translation, _quelle, kompendium) => {
    if (!argaCorePack(kompendium)) return undefined;
    if (duration === 'Sm') return 'Verstand';
    return converters.powerDuration(duration);
  },

  "sourceTranslation": (source) => {
    const map = {
      "SWADE Core Rules": "Grundregelwerk",
      "Savage Worlds Adventure Edition": "Grundregelwerk",
      "": ""
    };
    return map[source];
  },

  // Eintrags-Übersetzung hat Vorrang; wo dieser Converter nichts ändert, gibt
  // er `undefined` zurück statt des Originals (siehe "actionButtons").
  "weaponNotes": (notes, translation, _quelle, _kompendium, alle) => {
    if (typeof translation === 'string' && translation) return translation;
    // Eintrag mit „Notizen"-Übersetzung hat Vorrang – siehe "actionTrait".
    if (typeof alle?.Notizen === 'string' && alle.Notizen) return undefined;
    if (!notes || typeof notes !== 'string') return undefined;
    const map = {
      "Two hands": "Zweihändig",
      "Parry +1": "Parade +1",
      "+1 Parry, Reach 1": "Parade +1, Reichweite 1",
      "Parry +1, Reach 1": "Parade +1, Reichweite 1",
      "Parry +1, Reach 1, Two hands": "Parade +1, Reichweite 1, Zweihändig",
      "Parry −1, Two hands": "Parade -1, Zweihändig",
      "Parry –1, two hands": "Parade -1, Zweihändig",
      "Parry -1, Two hands": "Parade -1, Zweihändig",
      "Reach 1": "Reichweite 1",
      "Reach 1, Two hands": "Reichweite 1, Zweihändig",
      "Reach 1, two hands": "Reichweite 1, Zweihändig",
      "Reach 2": "Reichweite 2",
      "Reach 2, Two hands": "Reichweite 2, Zweihändig",
      "Reach 2, two hands": "Reichweite 2, Zweihändig",
      "AP 1": "PB 1",
      "AP 2": "PB 2",
      "Spiked, AP 1": "Mit Schlagdorn, PB 1",
      "Cannot be thrown": "Kann nicht geworfen werden.",
      "Hand-drawn": "Handgespannt",
      "Ignores shield bonus": "Ignoriert Boni durch Schilde",
      "Two hands, +2 damage to break objects": "Zweihändig, +2 Schaden gegen Gegenstände",
      "Critical Failure hits the user": "Kritischer Fehlschlag trifft den Angreifer.",
      "Includes cavalry sabers": "Beinhaltet Reitersäbel",
      "Basic swords and scimitars": "Standardschwerter und Krummschwerter",
      "Often carried by law enforcement": "Oft die Waffe von Gesetzeshütern",
      "A sign of low status or thuggery": "Für arme Schlucker und Kriminelle",
      "Do not count as a weapon for Unarmed Defender": "Zählt nicht als Waffe für die Regel Unbewaffneter Verteidiger.",
      "Black powder weapons are Reload 3.": "Schwarzpulverwaffen haben Nachladen 3.",
      "Black powder weapons are Reload 3. Treat as Shotgun.": "Schwarzpulverwaffen haben Nachladen 3. Regeln wie Schrotflinte.",
      "Reload 4. The tight rifling requires four actions to reload instead of the usual three.": "Nachladen 4. Der gezogene Lauf erfordert vier Aktionen zum Nachladen statt der üblichen drei.",
      "Requires a windlass to load. Reload 2": "Wird mit Kurbel gespannt. Nachladen 2.",
      "Str+d6 and Parry +1 attached to rifle, Reach 1, two hands": "Stä+W6 und Parade +1 wenn an einem Gewehr befestigt, Reichweite 1, Zweihändig",
      "Basic tools in handle add +1 to Survival rolls": "Einfache Werkzeuge im Griff, +1 auf Überlebensproben.",
      "AP 2 when charging, Reach 2, only usable in mounted combat": "PB 2 bei Sturmangriff, Reichweite 2, nur einsetzbar im berittenen Kampf",
      "Reach 1. Parry +1 if used two-handed": "Reichweite 1, Parade +1 bei Verwendung mit zwei Händen.",
      "A shotgun shell on a stick used in melee; must be reloaded with a fresh shell (one action)": "Eine Schrotpatrone an einem Stock, der im Nahkampf verwendet wird; muss mit einer neuen Patrone nachgeladen werden (eine Aktion)",
      "A successful hit means the target is Entangled (see page 98). The net is Hardness 10 and vulnerable only to cutting attacks.": "Bei einem erfolgreichen Treffer ist das Ziel Festgehalten. Das Netz hat Härte 10 und ist nur durch Schnittangriffe zu zerstören.",
      "−2 to be Noticed if hidden": "-2 auf Wahrnehmungsprobe wenn versteckt.",
      "No Recoil, Overcharge, Cauterize": "Kein Rückstoß, Überladen, Kauterisieren",
      "Laser Battery, Pistol": "Laserbatterie, Pistole",
      "Laser Battery, SMG/Rifle": "Laserbatterie, MP/Gewehr",
      "Heavy Weapon": "Schwere Waffe",
      "Heavy Weapon.": "Schwere Waffe",
      "Heavy": "Schwere Waffe",
      "MBT": "MFS",
      "MBT, Heavy Weapon": "MFS, Schwere Waffe",
      "MBT, Heavy Weapon.": "MFS, Schwere Waffe",
      "SBT": "KFS",
      "SBT, Heavy Weapon": "KFS, Schwere Waffe",
      "LBT": "GFS",
      "LBT, Heavy Weapon.": "GFS, Schwere Waffe.",
      "Creates an area of smoke in a LBT that obscures vision (–4).": "Erzeugt ein Gebiet voller Rauch in der Größe einer GFS, das die Sicht behindert (-4).",
      // Ganze Sätze wortgleich mit den „Notizen" der Packs swade-special-weapons
      // und swade-armor: der Wortersatz unten ließe den Satzrest englisch.
      "Targets must make a Vigor roll (at –2 with a raise) or be Stunned.": "Ziele müssen eine Konstitutionsprobe ablegen (mit -2 bei einer Steigerung) um nicht @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03stunned0000000]{Betäubt} zu werden.",
      "MBT, Snapfire. A grenade launcher mounted on the bottom of an assault rifle.": "MFS, Schnellschuss-Malus. Ein Granatwerfer, der unter dem Lauf eines Sturmgewehrs montiert wird.",
      "MBT, Snapfire. The standard American anti-tank weapon in World War II. Additional warheads weigh 9 lbs and cost $50. WWII price.": "MFS, Schnellschuss-Malus. Die übliche amerikanische Panzerabwehrwaffe im Zweiten Weltkrieg. Zusätzliche Raketen wiegen 4,5 kg und kosten $50. Preis entspricht der Zeit des Zweiten Weltkriegs.",
      "MBT, Snapfire. Literally, the “tank terror” rocket launcher used by German forces in World War II.": "MFS, Schnellschuss-Malus. Der Raketenwerfer, den deutsche Truppen während des Zweiten Weltkriegs verwendeten.",
      "MBT, A heavy American anti-tank weapon of the modern era.": "MFS, Eine schwere, amerikanische Panzerabwehrwaffe der Moderne.",
      "Snapfire. The standard American anti-tank weapon in Vietnam.": "MFS, Schnellschuss-Malus. Die übliche amerikanische Panzerabwehrwaffe in Vietnam.",
      "Heavy Weapon, AP 5 vs. ½ the vehicle’s Armor value (round up).": "Schwere Waffe, MFS, PB 5 gegen 1/2 der Fahrzeugpanzerung (aufgerundet).",
      "These deadly anti-personnel mines are designed to pop up into the air and rain shrapnel down from about head-height. Only full overhead cover offers an Armor bonus against such devices. Simply being prone offers no protection from these deadly explosives.": "KFS, Diese tödlichen Antipersonenminen sind darauf ausgelegt, in die Luft zu springen und auf Kopfhöhe Schrapnell zu verschleudern. Nur vollständige Deckung von oben bietet einen Panzerungsbonus gegen diese Apparaturen. Einfach auf dem Boden zu liegen schützt in keiner Weise vor diesen tödlichen Minen.",
      "Claymores fire a spray of deadly steel balls in a 60° frontal arc. Everyone within 12″ (24 yards) is automatically hit. Roll a die for all other targets up to 50″ (100 yards). Those who get an odd result are also hit.": "Speziell, Claymores feuern einen Regen tödlicher Stahlkugeln in einem vorderen Schussbereich von 60° ab. Jeder innerhalb von 12“ (24 Metern) wird automatisch getroffen. Wirf einen Würfel bei Zielen bis 50“ (100 Metern). Wer ein ungerades Ergebnis erzielt, wird ebenfalls getroffen.",
      "Light, armored clothing made from complex polymers or advanced ballistic weave.": "Leichte, gepanzerte Kleidung aus komplexen Polymeren oder fortschrittlichem ballistischem Tuch.",
      "A full suit of armor with boots and gloves.": "Eine vollständige Rüstung mit Stiefeln und Handschuhen.",
      "–1 to vision-based Notice rolls.": "-1 auf Sicht-basierte Wahrnehmungsproben.",
      "Bombproof suits aren’t built for flexibility except in the hands, which are uncovered. Agility and related skills that require more than manual dexterity cannot exceed d6 while wearing the suit, and Pace is reduced by 2 (in addition to Minimum Strength penalties).": "Bombenschutzanzüge sind nicht auf Beweglichkeit ausgelegt, außer an den unbedeckten Händen. Geschicklichkeit und verknüpfte Fertigkeiten, die mehr als reine Fingerfertigkeit erfordern, können beim Tragen des Anzugs nicht höher als W6 sein; die Bewegungsweite ist um -2 reduziert (zusätzlich zu Abzügen durch Mindeststärke).",
      "Acts as an Intimidation Test against everyone not in the affected area": "Wird als Einschüchterungstest gegen jedes Ziel außerhalb des Wirkbereichs gehandelt.",
      "Heavy Weapon. A short range, heat-seeking missile fired from an aircraft.": "Schwere Waffe. Eine wärmesuchende Kurzstreckenrakete, die aus einem Flugzeug abgefeuert wird.",
      "Heavy Weapon. A wire-guided missile fired from a portable or vehicle-mounted launcher. Doesn\u2019t require a lock\u2014just a Shooting roll, and can\u2019t be jammed.": "Schwere Waffe. Eine drahtgelenkte Rakete, die aus einem tragbaren oder auf einem Fahrzeug montierten Werfer abgefeuert wird. Erfordert keine Zielerfassung, nur eine Schießenprobe, und kann nicht elektronisch gestört werden.",
      "All types of shot are Heavy Weapons, Reload 8. Two crew members may reload at the same time.": "Alle Arten von Kanonengeschossen sind Schwere Waffen mit Nachladen 8. Zwei Besatzungsmitglieder können gleichzeitig nachladen.",
      "MBT, Heavy Weapon, Reload time is every 5 minutes with a crew of 4.": "MFS, Schwere Waffe, Nachladezeit ist 5 Minuten für eine Mannschaft von 4.",
      "Heavy Weapon. A laser-guided missile fired from a vehicle-mounted launcher.": "Schwere Waffe. Eine lasergelenkte Rakete, die aus einem auf einem Fahrzeug montierten Werfer abgefeuert wird.",
      "Heavy Weapon. A medium range, radar-guided missile fired from an aircraft.": "Schwere Waffe. Eine radargelenkte Mittelstreckenrakete, die aus einem Flugzeug abgefeuert wird.",
      // Wortgleich mit den „Notizen" des Packs swade-equipment (Kanonenmunition).
      "24\" path, 2d6 damage, MBT": "24“ Pfad, 2W6 Schaden, MFS",
      "50/100/200, 3d6+1, AP 4": "50/100/200, 3W6+1, PB 4",
      "50/100/200, 3d6, MBT": "50/100/200, 3W6, MFS",
      "3× Small Burst Templates": "Drei kleine Flächenschablonen",
      "Scaly hide.": "Schuppenhaut",
      "Small, Medium or Large Blast Template": "Kleine, Mittlere oder Große Flächenschablone",
      "Cone Template": "Kegelschablone",
      "Cone Template, nonlethal damage": "Kegelschablone, Betäubungsschaden",
      "Nonlethal damage": "Betäubungsschaden",
      "Small Blast Template": "Kleine Flächenschablone",
      "Used by trolls.": "Wird von Trollen benutzt.",
      "Uses Shooting. Range 1/2/4. Shots 3 before needing to be recharged for at least two hours. Victims must make a Vigor roll at –2 or be Stunned.": "Verwendet Schießen. FRW 1/2/4. 3 Schuss, dann muss die Waffe mindestens zwei Stunden lang aufgeladen werden. Opfer muss eine Konstitutionsprobe mit -2 ablegen, um nicht Betäubt zu werden.",
      "Use Shooting (or Fighting if engaged). No Range Penalty but max range is 2″ (about 10 feet), Shots 5, victim must make Vigor roll at –2 or be Stunned.": "Verwende Schießen (oder Kämpfen im Nahkampf). Kein Entfernungsabzug, doch maximale Reichweite ist 2“ (4 m), 5 Schuss, Opfer muss eine Konstitutionsprobe mit -2 ablegen, um nicht Betäubt zu werden.",
    };
    // Exakter Treffer; `in` greift auch bei leerem Zielwert.
    if (notes in map) return map[notes];
    const ersetzt = notes
      .replace(/\bTwo hands\b/gi, "Zweihändig")
      .replace(/\btwo hands\b/g, "Zweihändig")
      .replace(/\bParry\b/g, "Parade")
      .replace(/\bReach\b/g, "Reichweite")
      .replace(/\bHeavy Weapon\b/g, "Schwere Waffe")
      .replace(/\bHeavy\b/g, "Schwere Waffe")
      .replace(/\bSnapfire\b/g, "Schnellschuss-Malus")
      .replace(/\bCauterize\b/g, "Kauterisieren")
      .replace(/\bOvercharge\b/g, "Überladen")
      .replace(/\bNo Recoil\b/g, "Kein Rückstoß")
      .replace(/\bAP\b/g, "PB")
      .replace(/\bMBT\b/g, "MFS")
      .replace(/\bSBT\b/g, "KFS")
      .replace(/\bLBT\b/g, "GFS");
    if (ersetzt === notes) return undefined;
    // Bleibt neben den ersetzten Begriffen noch Text stehen, wäre das Ergebnis
    // halb englisch (Notizen anderer, nicht übersetzter Module) – dann bleibt
    // die Notiz ganz im Original.
    const rest = ersetzt
      .replace(/Zweihändig|Parade|Reichweite|Schwere Waffe|Schnellschuss-Malus|Kauterisieren|Überladen|Kein Rückstoß|PB|MFS|KFS|GFS/g, '')
      .replace(/[^\p{L}]/gu, '');
    return rest ? undefined : ersetzt;
  },

  // Reichweite von Waffen (system.range): meist reine Zahlen ("12/24/48"), die
  // unverändert bleiben; übersetzt werden nur die wenigen Textangaben.
  "weaponRange": (range) => {
    if (!range || typeof range !== 'string') return undefined;
    return {
      "Cone Template": "Kegelschablone",
      "Cone or MBT": "Kegel oder MFS",
      "24\" path": "24\" Pfad",
    }[range];
  },

  "weaponAmmo": (ammo) => {
    if (!ammo || typeof ammo !== 'string') return undefined;
    const map = {
      "Arrows/Bolts": "Pfeile/Bolzen",
      "Sling stones": "Schleudersteine",
      "Shot (w/ powder)": "Kugel (mit Schwarzpulver)",
      "Bullets, Medium": "Patronen, Mittel",
      "Bullets, Large": "Patronen, Groß",
      "Bullets, Small": "Patronen, Klein",
      "Shotgun Shells": "Schrotpatronen",
      "Colt 1911 Magazine": "Colt 1911 Magazin",
      "Barrett Magazine": "Barrett Magazin",
      "Desert Eagle Magazine": "Desert Eagle Magazin",
      "Glock (9mm) Magazine": "Glock (9mm) Magazin",
      "H&K MP5 Magazine": "H&K MP5 Magazin",
      "M-16 Magazine": "M-16 Magazin",
      "Ruger Magazine": "Ruger Magazin",
      "Steyr AUG Magazine": "Steyr AUG Magazin",
      "Tommy Gun Magazine": "Tommy Gun Magazin",
      "Uzi Magazine": "Uzi Magazin",
      "AK47 Magazine": "AK47 Magazin",
      "Laser Battery, Pistol": "Laserbatterie, Pistole",
      "Laser Battery, Rifle / SMG": "Laserbatterie, Gewehr / MP",
      "Laser Battery, Gatling": "Laserbatterie, Gatling",
      "Canister Shot (Cannon)": "Kartätsche (Kanone)",
      "Solid Shot (Cannon)": "Rundgeschoss (Kanone)",
      "Shrapnel Shot (Cannon)": "Schrapnell (Kanone)",
    };
    if (map[ammo]) return map[ammo];
    const ersetzt = ammo
      .replace(/\bMagazine\b/g, "Magazin")
      .replace(/\bBullets\b/g, "Patronen")
      .replace(/\bMedium\b/g, "Mittel")
      .replace(/\bLarge\b/g, "Groß")
      .replace(/\bSmall\b/g, "Klein")
      .replace(/\bShotgun Shells\b/g, "Schrotpatronen")
      .replace(/\bArrows\/Bolts\b/g, "Pfeile/Bolzen")
      .replace(/\bLaser Battery\b/g, "Laserbatterie");
    return ersetzt === ammo ? undefined : ersetzt;
  },

  "vehicleSkill": (skill) => {
    if (!skill || typeof skill !== 'string') return undefined;
    const map = {
      "Driving": "Fahren",
      "Piloting": "Pilot",
      "Boating": "Seefahrt",
      "Riding": "Reiten",
      "Electronics": "Elektronik",
    };
    return map[skill];
  },

  "vehicleCategory": (cat) => {
    if (!cat || typeof cat !== 'string') return undefined;
    // Einheitlich "Gattung (Zusatz)", damit Zusammengehöriges in Auswahllisten
    // untereinander steht. "Civilian" enthält nur Flugzeuge.
    const map = {
      "Civilian": "Flugzeuge (zivil)",
      "Civilian Vehicles": "Fahrzeuge (zivil)",
      "Futuristic Military Vehicles": "Militärfahrzeuge (futuristisch)",
      "Modern Military Aircraft": "Militärflugzeuge (modern)",
      "Watercraft": "Wasserfahrzeuge",
      "World War II Military Aircraft": "Militärflugzeuge (2. Weltkrieg)",
      "World War II Military Vehicles": "Militärfahrzeuge (2. Weltkrieg)",
    };
    return map[cat];
  },

  // Array-Feld: mergeObject ersetzt es als Ganzes. Die Zuordnung gilt für alle
  // Item-Typen und damit auch in Packs fremder Module; dort bleibt das Feld
  // deren Convertern überlassen.
  "grantsTranslation": (original, translation, _quelle, kompendium) => {
    if (!Array.isArray(original)) return undefined;
    if (!argaCorePack(kompendium)) return undefined;
    // Beschriftung des Verweises (`grants[].name`), nach dem englischen
    // Wortlaut: Sie weicht teils vom Namen des verliehenen Items ab.
    const labelMap = {
      "Adaptable": "Anpassungsfähig",
      "All Thumbs": "Zwei linke Hände",
      "Ancestral Enemy": "Volksfeind",
      "Ancestral Enemy (Demons & Devils)": "Volksfeind (Dämonen & Teufel)",
      "Aquatic": "Wasserwesen/Amphibisches Wesen",
      "Arcane Background (Miracles)": "Arkaner Hintergrund (Wunder)",
      "Armor +2": "Panzerung +2",
      "Bite": "Biss",
      "Bloodthirsty": "Blutrünstig",
      "Can't Swim": "Nichtschwimmer",
      "Champions": "Auserwählter",
      "Claws": "Klauen",
      "Construct": "Konstrukt",
      "Dependency": "Abhängigkeit",
      "Double Tap": "Doppelschuss",
      "Environmental Weakness": "Anfälligkeit für Naturgewalten",
      "Faith": "Glaube",
      "Fear Action": "Furchterregend",
      "Flight": "Fliegen",
      "Frail": "Zerbrechlich",
      "Frenzy": "Schneller Angriff",
      "Heritage": "Erbe",
      "Improved Frenzy": "Blitzschneller Angriff",
      "Jack of All Trades Action": "Alleskönner",
      "Keen Senses": "Scharfe Sinne",
      "Low Light Vision": "Nachtsicht",
      "Luck": "Glück",
      "Natural Bite": "Biss",
      "Outsider": "Außenseiter",
      "Outsider (Major)": "Außenseiter (Schwer)",
      "Pacifist (Major)": "Pazifist (Schwer)",
      "Poison Action": "Gift",
      "Rabble Rouser Action": "Aufwiegler",
      "Reduced Pace": "Verringerte Bewegungsweite",
      "Size -1": "Größe -1",
      "Toughness": "Robustheit",
      "Vow": "Schwur",
      "Vow - Protect Humanity": "Schwur – Die Menschheit beschützen",
      "Work the Room Action": "Rampensau",
    };
    const nameMap = {
      "Champions": "Auserwählter",
      "Vow - Protect Humanity": "Schwur – Die Menschheit beschützen",
      "Ancestral Enemy (Demons & Devils)": "Volksfeind (Dämonen & Teufel)",
      "Armor +2": "Panzerung +2",
    };
    const grantNameByUuid = {
      "Compendium.swade-core-rules.swade-edges.Item.7d5eiEX0NEiaCuCJ": "Arkaner Hintergrund (Wunder)",
      "Compendium.swade-core-rules.swade-edges.Item.M2diZ7X4997YL2pa": "Aufmerksamkeit",
      "Compendium.swade-core-rules.swade-edges.Item.RxHGrVFtf2LbLr8Y": "Auserwählter",
      "Compendium.swade-core-rules.swade-hindrances.Item.97ulajnqpnVgGb63": "Schwur",
      "Compendium.swade-core-rules.swade-hindrances.Item.9cXIBRS4q3ryJJBJ": "Blutrünstig",
      "Compendium.swade-core-rules.swade-hindrances.Item.IQgZkCUMklDKYV9x": "Außenseiter",
      "Compendium.swade-core-rules.swade-hindrances.Item.S1ZceKjgKXlNGcZY": "Pazifist",
      "Compendium.swade-core-rules.swade-hindrances.Item.SN9wpZHz7aOdKCpB": "Nichtschwimmer",
      "Compendium.swade-core-rules.swade-hindrances.Item.un8FNwybGbMDEaJA": "Zwei linke Hände",
      "Compendium.swade-core-rules.swade-personal-weapons.Item.1TUtzm0rkTg1gyXo": "Klauen",
      "Compendium.swade-core-rules.swade-personal-weapons.Item.NOA98ElhCtJc4XaX": "Biss",
      "Compendium.swade-core-rules.swade-racial-abilities.Item.ADAPTFXsFJvZsIwc": "Anpassungsfähig",
      "Compendium.swade-core-rules.swade-racial-abilities.Item.ADAPTFXsFJvZsIzM": "Erbe",
      "Compendium.swade-core-rules.swade-racial-abilities.Item.AQUAsFXsFJvZsIwc": "Wasserwesen/Amphibisches Wesen",
      "Compendium.swade-core-rules.swade-racial-abilities.Item.ARMOsFXsFJvZsIwc": "Panzerung",
      "Compendium.swade-core-rules.swade-racial-abilities.Item.CONSsFXsFJvZsIwc": "Konstrukt",
      "Compendium.swade-core-rules.swade-racial-abilities.Item.DEPEsFXsFJvZsIwc": "Abhängigkeit",
      "Compendium.swade-core-rules.swade-racial-abilities.Item.FLYDsFXsFJvZsIwc": "Fliegen",
      "Compendium.swade-core-rules.swade-racial-abilities.Item.FRAIsFXsFJvZsIwc": "Zerbrechlich 1",
      "Compendium.swade-core-rules.swade-racial-abilities.Item.LOWLsFXsFJvZsIwc": "Nachtsicht",
      "Compendium.swade-core-rules.swade-racial-abilities.Item.RENMsFXsFJvZsIwc": "Volksfeind",
      "Compendium.swade-core-rules.swade-racial-abilities.Item.RPACsFXsFJvZsIwc": "Verringerte Bewegungsweite",
      "Compendium.swade-core-rules.swade-racial-abilities.Item.SIZEsFXsFJvZsIwc": "Größe -1",
      "Compendium.swade-core-rules.swade-racial-abilities.Item.TOUGhFXsFJvZsIwc": "Robustheit 1",
      "Compendium.swade-core-rules.swade-racial-abilities.Item.WEAKsFXsFJvZsIwc": "Anfälligkeit für Naturgewalten",
      "Compendium.swade-core-rules.swade-racial-abilities.Item.yaAfJYLC2kS2qCAp": "Glück (Halbling)",
      "Compendium.swade-core-rules.swade-skills.Item.5qXzjDHdjaeYnBod": "Glaube"
    };
    const result = JSON.parse(JSON.stringify(original));
    for (const grant of result) {
      if (grant?.mutation && typeof grant.mutation.name === 'string' && nameMap[grant.mutation.name] != null) {
        grant.mutation.name = nameMap[grant.mutation.name];
      }
      // Die Eintrags-Übersetzung ist nach der englischen Beschriftung geschlüsselt.
      const enLabel = grant?.name;
      if (typeof enLabel === 'string' && labelMap[enLabel] != null) grant.name = labelMap[enLabel];
      const de = (translation && typeof translation === 'object') ? translation[enLabel] : null;
      if (de == null) continue;
      grant.mutation = grant.mutation || {};
      const ag = grant.mutation.flags?.['swade-core-rules'];
      if (ag && typeof ag === 'object' && 'abilityGrant' in ag) {
        ag.abilityGrant = de;
      } else {
        grant.mutation.system = grant.mutation.system || {};
        grant.mutation.system.description = de;
        if (typeof grant.mutation.name !== 'string' || !grant.mutation.name) {
          const dn = grantNameByUuid[grant?.uuid];
          if (dn) grant.mutation.name = dn;
        }
      }
    }
    // Nichts übersetzt → `undefined` statt einer Vollkopie (siehe "actionButtons").
    return JSON.stringify(result) === JSON.stringify(original) ? undefined : result;
  },

  "choiceSetsTranslation": (original) => {
    if (!Array.isArray(original)) return undefined;
    const titleMap = {
      "Choose Flight Pace.": "Bewegungsweite (Fliegen) wählen",
      "Aquatic or Semi-Aquatic - Choose one.": "Wähle die Art des Aquarianers:",
      "Pick Toughness Value.": "Robustheit – Wert wählen",
      "Reduced Pace": "Verringerte Bewegungsweite (Boden)",
      "Armor - Choose Amount": "Panzerung - Anzahl wählen",
      "Choose Heritage.": "Erbe wählen",
      "Poor Parry - Choose one.": "Schlechte Parade - Wert wählen",
      "Parry Increase - Choose one.": "Parade erhöhen - Wert wählen",
      "Claws - Choose one.": "Klauen - Wert wählen",
      "Horn Type - Choose one.": "Hörner - Wert wählen",
      "Choose Rank of Edge Taken.": "Rang des Talents wählen",
      "Power Choice.": "Macht wählen",
      "Choose Ancestries' Reach.": "Reichweite der Abstammung wählen",
      "Choose Regeneration Type.": "Regenerationsart wählen",
      "Choose Size.": "Größe wählen",
      "Choose Sleep Reduction Type.": "Art der Schlafreduktion wählen",
      "Poison, Disease, or Both - Choose one.": "Gift, Krankheit oder beides – Wähle eins",
      "Poisonous Touch - Choose one.": "Giftige Berührung - Wähle eins",
      "Hindrance Type - Choose one.": "Handicap-Typ - Wähle eins",
      "Pick a Skill.": "Fertigkeit wählen",
      "Choose a Skill.": "Fertigkeit wählen",
      "Choose Skill to Remove.": "Zu entfernende Fertigkeit wählen",
      "Attribute Increase": "Attributserhöhung",
      "Attribute Penalty": "Attributsabzug",
      "Pick if Skill is Common or Uncommon In Campaign.": "Nützlichkeit der Fertigkeit in dieser Kampagne",
    };
    const choiceMap = {
      "Pace 6": "Bewegungsweite 6",
      "Pace 12": "Bewegungsweite 12",
      "Pace 24 Run 2d6": "Bewegungsweite 24, Sprintwürfel 2W6",
      "Aquatic": "Wasserwesen",
      "Semi-Aquatic": "Amphibisches Wesen",
      "Toughness +1": "Robustheit +1",
      "Toughness +2": "Robustheit +2",
      "Toughness +3": "Robustheit +3",
      "Reduced Pace -1": "Verringerte Bewegungsweite -1",
      "Reduced Pace -2": "Verringerte Bewegungsweite -2",
      "Armor 1": "Panzerung 1 (+2)",
      "Armor 2": "Panzerung 2 (+4)",
      "Armor 3": "Panzerung 3 (+6)",
      "Adaptable": "Anpassungsfähig",
      "Agile": "Geschickt",
      "Poor Parry -1": "Schlechte Parade -1",
      "Poor Parry -2": "Schlechte Parade -2",
      "Poor Parry -3": "Schlechte Parade -3",
      "Parry +1": "Parade +1",
      "Parry +2": "Parade +2",
      "Parry +3": "Parade +3",
      "Claws Str+d4": "Klauen Stärke+W4",
      "Claws Str+d6": "Klauen Stärke+W6",
      "Claws Str+d6 AP 2": "Klauen Stärke+W6 PB 2",
      "Str+d4": "Stärke+W4",
      "Str+d6": "Stärke+W6",
      "Novice": "Anfänger",
      "Seasoned": "Fortgeschritten",
      "Veteran": "Veteran",
      "Heroic": "Heroisch",
      "One Power": "Eine Macht",
      "Two Powers": "Zwei Mächte",
      "Three Powers": "Drei Mächte",
      "Four Powers": "Vier Mächte",
      "Five Powers": "Fünf Mächte",
      "Reach 1": "Reichweite 1",
      "Reach 2": "Reichweite 2",
      "Reach 3": "Reichweite 3",
      "Regeneration (Slow)": "Regeneration (Langsam)",
      "Regeneration (Slow + Injuries)": "Regeneration (Langsam + Verletzungen)",
      "Size 1": "Größe 1",
      "Size 2": "Größe 2",
      "Size 3": "Größe 3",
      "Half Normal Amount": "Halb so viel wie normal",
      "Never Sleeps": "Schläft nie",
      "Poison": "Gift",
      "Disease": "Krankheit",
      "Both": "Beides",
      "Mild": "Leichtes Gift",
      "Knockout": "K.O. - Gift",
      "Lethal": "Tödliches Gift",
      "Paralyzing": "Lähmendes Gift",
      "Minor": "leicht",
      "Major": "schwer",
      "Common Skill": "Wird häufiger verwendet",
      "Uncommon Skill": "Wird seltener verwendet",
      "Agility": "Geschicklichkeit",
      "Smarts": "Verstand",
      "Spirit": "Willenskraft",
      "Strength": "Stärke",
      "Vigor": "Konstitution",
      "Agility Penalty": "Geschicklichkeit",
      "Smarts Penalty": "Verstand",
      "Spirit Penalty": "Willenskraft",
      "Strength Penalty": "Stärke",
      "Vigor Penalty": "Konstitution",
      "Academics": "Geisteswissenschaften",
      "Athletics": "Athletik",
      "Battle": "Kriegskunst",
      "Boating": "Seefahrt",
      "Common Knowledge": "Allgemeinwissen",
      "Driving": "Fahren",
      "Electronics": "Elektronik",
      "Faith": "Glaube",
      "Fighting": "Kämpfen",
      "Focus": "Fokus",
      "Gambling": "Glücksspiel",
      "Hacking": "Hacken",
      "Healing": "Heilen",
      "Intimidation": "Einschüchtern",
      "Language": "Sprache",
      "Notice": "Wahrnehmung",
      "Occult": "Okkultismus",
      "Performance": "Darbietung",
      "Persuasion": "Überreden",
      "Piloting": "Pilot",
      "Psionics": "Psionik",
      "Repair": "Reparieren",
      "Research": "Recherche",
      "Riding": "Reiten",
      "Science": "Naturwissenschaften",
      "Shooting": "Schießen",
      "Spellcasting": "Zaubern",
      "Stealth": "Heimlichkeit",
      "Survival": "Überleben",
      "Taunt": "Provozieren",
      "Thievery": "Diebeskunst",
      "Weird Science": "Verrückte Wissenschaft",
    };
    const effectMap = {
      "Flight Pace 6": "Bewegungsweite (Fliegen) 6",
      "Flight Pace 12": "Bewegungsweite (Fliegen) 12",
      "Flight Pace 24 Run 2d6": "Bewegungsweite (Fliegen) 24, Sprintwürfel 2W6",
      "Ancestry Toughness": "Robustheit (Abstammung)",
      "Reduced Pace": "Verringerte Bewegungsweite",
      "Armor 1 (Ancestry)": "Panzerung 1 (Abstammung)",
      "Armor 2 (Ancestry)": "Panzerung 2 (Abstammung)",
      "Armor 3 (Ancestry)": "Panzerung 3 (Abstammung)",
      "Heritage": "Erbe",
      "Parry Increase (Ancestry)": "Parade (Abstammung)",
      "Poor Parry (Ancestry)": "Schlechte Parade (Abstammung)",
      "Agility Increase (Ancestry)": "Geschicklichkeit erhöht (Abstammung)",
      "Smarts Increase (Ancestry)": "Verstand erhöht (Abstammung)",
      "Spirit Increase (Ancestry)": "Willenskraft erhöht (Abstammung)",
      "Strength Increase (Ancestry)": "Stärke erhöht (Abstammung)",
      "Vigor Increase (Ancestry)": "Konstitution erhöht (Abstammung)",
      "Agility Penalty (Ancestry)": "Geschicklichkeit Abzug (Abstammung)",
      "Smarts Penalty (Ancestry)": "Verstand Abzug (Abstammung)",
      "Spirit Penalty (Ancestry)": "Willenskraft Abzug (Abstammung)",
      "Strength Penalty (Ancestry)": "Stärke Abzug (Abstammung)",
      "Vigor Penalty (Ancestry)": "Konstitution Abzug (Abstammung)",
      "Size 1": "Größe 1",
      "Size 2": "Größe 2",
      "Size 3": "Größe 3",
      "Ancestry Skill d6 (Athletics)": "Abstammungsfertigkeit W6 (Athletik)",
      "Ancestry Skill d6 (Common Knowledge)": "Abstammungsfertigkeit W6 (Allgemeinwissen)",
      "Ancestry Skill d6 (Notice)": "Abstammungsfertigkeit W6 (Wahrnehmung)",
      "Ancestry Skill d6 (Persuasion)": "Abstammungsfertigkeit W6 (Überreden)",
      "Ancestry Skill d6 (Stealth)": "Abstammungsfertigkeit W6 (Heimlichkeit)",
      "Skill Bonus (+1)": "Fertigkeitsbonus (+1)",
      "Skill Bonus (+2)": "Fertigkeitsbonus (+2)",
      // Fertigkeitsnamen wortgleich mit der choiceMap oben halten.
      "Ancestry Skill Bonus (Academics)": "Fertigkeitsbonus Geisteswissenschaften (Abstammung)",
      "Ancestry Skill Bonus (Athletics)": "Fertigkeitsbonus Athletik (Abstammung)",
      "Ancestry Skill Bonus (Battle)": "Fertigkeitsbonus Kriegskunst (Abstammung)",
      "Ancestry Skill Bonus (Boating)": "Fertigkeitsbonus Seefahrt (Abstammung)",
      "Ancestry Skill Bonus (Common Knowledge)": "Fertigkeitsbonus Allgemeinwissen (Abstammung)",
      "Ancestry Skill Bonus (Driving)": "Fertigkeitsbonus Fahren (Abstammung)",
      "Ancestry Skill Bonus (Electronics)": "Fertigkeitsbonus Elektronik (Abstammung)",
      "Ancestry Skill Bonus (Faith)": "Fertigkeitsbonus Glaube (Abstammung)",
      "Ancestry Skill Bonus (Fighting)": "Fertigkeitsbonus Kämpfen (Abstammung)",
      "Ancestry Skill Bonus (Focus)": "Fertigkeitsbonus Fokus (Abstammung)",
      "Ancestry Skill Bonus (Gambling)": "Fertigkeitsbonus Glücksspiel (Abstammung)",
      "Ancestry Skill Bonus (Hacking)": "Fertigkeitsbonus Hacken (Abstammung)",
      "Ancestry Skill Bonus (Healing)": "Fertigkeitsbonus Heilen (Abstammung)",
      "Ancestry Skill Bonus (Intimidation)": "Fertigkeitsbonus Einschüchtern (Abstammung)",
      "Ancestry Skill Bonus (Language)": "Fertigkeitsbonus Sprache (Abstammung)",
      "Ancestry Skill Bonus (Notice)": "Fertigkeitsbonus Wahrnehmung (Abstammung)",
      "Ancestry Skill Bonus (Occult)": "Fertigkeitsbonus Okkultismus (Abstammung)",
      "Ancestry Skill Bonus (Performance)": "Fertigkeitsbonus Darbietung (Abstammung)",
      "Ancestry Skill Bonus (Persuasion)": "Fertigkeitsbonus Überreden (Abstammung)",
      "Ancestry Skill Bonus (Piloting)": "Fertigkeitsbonus Pilot (Abstammung)",
      "Ancestry Skill Bonus (Psionics)": "Fertigkeitsbonus Psionik (Abstammung)",
      "Ancestry Skill Bonus (Repair)": "Fertigkeitsbonus Reparieren (Abstammung)",
      "Ancestry Skill Bonus (Research)": "Fertigkeitsbonus Recherche (Abstammung)",
      "Ancestry Skill Bonus (Riding)": "Fertigkeitsbonus Reiten (Abstammung)",
      "Ancestry Skill Bonus (Science)": "Fertigkeitsbonus Naturwissenschaften (Abstammung)",
      "Ancestry Skill Bonus (Shooting)": "Fertigkeitsbonus Schießen (Abstammung)",
      "Ancestry Skill Bonus (Spellcasting)": "Fertigkeitsbonus Zaubern (Abstammung)",
      "Ancestry Skill Bonus (Stealth)": "Fertigkeitsbonus Heimlichkeit (Abstammung)",
      "Ancestry Skill Bonus (Survival)": "Fertigkeitsbonus Überleben (Abstammung)",
      "Ancestry Skill Bonus (Taunt)": "Fertigkeitsbonus Provozieren (Abstammung)",
      "Ancestry Skill Bonus (Thievery)": "Fertigkeitsbonus Diebeskunst (Abstammung)",
      "Ancestry Skill Bonus (Weird Science)": "Fertigkeitsbonus Verrückte Wissenschaft (Abstammung)",
    };
    // Namen der verliehenen Sachen in den Auswahl-Paketen
    // (`mutation.system.grants[].name`), wortgleich mit den übersetzten
    // Item-Namen der Packs.
    const grantMap = {
      "Academics": "Geisteswissenschaften",
      "Adaptable": "Anpassungsfähig",
      "Battle": "Kriegskunst",
      "Boating": "Seefahrt",
      "Driving": "Fahren",
      "Electronics": "Elektronik",
      "Faith": "Glaube",
      "Fighting": "Kämpfen",
      "Focus": "Fokus",
      "Gambling": "Glücksspiel",
      "Hacking": "Hacken",
      "Healing": "Heilen",
      "Intimidation": "Einschüchtern",
      "Language": "Sprache",
      "Natural Claws": "Klauen",
      "Natural Horns": "Hörner",
      "Occult": "Okkultismus",
      "Performance": "Darbietung",
      "Piloting": "Pilot",
      "Psionics": "Psionik",
      "Repair": "Reparieren",
      "Research": "Recherche",
      "Riding": "Reiten",
      "Science": "Naturwissenschaften",
      "Shooting": "Schießen",
      "Spellcasting": "Zaubern",
      "Survival": "Überleben",
      "Taunt": "Provozieren",
      "Thievery": "Diebeskunst",
      "Weird Science": "Verrückte Wissenschaft",
    };
    const renameMap = {
      "Toughness +1": "Robustheit +1",
      "Toughness +2": "Robustheit +2",
      "Toughness +3": "Robustheit +3",
      "Reduced Pace (-1)": "Verringerte Bewegungsweite (-1)",
      "Reduced Pace (-2)": "Verringerte Bewegungsweite (-2)",
      "Poor Parry (-1)": "Schlechte Parade (-1)",
      "Poor Parry (-2)": "Schlechte Parade (-2)",
      "Poor Parry (-3)": "Schlechte Parade (-3)",
      "Parry (+1)": "Parade (+1)",
      "Parry (+2)": "Parade (+2)",
      "Parry (+3)": "Parade (+3)",
      "Power (One Choice)": "Macht (Eine Wahl)",
      "Power (Two Choices)": "Macht (Zwei Wahlen)",
      "Power (Three Choices)": "Macht (Drei Wahlen)",
      "Power (Four Choices)": "Macht (Vier Wahlen)",
      "Power (Five Choices)": "Macht (Fünf Wahlen)",
      "Reach (1)": "Reichweite (1)",
      "Reach (2)": "Reichweite (2)",
      "Reach (3)": "Reichweite (3)",
      "Regeneration (Slow)": "Regeneration (Langsam)",
      "Regeneration (Slow + Injuries)": "Regeneration (Langsam + Verletzungen)",
      "Size 1": "Größe 1",
      "Size 2": "Größe 2",
      "Size 3": "Größe 3",
      "Immune (Poison)": "Immun (Gift)",
      "Immune (Disease)": "Immun (Krankheit)",
      "Immune (Posion & Disease)": "Immun (Gift & Krankheit)",
      "Poisonous Touch (Mild)": "Giftige Berührung (Leicht)",
      "Poisonous Touch (Knockout)": "Giftige Berührung (K.O.)",
      "Poisonous Touch (Lethal)": "Giftige Berührung (Tödlich)",
      "Poisonous Touch (Paralyzing)": "Giftige Berührung (Lähmend)",
      "Skill Penalty (-1)": "Fertigkeitsabzug (-1)",
      "Skill Penalty (-2)": "Fertigkeitsabzug (-2)",
      "Skill Penalty (-4)": "Fertigkeitsabzug (-4)",
      "Skill Bonus (+1)": "Fertigkeitsbonus (+1)",
      "Skill Bonus (+2)": "Fertigkeitsbonus (+2)",
    };
    const armorDesc = "<p>Die Spezies hat eine dicke Haut oder ist mit festem Material wie Schuppen oder sogar Fels bedeckt. Dies gewährt für jedes Mal, welches du diese Eigenschaft auswählst, +2 @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor02gear00.JournalEntryPage.02armor000000000]{Panzerung}.</p>";
    const descMap = {
      "Armor 1 (Ancestry)": armorDesc,
      "Armor 2 (Ancestry)": armorDesc,
      "Armor 3 (Ancestry)": armorDesc,
      "Heritage": "<p>Halbelfen könnten die Anmut ihres elfischen Elternteils oder die Anpassungsfähigkeit ihrer menschlichen Vorfahren erhalten. Ein Halbelf kann entweder mit einem freien Anfänger-@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01edges000000000]{Talent} seiner Wahl oder einem W6 anstelle eines W4 in @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01traits00000000]{Geschicklichkeit} beginnen (was auch sein Maximum für Geschicklichkeit auf W12+1 anhebt).</p>",
    };
    const aquaDrown = "@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor04theadv.JournalEntryPage.04drowning000000]";
    const aquaMove = "@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03movement000000]";
    const choiceMutationMap = {
      "Aquatic": {
        name: "Wasserwesen",
        description: `<p>Wasserwesen können in sauerstoffhaltigen Flüssigkeiten nicht ${aquaDrown}{ertrinken} und bewegen sich beim Schwimmen mit ihrer vollen ${aquaMove}{Bewegungsweite}.</p>`,
      },
      "Semi-Aquatic": {
        name: "Amphibisches Wesen",
        description: `<p>Ein amphibisches Wesen kann für 15 Minuten den Atem anhalten, ehe es würfeln muss, ob es ${aquaDrown}{ertrinkt}.</p>`,
      },
    };
    const result = JSON.parse(JSON.stringify(original));
    for (const set of result) {
      if (set && typeof set.title === 'string' && titleMap[set.title] != null) {
        set.title = titleMap[set.title];
      }
      for (const choice of (set?.choices || [])) {
        const choiceEn = typeof choice?.name === 'string' ? choice.name : null;
        if (choiceEn && choiceMap[choiceEn] != null) {
          choice.name = choiceMap[choiceEn];
        }
        if (choiceEn && choiceMutationMap[choiceEn] != null) {
          choice.mutation = choice.mutation || {};
          choice.mutation.name = choiceMutationMap[choiceEn].name;
          choice.mutation.system = choice.mutation.system || {};
          choice.mutation.system.description = choiceMutationMap[choiceEn].description;
          choice.addToName = false;
        }
        if (choice?.mutation && typeof choice.mutation.name === 'string' && renameMap[choice.mutation.name] != null) {
          choice.mutation.name = renameMap[choice.mutation.name];
        }
        for (const grant of (choice?.mutation?.system?.grants || [])) {
          if (typeof grant?.name === 'string' && grantMap[grant.name] != null) {
            grant.name = grantMap[grant.name];
          }
        }
        for (const eff of (choice?.mutation?.effects || [])) {
          const en = typeof eff?.name === 'string' ? eff.name : null;
          if (en && descMap[en] != null) {
            eff.description = descMap[en];
          }
          if (en && effectMap[en] != null) {
            eff.name = effectMap[en];
          }
        }
      }
    }
    // Nichts übersetzt → `undefined` statt einer Vollkopie, sonst überschreibt
    // diese Zuordnung ein anderes Modul, das denselben Array-Pfad belegt.
    return JSON.stringify(result) === JSON.stringify(original) ? undefined : result;
  }
};

// Core-Skills-Kompendium auf das Premium-Modul umstellen, damit neue Charaktere
// die übersetzten Fertigkeiten erhalten.
Hooks.once('ready', () => {
  if (!argaActive()) return;
  // Welt-Einstellung: Schreiben ist dem Spielleiter vorbehalten.
  if (!game.user?.isGM) return;
  const current = game.settings.get('swade', 'coreSkillsCompendium');
  if (current !== 'swade-core-rules.swade-skills') {
    game.settings.set('swade', 'coreSkillsCompendium', 'swade-core-rules.swade-skills');
  }
});

// Die beim Welt-Setup erzeugten Kartenstapel stecken in keinem Kompendium und
// tragen hart codierte Namen - Babele erreicht sie nicht. Umbenennung deshalb
// nach dem System-Setup ueber die Settings-IDs, beidseitig DE/EN. Nur GM, und
// nur wenn der Stapel exakt den anderen bekannten Namen traegt: ein selbst
// vergebener Name bleibt unberuehrt.
Hooks.once('swadeReady', async () => {
  if (!game.user?.isGM) return;
  const wantGerman = argaActive();
  const renames = [
    { setting: 'actionDeck',            en: 'Action Deck',               de: 'Aktionskartendeck' },
    { setting: 'actionDeckDiscardPile', en: 'Action Cards Discard Pile', de: 'Aktionskarten-Ablagestapel' },
  ];
  for (const r of renames) {
    try {
      const id = game.settings.get('swade', r.setting);
      const doc = id ? game.cards?.get(id) : null;
      if (!doc) continue;
      if (wantGerman && doc.name === r.en) {
        await doc.update({ name: r.de });
      } else if (!wantGerman && doc.name === r.de) {
        await doc.update({ name: r.en });
      }
    } catch (e) {
      console.error(`${MODULE_ID}: Umbenennen von Kartenstapel "${r.setting}" fehlgeschlagen`, e);
    }
  }
});

// Fehlt das Originalmodul, dauerhaft warnen.
Hooks.once('ready', () => {
  if (argaModuleDisabled()) return;
  if (!coreRulesActive()) {
    ui.notifications?.error('Arga\'s SWADE Translation (German): Das Originalmodul „SWADE Core Rules" ist nicht aktiv – es findet keine Übersetzung statt. Bitte aktiviere das kostenpflichtige Originalmodul.', { permanent: true });
  }
});

Hooks.once('babele.init', (babele) => {
  argaRegisterSettings();
  // Ohne aktives Originalmodul KEINE Übersetzung registrieren (Voraussetzung).
  if (argaModuleDisabled() || !coreRulesActive()) return;
  babele.registerConverters(converters);

  // ActiveEffect.changes: Standard-"structured"-Converter durch ein einfaches
  // Pfad-Mapping ersetzen. Der structured-Converter benennt sein Objekt nach den
  // change-keys; kollidieren deren Präfixe (etwa "system.pace" und
  // "system.pace.running.die"), scheitert mergeObject und Babele bricht die
  // Übersetzung des ganzen Dokuments ab. changes sind reine Mechanik.
  babele.registerMapping({
    ActiveEffect: {
      changes: 'changes',
    },
  });

  // Babeles Standard-Zuordnung zeigt description auf "system.description.value",
  // SWADE speichert sie aber als String unter "system.description"; "notes" fehlt
  // im Standard ganz. Nur für Waffen ("Item.weapon").
  babele.registerMapping({
    'Item.weapon': {
      description: 'system.description',
      notes: { path: 'system.notes', converter: 'weaponNotes' },
      actions: { path: 'system.actions.additional', converter: 'actionButtons' },
      trait: { path: 'system.actions.trait', converter: 'actionTrait' },
      coreWeaponRange: { path: 'system.range', converter: 'weaponRange' },
    },
  });

  // Weitere Item-Typen mit description als String unter system.description
  // (nicht .value); action/edge/power/gear/shield haben Zusatz-Aktionen.
  babele.registerMapping({
    'Item.skill':     { description: 'system.description' },
    'Item.ability':   { description: 'system.description' },
    // Eigener Feldname: ein gleichnamiges Feld verdrängte das Pack-Feld
    // "actions" fremder Module.
    'Item.gear': {
      description: 'system.description',
      coreGearActions: { path: 'system.actions.additional', converter: 'coreActionButtons' },
    },
    'Item.hindrance': { description: 'system.description' },
    // Schild-Items führen ihre Beschreibung wie Rüstungen als String unter
    // system.description, nicht unter .value.
    'Item.shield': {
      description: 'system.description',
      coreShieldActions: { path: 'system.actions.additional', converter: 'actionButtons' },
    },
    'Item.armor': {
      description: 'system.description',
      notes: { path: 'system.notes', converter: 'weaponNotes' },
    },
    'Item.action': {
      description: 'system.description',
      actions: { path: 'system.actions.additional', converter: 'actionButtons' },
      // Eigener Feldname: ein gleichnamiges Feld verdrängte das Pack-Feld
      // "trait" fremder Module.
      coreActionTrait: { path: 'system.actions.trait', converter: 'actionTrait' },
      coreActionCategory: { path: 'system.category', converter: 'coreActionCategory' },
    },
    'Item.edge': {
      description: 'system.description',
      actions: { path: 'system.actions.additional', converter: 'actionButtons' },
    },
    'Item.power': {
      description: 'system.description',
      actions: { path: 'system.actions.additional', converter: 'actionButtons' },
      // Feldname wie in swade-powers.json, damit vorhandene Eintrags-
      // Übersetzungen weiter greifen.
      'Ausprägung': { path: 'system.trapping', converter: 'powerTrapping' },
      // Eigene Feldnamen: gleichnamige Felder anderer Module verdrängten sich
      // gegenseitig.
      coreRank: { path: 'system.rank', converter: 'corePowerRank' },
      coreRange: { path: 'system.range', converter: 'corePowerRange' },
      coreDuration: { path: 'system.duration', converter: 'corePowerDuration' },
    },
  });

  // Verbrauchsgegenstände: Beschreibung als String unter system.description.
  babele.registerMapping({
    'Item.consumable': {
      description: 'system.description',
    },
  });

  // Ladungsnamen: SWADE legt bei jedem Item-Typ einen Eintrag "Charges" an.
  babele.registerMapping({
    Item: {
      coreCharges: { path: 'system.charges.charges', converter: 'chargeNames' },
      // Feldname wie in swade-races.json: Babele führt gleichnamige Felder
      // zusammen, die Eintrags-Übersetzungen des Packs greifen dort weiter. Ein
      // Feld "grants" verdrängte das gleichnamige Pack-Feld fremder Module.
      coreGrants: { path: 'system.grants', converter: 'grantsTranslation' },
    },
  });

  babele.register({
    module: MODULE_ID,
    lang: 'de',
    dir: 'compendiums',
  });
});

// ActiveEffect-Übersetzungen; Babele erreicht diese Namen nicht.
const effectTranslations = {
  "Alertness": "Aufmerksamkeit",
  "Ambidextrous": "Beidhändig",
  "Aristocrat": "Aristokrat",
  "Attractive": "Attraktiv",
  "Berserk": "Berserker",
  "Block": "Block",
  "Brave": "Mutig",
  "Brawler": "Raufbold",
  "Brawny": "Kräftig",
  "Bruiser": "Schläger",
  "Champion": "Auserwählter",
  "Combat Reflexes": "Kampfreflexe",
  "Elan": "Elan",
  "Fast Healer": "Schnelle Heilung",
  "Fleet-Footed": "Flink",
  "Free Runner": "Parkour",
  "Great Luck": "Großes Glück",
  "Hard to Kill": "Schwer zu töten",
  "Healer": "Heiler",
  "Holy/Unholy Warrior": "Heiliger/Unheiliger Krieger",
  "Imp Block": "Harter Block",
  "Imp Dodge": "Schnelles Ausweichen",
  "Imp Level Headed": "Sehr kühler Kopf",
  "Imp Nerves of Steel": "Stärkere Schmerzresistenz",
  "Improvisational Fighter": "Improvisationsgabe",
  "Investigator": "Ermittler",
  "Iron Jaw (Soak)": "Eisenkiefer (Schaden wegstecken)",
  "Iron Jaw (Knockout)": "Eisenkiefer (K.O. vermeiden)",
  "Level Headed": "Kühler Kopf",
  "Liquid Courage": "Mut in Flaschen",
  "Luck": "Glück",
  "Martial Artist": "Kampfkünstler",
  "Martial Warrior": "Kampfkunstmeister",
  "Master of Arms": "Meister aller Waffen",
  "Menacing": "Bedrohlich",
  "Mentalist": "Mentalist",
  "Mr. Fix It": "Reparaturgenie",
  "Nerves of Steel": "Schmerzresistenz",
  "Power Surge": "Energieschub",
  "Quick": "Schnell",
  "Rapid Recharge": "Schnelle Machtregeneration",
  "Rock and Roll!": "Volles Rohr!",
  "Soldier": "Soldat",
  "Streetwise": "Gassenwissen",
  "Strong Willed": "Starker Wille",
  "Thief": "Dieb",
  "Tough as Nails": "Zäh wie Leder",
  "Tougher than Nails": "Zäher als Leder",
  "Use Chi": "Chi",
  "Very Attractive": "Sehr Attraktiv",
  "Weapon Master": "Waffenmeister",
  "Woodsman": "Naturbursche",
  "Work the Crowd": "Echte Rampensau",
  "Bad Eyes (Minor)": "Schlechte Augen (leicht)",
  "Bad Eyes (Major)": "Schlechte Augen (schwer)",
  "Bad Luck": "Pech",
  "Can't Swim": "Nichtschwimmer",
  "Clueless": "Verpeilt",
  "Elderly": "Alt",
  "Hard of Hearing": "Schwerhörig",
  "Hesitant": "Zögerlich",
  "Mean": "Fies",
  "Mild Mannered": "Sanftmütig",
  "Obese": "Fettleibig",
  "Outsider": "Außenseiter",
  "Phobia (Minor)": "Phobie (leicht)",
  "Phobia (Major)": "Phobie (schwer)",
  "Slow (Minor)": "Langsam (leicht)",
  "Slow (Major)": "Langsam (schwer)",
  "Small": "Klein",
  "Thin Skinned (Minor)": "Dünnhäutig (leicht)",
  "Thin Skinned (Major)": "Dünnhäutig (schwer)",
  "Timid": "Feige",
  "Tongue Tied": "Schwerzüngig",
  "Ugly (Minor)": "Hässlich (leicht)",
  "Ugly (Major)": "Hässlich (schwer)",
  "Very Young": "Sehr jung",
  "Young": "Jung",
  "Agile": "Geschickt",
  "Faith": "Glaube",
  "Keen Senses": "Scharfe Sinne",
  "Reduced Pace": "Verringerte Bewegungsweite",
  "Spirited": "Beherzt",
  "Tough": "Widerstandsfähig",
  "Vigorous": "Widerstandsfähig",
  "Ancestral Enemy": "Volksfeind",
  "Construct": "Konstrukt",
  "Frail": "Zerbrechlich",
  "Pace (Ancestry)": "Bewegungsweite (Abstammung)",
  "Size -1": "Größe -1",
  "Elemental": "Elementar",
  "Hardy": "Zäh",
  "Resilient": "Widerstandsfähig",
  "Very Resilient": "Sehr Widerstandsfähig",
  "Speed": "Schnell",
  "Swarm": "Schwarm",
  "Undead": "Untot",
  "Spear Parry +1 (if used 2 handed)": "Parade +1 (beidhändig)",
  "Armor (+2)": "Panzerung (+2)",
  "Toughness (+2)": "Robustheit (+2)",
  "Blind (-2)": "Geblendet (-2)",
  "Blind (-4)": "Geblendet (-4)",
  "Numb (1 point)": "Abschwächen (1 Punkt)",
  "Numb (2 points)": "Abschwächen (2 Punkte)",
  "Pace x 2": "Bewegungsweite x2",
  "Bleeding Out": "Verblutend",
  "Rending": "Zerfleischt",
};

// Längste zuerst, damit "Very Resilient" vor "Resilient" ersetzt wird.
const sortedEffectKeys = Object.keys(effectTranslations)
  .sort((a, b) => b.length - a.length);

// Im Fließtext nur an Wortgrenzen ersetzen, sonst wird "Tough" mitten in
// "Toughness" getroffen.
const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const effectNamePatterns = sortedEffectKeys.map((en) => ({
  de: effectTranslations[en],
  regex: new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(en)}(?![\\p{L}\\p{N}])`, 'gu'),
}));

// Standard: Ein Textknoten wird nur ersetzt, wenn sein Inhalt EXAKT ein
// Tabellenname ist – zusammengesetzte Namen fremder Module blieben sonst halb
// übersetzt. imFliesstext=true (Chat): Ersatz an Wortgrenzen mitten im Satz.
// Text in einem geöffneten Editor gehört dem Nutzer: Ein Ersatz dort würde
// beim Speichern übernommen.
function argaImEditor(node) {
  return !!node?.parentElement?.closest('[contenteditable="true"], .ProseMirror');
}

// ausser: CSS-Selektor für Bereiche, die unberührt bleiben.
function translateEffectNames(htmlEl, { imFliesstext = false, ausser = null } = {}) {
  if (!htmlEl) return;
  const walker = document.createTreeWalker(htmlEl, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (ausser && node.parentElement?.closest(ausser)) continue;
    if (argaImEditor(node)) continue;
    if (imFliesstext) {
      for (const p of effectNamePatterns) {
        const neu = node.textContent.replace(p.regex, p.de);
        if (neu !== node.textContent) node.textContent = neu;
      }
    } else {
      const roh = node.textContent;
      const kern = roh.trim();
      const de = kern ? effectTranslations[kern] : undefined;
      if (de) node.textContent = roh.replace(kern, de);
    }
  }
}

// @UUID-Links anreichern, sonst stehen sie als Rohtext da. TextEditor liegt seit
// v13 unter foundry.applications.ux.
function applyEffectDescription(descDiv, descHtml) {
  if (!descDiv || descDiv.dataset.translated) return;
  descDiv.dataset.translated = 'true';
  const TE = foundry?.applications?.ux?.TextEditor?.implementation
          ?? foundry?.applications?.ux?.TextEditor
          ?? globalThis.TextEditor;
  Promise.resolve(TE.enrichHTML(descHtml))
    .then((enriched) => { descDiv.innerHTML = enriched; })
    .catch((err) => {
      console.warn('argas-swade-translation-german: enrichHTML der Effekt-Beschreibung fehlgeschlagen', err);
      descDiv.innerHTML = descHtml;
    });
}

// Nur SWADE-eigene Inhalte anfassen, sonst würden Teiltreffer wie "Quick" auch
// in fremden Fenstern ersetzt. Body und html sind ausgenommen, weil der <body>
// in einer SWADE-Welt selbst die Klasse "system-swade" trägt – closest() würde
// sonst bei jedem Knoten dort anschlagen und der Schutz liefe ins Leere.
function applyEffectNamesScoped(root, optionen = {}) {
  if (!root) return;
  const swadeSel = '[class*="swade"]:not(body):not(html), [data-effect-id]';
  if (root.closest?.(swadeSel)) {
    translateEffectNames(root, optionen);
  } else {
    for (const sub of root.querySelectorAll?.(swadeSel) ?? []) {
      translateEffectNames(sub, optionen);
    }
  }
}

function translateEffectDescriptions(htmlEl) {
  if (!htmlEl) return;
  const detailsList = htmlEl.querySelectorAll?.('details[data-effect-id]') ?? [];
  for (const details of detailsList) {
    const descHtml = findEffectDescription(details);
    if (!descHtml) continue;
    const descDiv = details.querySelector('div.description');
    applyEffectDescription(descDiv, descHtml);
  }
}

// Der MutationObserver weiter unten startet erst bei 'ready', das Chat-Fenster
// entsteht aber davor – die beim Weltstart schon vorhandenen Nachrichten
// erreicht nur dieser Hook.
Hooks.on('renderChatMessageHTML', (message, html) => {
  if (!argaActive()) return;
  if (!sortedEffectKeys.length) return;
  // Die Beschreibung auf der Item-Karte ist fremder Fließtext; dort träfe der
  // Ersatz Alltagswörter wie "Small" oder "Speed".
  applyEffectNamesScoped(html, { imFliesstext: true, ausser: '.item-card .card-content' });
  translateEffectDescriptions(html);
});

// Die Kopfzeile eines Items setzt das System aus Einzelstücken zusammen:
// „Handicap ( Leicht/Schwer )". Ohne die Innenabstände bricht der Browser
// nicht mehr hinter der öffnenden Klammer um.
Hooks.on('renderDocumentSheetV2', (app, html) => {
  if (!argaActive()) return;
  const doc = app?.document ?? app?.object;
  if (doc?.documentName !== 'Item') return;
  const root = html instanceof HTMLElement ? html
             : html?.[0] instanceof HTMLElement ? html[0]
             : app?.element instanceof HTMLElement ? app.element
             : null;
  const typ = root?.querySelector('span.item-detail.type');
  if (!typ || typ.children.length) return;
  const alt = typ.textContent;
  const neu = alt.replace(/\s+/g, ' ').replace(/\(\s+/g, '(').replace(/\s+\)/g, ')').trim();
  if (neu !== alt) typ.textContent = neu;
});

Hooks.on('renderDocumentSheetV2', (app, html) => {
  if (!argaActive()) return;

  const actor = app?.document ?? app?.object;
  if (!actor || actor.type !== 'vehicle') return;

  const root = html instanceof HTMLElement ? html
             : html?.[0] instanceof HTMLElement ? html[0]
             : html?.element instanceof HTMLElement ? html.element
             : null;
  if (!root) return;

  // 1) Manöverfertigkeit: Select-Optionen übersetzen (value bleibt englisch für Foundry)
  const vehicleSkillMap = {
    'Driving':  'Fahren',
    'Boating':  'Seefahrt',
    'Piloting': 'Pilot',
    'Riding':   'Reiten'
  };

  const skillSelect = root.querySelector('select[name="system.driver.skill"]');
  if (skillSelect) {
    for (const option of skillSelect.options) {
      const translated = vehicleSkillMap[option.textContent.trim()];
      if (translated) {
        option.textContent = translated;
      }
    }
  }

  // 2) Label "Fertigkeitsname" → "Alternative Fertigkeit" (die de.json des
  //    SWADE-Systems übersetzt "Alternative Skill" falsch)
  const altInput = root.querySelector('input[name="system.driver.skillAlternative"]');
  if (altInput) {
    const label = altInput.closest('.form-group')?.querySelector('label');
    if (label && label.textContent.trim() === 'Fertigkeitsname') {
      label.textContent = 'Alternative Fertigkeit';
    }
  }
});

// Voraussetzungen setzt das System als Text zusammen und schreibt den Würfel
// fest als "d8+" ("Willenskraft d8+"); im Deutschen heißt er "W8+". Betrifft
// Chatkarte, Talentbogen und Inhaltsübersicht.
Hooks.once('setup', () => {
  if (!argaActive()) return;
  const proto = globalThis.swade?.data?.fields?.RequirementsField?.prototype;
  const original = proto?.toString;
  if (typeof original !== 'function') return;
  proto.toString = function (...args) {
    const text = original.apply(this, args);
    if (typeof text !== 'string' || !['attribute', 'skill'].includes(this.type)) return text;
    return text.replace(/ d(\d[^\s]*)\+$/, ' W$1+');
  };
});

// Fahrzeuge führen die Fahrfertigkeit unter dem englischen Namen ("Driving").
// Manöverprobe und Parade des Fahrzeugs suchen beim Fahrer eine Fertigkeit mit
// genau diesem Namen; "Fahren" bliebe unerkannt und es würde ungeübt
// gewürfelt. Gleiche Fertigkeiten tragen dieselbe swid ("driving"), darüber
// wird die Fertigkeit des Fahrers ersatzweise gefunden.
function argaFahrfertigkeit(actor, name) {
  if (typeof name !== 'string' || !name) return null;
  const skills = actor?.itemTypes?.skill ?? [];
  if (skills.some((s) => s.name === name)) return null;
  const swid = name.slugify({ strict: true });
  return skills.find((s) => s.system?.swid === swid) ?? null;
}

Hooks.once('setup', () => {
  if (!argaActive()) return;
  const proto = CONFIG.Actor.dataModels?.vehicle?.prototype;
  if (!proto) return;

  const manoever = proto.rollManeuverCheck;
  if (typeof manoever === 'function') {
    proto.rollManeuverCheck = function (actor = this.operator) {
      const driver = this.driver;
      const ersatz = argaFahrfertigkeit(actor, driver?.skill || driver?.skillAlternative);
      if (!ersatz) return manoever.call(this, actor);
      // Der Name wird nur bis zur Suche des Systems getauscht; sie läuft
      // synchron vor dem ersten await.
      const vorher = driver.skill;
      driver.skill = ersatz.name;
      try { return manoever.call(this, actor); } finally { driver.skill = vorher; }
    };
  }

  const parade = proto.getParryBaseSkill;
  if (typeof parade === 'function') {
    proto.getParryBaseSkill = function (...args) {
      const treffer = parade.apply(this, args);
      if (treffer) return treffer;
      const fahrer = this.operator;
      return argaFahrfertigkeit(fahrer, this.driver?.skill)
        ?? argaFahrfertigkeit(fahrer, this.driver?.skillAlternative)
        ?? undefined;
    };
  }
});

Hooks.on('renderActiveEffectConfig', (app, html) => {
  if (!argaActive()) return;
  const htmlEl = html instanceof jQuery ? html[0] : html;
  if (!htmlEl) return;

  const nameInput = htmlEl.querySelector('input[name="name"]');
  if (nameInput && effectTranslations[nameInput.value]) {
    nameInput.value = effectTranslations[nameInput.value];
  }

  // Den Fenstertitel ("Aktiver Effekt: <Name>") setzt Foundry aus dem
  // Dokumentnamen; er liegt außerhalb des Inhaltsbereichs.
  const titelEl = app.element?.querySelector?.('.window-header .window-title');
  const enName = app.document?.name;
  const deName = effectTranslations[enName];
  if (titelEl && deName && titelEl.textContent.includes(enName)) {
    titelEl.textContent = titelEl.textContent.replace(enName, deName);
  }

  const effectName = app.document?.name;
  const effectId = app.document?.id;
  const descHtml = resolveEffectDescription(effectId, effectName, app.document?.parent);
  setTimeout(() => {
    const pm = htmlEl.querySelector('.ProseMirror, .editor-content.ProseMirror, div[contenteditable="true"].ProseMirror');
    if (!pm || pm.dataset.translated) return;
    const source = descHtml ?? pm.innerHTML;
    if (!descHtml && !/@UUID\[|@Compendium\[/.test(source)) return;
    applyEffectDescription(pm, source);
  }, 100);

  translateEffectNames(htmlEl);
});

const effectDescriptionsByID = {
  "7MiYdn0XeVCiUFQu": "<p>Verringert den Abzug des Empfängers durch <em>Wunden</em> und <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03fatigue0000000]{Erschöpfung}</em> um eins, bei einer Steigerung um zwei. Ein <em>Entkräfteter</em> (-2) Held mit drei <em>Wunden</em> (-3) verringert beispielsweise seinen Gesamtnachteil von -5 bei einem Erfolg auf -4, bei einer Steigerung auf -3. Dieser Effekt hält eine Stunde lang an. Er entfernt nicht die <em>Wunden</em> oder die <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03fatigue0000000]{Erschöpfung}</em>, sondern erlaubt dem Empfänger lediglich, die Abzüge zu ignorieren. Wenn das Ziel durch <em>Wunden</em> oder <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03fatigue0000000]{Erschöpfung} Ausgeschaltet</em> wird, ist es trotzdem wie üblich <em>Ausgeschaltet</em>.</p>",
  "6Ix2kFqUUaf2mMVo": "<p>Verringert den Abzug des Empfängers durch <em>Wunden</em> und <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03fatigue0000000]{Erschöpfung}</em> um eins, bei einer Steigerung um zwei. Ein <em>Entkräfteter</em> (-2) Held mit drei <em>Wunden</em> (-3) verringert beispielsweise seinen Gesamtnachteil von -5 bei einem Erfolg auf -4, bei einer Steigerung auf -3. Dieser Effekt hält eine Stunde lang an. Er entfernt nicht die <em>Wunden</em> oder die <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03fatigue0000000]{Erschöpfung}</em>, sondern erlaubt dem Empfänger lediglich, die Abzüge zu ignorieren. Wenn das Ziel durch <em>Wunden</em> oder <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03fatigue0000000]{Erschöpfung} Ausgeschaltet</em> wird, ist es trotzdem wie üblich <em>Ausgeschaltet</em>.</p>",
  "GymyTzQpByx2blGD": "<div class=\"swade-core\">\n<p>Ein Erfolg bedeutet, dass das Opfer -2 auf alle @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03actions0000000]{Aktionen} erleidet, die Sicht erfordern, oder -4 bei einer @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03traitrolls0000#steigerungen]{Steigerung}.</p>\n<p>Das Opfer versucht den Effekt am Ende seiner folgenden Züge automatisch (als freie Aktion) mit einer Konstitutionsprobe abzuschütteln. Ein Erfolg hebt 2 Punkte Abzüge auf, eine Steigerung beendet den Effekt sofort.</p>\n</div>",
  "N3mKRqKW4Nl6VEb2": "<div class=\"swade-core\">\n<p>Ein Erfolg bedeutet, dass das Opfer -2 auf alle @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03actions0000000]{Aktionen} erleidet, die Sicht erfordern, oder -4 bei einer @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03traitrolls0000#steigerungen]{Steigerung}.</p>\n<p>Das Opfer versucht den Effekt am Ende seiner folgenden Züge automatisch (als freie Aktion) mit einer Konstitutionsprobe abzuschütteln. Ein Erfolg hebt 2 Punkte Abzüge auf, eine Steigerung beendet den Effekt sofort.</p>\n</div>",
  "Cozm4EhOsLHu81hH": "<p>Ein @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03traitrolls0000]{Erfolg} bei <em>Beschleunigen</em> verdoppelt die Entfernung, die sich das Ziel @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03movement000000]{bewegen} kann (Grundbewegungsweite und @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03movement000000]{Sprinten}). Bei einer @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03traitrolls0000#steigerungen]{Steigerung} ignoriert der Charakter außerdem den Abzug von -2 fürs Sprinten.</p>",
  "GMhfERXYVbrjQhhk": "<div class=\"swade-core\">\n<p>Der Charakter wurde privilegiert geboren oder stieg später im Leben im Stand auf. Er könnte Geld haben oder auch nicht (siehe die Talente <em>@UUID[Compendium.swade-core-rules.swade-edges.Item.vNDguZFqPlgMo5qx]{Reich}</em> und <em>@UUID[Compendium.swade-core-rules.swade-edges.Item.KIXfH0MyiHVIDHrq]{Stinkreich}</em>), aber auf jeden Fall bewegt er sich in der Elite der sozialen Kreise des Settings. Aristokraten addieren +2 auf <em>@UUID[Compendium.swade-core-rules.swade-skills.Item.k7fIVOghEx6y44xE]{Überreden}</em>, wenn sie @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor04theadv.JournalEntryPage.04networking0000]{Informationsbeschaffung} bei der örtlichen Elite, Industriellen, Adeligen oder anderen Aristokraten betreiben. Sie addieren außerdem +2 auf <em>@UUID[Compendium.swade-core-rules.swade-skills.Item.su7eyijoB0RFpRB1]{Allgemeinwissen}</em>, wenn es um die Etikette der Oberschicht, Stammbäume und Heraldik oder lokale Gerüchte über andere Vertreter ihres Standes geht.</p>\n</div>",
  "0OuAJRtfLz4tPcml": "<div class=\"swade-core\">\n<p>Es ist kein Geheimnis, dass Leute hilfsbereiter sind, wenn sie ihr Gegenüber körperlich anziehend finden. Dein Charakter addiert +1 auf Würfe mit <em>@UUID[Compendium.swade-core-rules.swade-skills.Item.UVdSzNvdAPmGk0iO]{Darbietung}</em> und <em>@UUID[Compendium.swade-core-rules.swade-skills.Item.k7fIVOghEx6y44xE]{Überreden}</em>, wenn das Ziel ihn generell anziehend findet (in Bezug auf Geschlecht, Spezies und so weiter).</p>\n</div>",
  "ABtO3YvOlRpVCogF": "<div class=\"swade-core\">\n<p>Dem Helden entgeht nicht viel. Er ist sehr aufmerksam und scharfsinnig und addiert +2 auf @UUID[Compendium.swade-core-rules.swade-skills.Item.Y0545TlaAqRRE2P0]{Wahrnehmungsproben}, wenn er die Welt, die ihn umgibt, hören, sehen oder anderweitig wahrnehmen möchte.</p>\n</div>",
  "UPNflRrXTEIheOjV": "<div class=\"swade-core\">\n<p>Auserwählte sind heilige (oder unheilige) Männer und Frauen, die auserkoren wurden, für eine Gottheit oder Religion zu kämpfen. Die meisten sind fromme Seelen und bereit, ihr Leben für eine größere Sache zu opfern, doch einige wurden vielleicht in die Rolle hineingeboren und folgen ihrem Pfad eher zögerlich.</p> <p>Auserwählte bekämpfen die Mächte der Dunkelheit (oder des Lichts). Sie addieren +2 @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03dealingdamag00]{Schaden}, wenn sie übernatürlich böse (oder gute, wenn sie böse sind) Kreaturen angreifen. Der Bonus gilt auf @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03areaeffectat00]{Flächenschaden}, @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03attacks0000000]{Fernkampfangriffe}, @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor05powers.JournalEntryPage.05powers00000000]{Mächte} etc.</p> <p>Die SL muss entscheiden, auf welche Feinde dieser Bonus gilt, doch grundsätzlich sind es alle bösen (oder guten!) Kreaturen, die aus Magie entstanden sind oder @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor06bestia.JournalEntryPage.06bestiary000000]{übernatürliche&nbsp;Fähigkeiten} haben.</p>\n</div>",
  "PXxjFEmzs6bD1Chi": "<div class=\"swade-core\">\n<p>Dein Krieger ist mit der linken Hand so geschickt wie mit der rechten. Er ignoriert den Abzug für @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03offhandattac00]{Angriffe mit der falschen Hand}. Wenn beidhändige Charaktere in jeder Hand eine Waffe halten, dürfen sie die @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01characters0000#abgeleitete-werte]{Parade}-Boni beider Waffen addieren (wenn beide einen haben).</p>\n</div>",
  "1UkpIwduU7EtkEGz": "<div class=\"swade-core\">\n<p>Berserker werden wild und fast unkontrollierbar, wenn der &bdquo;rote Zorn&ldquo; sie ergreift, doch ihr Zorn lässt sie auch zu tödlichen Mordmaschinen werden! Unmittelbar nachdem er eine <em>Wunde</em> erlitten hat oder <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03damageeffect00]{Angeschlagen}</em> ist (nur durch körperlichen Schaden), muss dein Held eine @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03traitrolls0000]{Verstandsprobe} würfeln, um nicht in den Berserkerrausch zu verfallen. Er <em>kann</em> sich entscheiden, die Probe freiwillig nicht zu schaffen, wenn er möchte.</p> <p>Der Berserkerrausch hat folgende Auswirkungen:</p> <ul> <li>WÜTEND: Der Stärkewert des Charakters steigt um einen Würfeltyp und alle Angriffe müssen als @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03wildattack0000]{Rücksichtslose Angriffe} ausgeführt werden. Er kann keine Fertigkeiten verwenden, die einen klaren Verstand oder Konzentration erfordern (Entscheidung der SL). Er könnte beispielsweise durchaus Drohungen brüllen und somit <em>@UUID[Compendium.swade-core-rules.swade-skills.Item.TlMOxNi4U4YOnHId]{Einschüchtern}</em> verwenden.</li> <li>ZORNIG: Adrenalin und Zorn treiben die Muskeln des Berserkers an, wodurch er +2 @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01characters0000#abgeleitete-werte]{Robustheit} erhält. Er ignoriert eine Stufe Wundabzüge (dies ist kumulativ mit anderen Fähigkeiten, die Wundabzüge verringern).</li> <li>UNGEZÜGELT: Immer wenn der Berserker einen <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03traitrolls0000#kritischer-fehlschlag]{Kritischen Fehlschlag}</em> bei einer @UUID[Compendium.swade-core-rules.swade-skills.Item.jixNprOk5ao0aDyI]{Kämpfenprobe} erzielt, trifft er ein zufälliges Ziel in @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor02gear00.JournalEntryPage.02reach000000000]{Reichweite} seines Angriffs (<em>nicht</em> das eigentliche Ziel), egal ob Freund oder Feind. Wenn es keine passenden Ziele gibt, geht der Schlag einfach ins Leere, zertrümmert Gegenstände in der Umgebung oder etwas in der Art.</li> </ul> <p><span class=\"fontstyle0\">Nach fünf durchgehenden Runden des Berserkerzorns erleidet der Held eine @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03fatigue0000000]{Erschöpfungsstufe}. Nach zehn Runden erleidet er eine weitere Stufe <em>Erschöpfung</em>, und der Zorn endet. Er kann seinen Zorn auch jederzeit <em>bewusst</em> abbrechen, indem er eine @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03traitrolls0000]{Verstandsprobe} mit -2 ablegt (dies ist eine freie Aktion, und ermöglicht es, die <em>Erschöpfung</em> zu umgehen, wenn es dem Charakter gelingt, den Zorn zu beenden, ehe sie verursacht wird!). Beginne neu damit, Runden zu zählen, wenn er wieder in Berserkerrausch verfällt, selbst wenn es im selben Kampf ist.</span></p>\n</div>",
  "lQ74CgjO4vUv7TQx": "<div class=\"swade-core\">\n<p>Dein Held hat auf die harte Tour gelernt, Nahkampfangriffe abzuwehren. Erhöhe seine @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01characters0000#abgeleitete-werte]{Parade} um 1, und der @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03gangingup00000]{Überzahlbonus} wird gegen ihn um -1 verringert.</p>\n</div>",
  "9NydTG76la7m1eTA": "<div class=\"swade-core\">\n<p>Die Kampfkunstausbildung deines Helden geht über die Norm hinaus und fällt in den Bereich des Mystischen. Zu Beginn einer jeden Kampfbegegnung erhält er einen Chi-Punkt, den er ausgeben kann, um eines der folgenden Dinge zu tun:</p> <ul> <li>Er kann einen misslungenen @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03attacks0000000]{Angriff} (sogar einen <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03traitrolls0000#kritischer-fehlschlag]{Kritischen Fehlschlag}</em>) neu würfeln.</li> <li>Er kann seinen Gegner einen Angriff gegen sich neu würfeln lassen.</li> <li>Er kann +W6 auf den Schaden eines erfolgreichen <em>@UUID[Compendium.swade-core-rules.swade-skills.Item.jixNprOk5ao0aDyI]{Kämpfen}</em>-Angriffs addieren, den er mit seinen Händen, Füßen, Klauen oder anderen @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03naturalweapo00]{natürlichen Waffen} ausgeführt hat.</li> </ul> <p>Nicht verbrauchtes Chi geht am Ende der Kampfbegegnung verloren.</p>\n</div>",
  "NSXoFUpev9UOXq5b": "<div class=\"swade-core\">\n<p>Diebe sind spezialisiert auf Täuschung, Verrat und Akrobatik. Sie sind unabdingbar, wenn es gilt Fallen zu entdecken, Wände zu erklimmen und Schlösser zu knacken.</p> <p>Diebe wissen, wie sie Vorsprünge an Wänden und Fenstersimsen verwenden können, um die höchsten Gebäude zu erklimmen und wie Katzen durch Straßen und Gassen zu huschen. Sie addieren +1 auf @UUID[Compendium.swade-core-rules.swade-skills.Item.qc2GOKFIXIJEpTw1]{Athletikproben}, um in urbanen Gebieten zu klettern.</p> <p>Diebe wissen auch, wie man sich in der Dunkelheit zwischen Straßenlaternen bewegt, und addieren +1 auf @UUID[Compendium.swade-core-rules.swade-skills.Item.bFaYnzftXwQ9p4Si]{Heimlichkeitsproben} in urbanen Umgebungen. Außerdem sind diese Schurken sehr geschickt in Sachen <em>@UUID[Compendium.swade-core-rules.swade-skills.Item.RiG6qQrQoXtw3tvF]{Diebeskunst}</em> und addieren immer +1 auf entsprechende Würfe.</p>\n</div>",
  "CJgSKeLop8G2Awfa": "<div class=\"swade-core\">\n<p>Wie <em>Rampensau</em>, aber der Held fügt jetzt einen dritten Fertigkeitswürfel zu seinem @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03support0000000]{Unterstützungswurf} in diesem Zug hinzu und unterstützt noch einen zusätzlichen Verbündeten.</p>\n</div>",
  "3ApraUkQKIqc2F4k": "<div class=\"swade-core\">\n<p>Der Held kann auch extreme Treffer abschütteln. Er addiert +2 auf <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03soakrolls00000]{Schaden wegstecken}</em> und @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03traitrolls0000]{Konstitutionsproben}, um @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03thedrop0000000]{K.O.-Schläge} zu vermeiden.</p>\n</div>",
  "u7paWxVTE24pTFzq": "<div class=\"swade-core\">\n<p>Der Held kann auch extreme Treffer abschütteln. Er addiert +2 auf <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03soakrolls00000]{Schaden wegstecken}</em> und @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03traitrolls0000]{Konstitutionsproben}, um @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03thedrop0000000]{K.O.-Schläge} zu vermeiden.</p>\n</div>",
  "9kFbhzHWhmnywHRy": "<div class=\"swade-core\">\n<p>Elan bedeutet Begeisterung oder Wille. Wer dieses Talent hat, läuft zur Höchstform auf, wenn es hart auf hart kommt. Wenn du einen @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03bennies0000000]{Benny} ausgibst, um eine Eigenschaftsprobe zu wiederholen, addiere +2 auf das Gesamtergebnis. Der Bonus gilt nur auf den wiederholten Wurf. Er gilt nicht für @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03dealingdamag00]{Schadenswürfe} (da sie keine Eigenschaftsproben sind), und auch nicht beim <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03soakrolls00000]{Schaden wegstecken}</em>, wenn du nicht noch einen Benny verwendest, um die Konstitutionsprobe zu wiederholen.</p>\n</div>",
  "CGGH14dBuyUTM43K": "<div class=\"swade-core\">\n<p>Der Charakter erhält 10 @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor05powers.JournalEntryPage.05arcanebackgr00]{Machtpunkte} zurück, wenn seine @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03actioncardsi00]{Aktionskarte} ein Joker ist. Dabei kann er sein Maximum nicht übersteigen.</p>\n</div>",
  "Ruqr6NxiggWbdyQq": "<div class=\"swade-core\">\n<p>Ermittler verbringen viel Zeit damit, über alte Legenden zu forschen, sich auf der Straße umzuhören oder teuflische Mysterien zu entschlüsseln. Einige dieser Helden sind tatsächlich Privatermittler, andere sind Magier-Detektive in Fantasywelten oder neugierige Collegeprofessoren, die auf Dinge stoßen, die die Menschheit niemals wissen sollte.</p> <p>Ermittler addieren +2 auf <em>@UUID[Compendium.swade-core-rules.swade-skills.Item.Y1HxgTeyvoqM3SGZ]{Recherche}</em> und auf <em>@UUID[Compendium.swade-core-rules.swade-skills.Item.Y0545TlaAqRRE2P0]{Wahrnehmung}</em>, sofern sie auf einem Schreibtisch nach bedeutsamen Papieren suchen, einen Stapel Werbepost nach etwas Wichtigem durchwühlen oder versteckte Gegenstände in einem Haufen Schrott oder Schutt entdecken wollen.</p>\n</div>",
  "DiO4M0we7bx3OJs6": "<div class=\"swade-core\">\n<p>Die @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01characters0000#abgeleitete-werte]{Bewegungsweite} des Helden steigt um +2, und sein Sprintwürfel wird um einen Typ verbessert (ein W6 wird beispielsweise ein W8).</p>\n</div>",
  "J587NczYXdA9tt1M": "<div class=\"swade-core\">\n<p>Charaktere, die dieses Talent besitzen, wissen, wie sie den örtlichen Schwarzmarkt finden, gestohlene Güter verhökern, den örtlichen Gesetzeshütern (oder den Verbrechern!) ausweichen können, sich bedeckt halten, wenn es brenzlig wird, illegale Waffen erwerben oder herausfinden können, welcher &bdquo;Boss&ldquo; Schläger anheuert und so weiter.</p> <p>Charaktere mit diesem Talent addieren +2 auf Proben mit <em>@UUID[Compendium.swade-core-rules.swade-skills.Item.TlMOxNi4U4YOnHId]{Einschüchtern}</em> oder <em>@UUID[Compendium.swade-core-rules.swade-skills.Item.k7fIVOghEx6y44xE]{Überreden}</em> zur @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor04theadv.JournalEntryPage.04networking0000]{Informationsbeschaffung}, sofern diese zwielichtige oder kriminelle Elemente involvieren. Sie addieren außerdem +2 auf @UUID[Compendium.swade-core-rules.swade-skills.Item.su7eyijoB0RFpRB1]{Allgemeinwissen}-Proben, die mit den oben aufgeführten kriminellen Aktivitäten zu tun haben.</p>\n</div>",
  "RHUEBuZR1iLofMhq": "<div class=\"swade-core\">\n<p>Der Abenteurer scheint vom Schicksal, Karma, den Göttern oder an welche äußeren Kräfte er auch immer glauben mag (oder welche an ihn glauben), gesegnet.</p> <p>Er zieht einen zusätzlichen @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03bennies0000000]{Benny} zu Beginn einer jeden Spielsitzung, sodass ihm wichtige Aufgaben leichter gelingen als den meisten, und er selbst extremste @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor04theadv.JournalEntryPage.04hazards0000000]{Gefahren} überstehen kann.</p>\n</div>",
  "6JymaOUPhhGgoEHK": "<div class=\"swade-core\">\n<p>Der Spieler zieht zu Beginn einer jeden Sitzung zwei zusätzliche @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03bennies0000000]{Bennys} statt einem.</p>\n</div>",
  "dHqIrpXx8rA1HUYG": "<div class=\"swade-core\">\n<p>Der @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01characters0000#abgeleitete-werte]{Parade}-Bonus des Helden beträgt jetzt +2, und der @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03gangingup00000]{Überzahlbonus} wird um -2 Punkte verringert.</p>\n</div>",
  "hWEu2pgoT4yCDxiO": "<div class=\"swade-core\">\n<p>Gläubige stellen sich im Namen ihrer göttlichen Schutzherren großen Gefahren. Um solche schwierigen Situationen zu überleben, gewähren die Mächte des Guten (oder Bösen) Wunder und die Fähigkeit, ihre Gunst in übernatürlichen Schutz zu verwandeln.</p> <p>Der Auserkorene darf für jeden ausgegebenen @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor05powers.JournalEntryPage.05arcanebackgr00]{Machtpunkt} +1 auf sein Ergebnis beim <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03soakrolls00000]{Schaden wegstecken}</em> addieren, bis zu einem Maximum von +4.</p>\n</div>",
  "tZfeHaS9PxaIn0mX": "<div class=\"swade-core\">\n<p>Helden müssen oft mit Ausrüstungsgegenständen oder sogar Möbeln kämpfen, auch wenn diese nicht für einen Kampf ausgelegt sind. Ein Kämpfer mit diesem Talent hat kein Problem mit @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03improvisedwe00]{improvisierten Waffen}. Er ignoriert den üblichen Abzug von -2, wenn er sie verwendet.</p>\n</div>",
  "0n4zlJ3cSXp8vNj0": "<div class=\"swade-core\">\n<p>Erhöhe den <em>@UUID[Compendium.swade-core-rules.swade-skills.Item.jixNprOk5ao0aDyI]{Kämpfen}</em>-Bonus des Kriegers auf +2, und seinen Schadenswürfel um einen weiteren Schritt.</p>\n</div>",
  "8GuAKkQxOUCIgz5k": "<div class=\"swade-core\">\n<p>Der Kämpfer hat die Grundlagen einer Kampfkunst erlernt. Seine Fäuste und Füße sind Waffen (siehe @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03naturalweapo00]{Natürliche Waffen}) und somit gilt er immer als @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03unarmeddefen00]{bewaffnet}. Er addiert +1 bei <em>@UUID[Compendium.swade-core-rules.swade-skills.Item.jixNprOk5ao0aDyI]{Kämpfen}</em>-Angriffen mit ihnen und verursacht <em>Stärke</em>+W4 Schaden. Wenn er bereits einen <em>Stärke</em>-Schadenswürfel durch die Abstammungseigenart @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor06bestia.JournalEntryPage.06specialabili04]{Klauen} oder das Talent <em>@UUID[Compendium.swade-core-rules.swade-edges.Item.4lf3EBFmxqPA6HTX]{Raufbold}</em> erhält, erhöhe den Schadenswürfel um einen Würfeltyp. Kampfkünstler addieren <em>keinen</em> Schaden auf andere <em>Natürliche Waffen</em> wie Fänge oder Hörner.</p>\n</div>",
  "Yo4QABeieRwTm0H7": "<div class=\"swade-core\">\n<p>Dein Krieger erholt sich schnell von Schock und Verletzungen. Er addiert +2 auf Erholungsproben gegen <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03damageeffect00]{Angeschlagen}</em> oder <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03stunned0000000]{Betäubt}</em>.</p>\n</div>",
  "elSPHAiFU2C34XoO": "<div class=\"swade-core\">\n<p>Dein Charakter ist sehr groß oder sehr fit. Seine <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor06bestia.JournalEntryPage.06sizetable00000]{Größe}</em> steigt um +1 (und somit auch seine @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01characters0000#abgeleitete-werte]{Robustheit}), und er behandelt seine <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01traits00000000]{Stärke}</em> als um einen Würfeltyp höher, wenn es um die Ermittlung von @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor02gear00.JournalEntryPage.02gearnotes00000]{Belastung} und @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor02gear00.JournalEntryPage.02minimumstren00]{Mindeststärke} geht, damit Rüstungen, Waffen und Ausrüstungsgegenstände ohne Abzug verwendet werden können.</p> <p><em>Kräftig</em> kann die <em>Größe</em> eines Charakters nicht über&nbsp;+3 anheben.</p>\n</div>",
  "Autx8trPTM7LfBwU": "<div class=\"swade-core\">\n<p>Charaktere, die ruhig bleiben, wenn alle anderen in @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03coverandobst00]{Deckung} springen, können tödliche Kämpfer sein. Ein Held mit diesem Talent zieht eine zusätzliche @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03actioncardsi00]{Aktionskarten} im Kampf und wählt aus, welche er verwenden möchte.</p>\n</div>",
  "1DeKo4LZY9MWC8qw": "<div class=\"swade-core\">\n<p>Erhöhe die @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01characters0000#abgeleitete-werte]{Parade} des Helden noch einmal um +1, und sein <em>@UUID[Compendium.swade-core-rules.swade-skills.Item.jixNprOk5ao0aDyI]{Kämpfen}</em>-Bonusschadenswürfel ist jetzt ein W10.</p>\n</div>",
  "fOCC3PU2YmRCtLXh": "<div class=\"swade-core\">\n<p>Ständiger Kontakt mit den Gedanken anderer gibt diesen psionischen Agenten einen Vorteil, wenn es darum geht, geistige Angriffe zu führen oder abzuwehren. Mentalisten addieren +2 auf @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03traitrolls0000]{vergleichende} @UUID[Compendium.swade-core-rules.swade-skills.Item.bkrB9AajSCSA6eIY]{Psionikproben}, egal ob sie ihre Mächte gegen einen Feind verwenden oder sich gegen einen Rivalen schützen.</p>\n</div>",
  "IZ2DQGALF6msWsTr": "<div class=\"swade-core\">\n<p>Dieser gesellige Charakter verarbeitet Alkohol ganz anders als die meisten. In der ersten Runde, nachdem er sich einen hinter die Binde gekippt hat (ungefähr 200 ml starker Schnaps oder etwas Entsprechendes) steigt seine <em>Konstitution</em> um einen Würfeltyp (was auch seine <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01characters0000#abgeleitete-werte]{Robustheit}</em> erhöht). Der Trinker kann außerdem eine Stufe Wundabzüge ignorieren (was mit anderen Fähigkeiten, die diesen Effekt haben, kumulativ ist).</p> <p><em>Verstand</em>, <em>Geschicklichkeit</em> und alle verknüpften Fertigkeiten erleiden aber für die Wirkungsdauer einen Abzug von&nbsp;-1.</p> <p>Der Effekt hält eine Stunde lang an, dann erleidet der Trinker für die nächsten vier Stunden eine Stufe <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03fatigue0000000]{Erschöpfung}</em>.</p>\n</div>",
  "V1WW7gVzZ4ttLOBh": "<div class=\"swade-core\">\n<p>Charaktere mit diesem Talent haben gelernt, ihre Furcht zu meistern, oder sie haben so viele grauenvolle Dinge gesehen, dass sie abgestumpft sind. Diese tapferen Entdecker addieren +2 auf @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor04theadv.JournalEntryPage.04fear0000000000]{Furchtproben} und ziehen -2 von Ergebnissen auf der Furchttabelle ab.</p>\n</div>",
  "0GFf6otn7L5IcEnG": "<div class=\"swade-core\">\n<p><em>Naturburschen</em> sind Waldläufer, Kundschafter und Jäger, die sich in der Wildnis wohler fühlen als in städtischen Gebieten. Sie sind geschickte Fährtenleser und Kundschafter und wissen, wie man monatelang in der Natur überleben kann.</p> <p><em>Naturburschen</em> addieren +2 auf @UUID[Compendium.swade-core-rules.swade-skills.Item.zf0tDkEA1afk1rcs]{Überlebensproben} und @UUID[Compendium.swade-core-rules.swade-skills.Item.bFaYnzftXwQ9p4Si]{Heimlichkeitsproben} in der Wildnis (nicht in Städten, Ruinen oder unter der Erde).</p>\n</div>",
  "PXxjFEmzs6bD1Tai": "<div class=\"swade-core\">\n<p>Seine Fäuste schlagen ein wie Hämmer, seine Klauen schneiden wie eine Sense. Sein Körper fühlt sich an, als würde er aus Stein bestehen. Raufbolde erhöhen ihre @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01characters0000#abgeleitete-werte]{Robustheit} um 1 und verursachen <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01traits00000000]{Stärke}</em>+W4 Schaden, wenn sie mit ihren Fäusten oder Füßen angreifen (oder @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor06bestia.JournalEntryPage.06specialabili04]{Klauen}, wenn sie welche haben). Wenn sie bereits Schaden durch Klauen verursachen, das Talent <em>@UUID[Compendium.swade-core-rules.swade-edges.Item.YVUeqfQ2v6hwnfrO]{Kampfkünstler}</em> besitzen, etc., erhöhe den Schadenswürfel um einen Schritt.</p> <p>Das Talent <em>Raufbold</em> lässt die Fäuste des Charakters nicht zu @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03naturalweapo00]{Natürlichen Waffen} werden.</p>\n</div>",
  "ABtO3YvOlRpVCogG": "<div class=\"swade-core\">\n<p>Der Mechaniker addiert +2 auf @UUID[Compendium.swade-core-rules.swade-skills.Item.lTxygYQbGn9OoxFz]{Reparierenproben}. Mit einer Steigerung halbiert er die Zeit, die normalerweise nötig ist, um etwas zu reparieren. Wenn bei einer bestimmten Reparatur angegeben ist, dass sie bei einer Steigerung in der Hälfte der Zeit gelingt, braucht ein Reparaturgenie dafür also nur ein Viertel der Zeit, wenn er eine Steigerung erzielt.</p>\n</div>",
  "9NtKFiDH3miX0WZw": "<div class=\"swade-core\">\n<p>Der Kämpfer erhöht seine @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01characters0000#abgeleitete-werte]{Robustheit} noch einmal um +1, und der Schaden mit seinen Fäusten oder Klauen steigt um einen weiteren Würfeltyp.</p>\n</div>",
  "AJjIBqfSGR2q4zPe": "<div class=\"swade-core\">\n<p>Dein Held hat gelernt, trotz extremer Schmerzen weiterzukämpfen. Er kann 1 Punkt @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03damageeffect00]{Wundabzüge} ignorieren.</p>\n</div>",
  "w9LmDZVB1VeibUQX": "<div class=\"swade-core\">\n<p><em>Schnelle</em> Charaktere haben blitzschnelle Reflexe und die Ruhe weg. Wenn du eine @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03actioncardsi00]{Aktionskarte} von 5 oder weniger ausgeteilt bekommst, kannst du sie abwerfen und neu ziehen, bis du eine Karte erhältst, die höher als 5 ist.</p> <p>Charaktere mit <em>@UUID[Compendium.swade-core-rules.swade-edges.Item.zRpf7fTG1tykwKAs]{Kühler Kopf}</em> und <em>Schnell</em> ziehen zuerst ihre zusätzliche Karte und entscheiden dann, welche sie nehmen. Wenn diese Karte eine 5 oder darunter ist, können sie dann das Talent <em>Schnell</em> verwenden, um eine Ersatzkarte zu ziehen, bis sie auf 6 oder höherkommen.</p>\n</div>",
  "jOTKhkcUVQCnkagM": "<div class=\"swade-core\">\n<p>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor05powers.JournalEntryPage.05arcanebackgr00]{Machtpunkte} frischen sich normalerweise mit einer Geschwindigkeit von 5 Punkten pro Stunde Ruhe wieder auf (siehe @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor05powers.JournalEntryPage.05activation0000]{Aufladen}). Dieses Talent erhöht dies auf 10 Punkte pro Stunde.</p>\n</div>",
  "6NHmKBHPjz7nRVa8": "<div class=\"swade-core\">\n<p>Der Held addiert +2, wenn er @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03areaeffectat00]{Flächeneffekten} ausweichen will. Siehe @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03evasion0000000]{Wegspringen}.</p>\n</div>",
  "TPwbpi6elzEJpXaR": "<div class=\"swade-core\">\n<p>Dieser Abenteurer hat mehr Leben als eine Herde Katzen. Er kann seine @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03damageeffect00]{Wundabzüge} ignorieren, wenn er Konstitutionsproben macht, um nicht zu @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03damageeffect00]{Verbluten}.</p>\n</div>",
  "7e49iewdr0t67N0R": "<div class=\"swade-core\">\n<p>Dein Held ist atemberaubend. Er erhöht den Bonus auf <em>@UUID[Compendium.swade-core-rules.swade-skills.Item.UVdSzNvdAPmGk0iO]{Darbietung}</em> und <em>@UUID[Compendium.swade-core-rules.swade-skills.Item.k7fIVOghEx6y44xE]{Überreden}</em> auf +2.</p>\n</div>",
  "WkCdtT1UZ7kXYIuk": "<div class=\"swade-core\">\n<p>Charaktere, die ruhig bleiben, wenn alle anderen in @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03coverandobst00]{Deckung} springen, können tödliche Kämpfer sein. Ein Held mit diesem Talent zieht zwei zusätzliche @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03actioncardsi00]{Aktionskarten} im Kampf und wählt aus, welche er verwenden möchte.</p>\n</div>",
  "ioAMYg89nbX4dAnv": "<div class=\"swade-core\">\n<p>Professionelle Soldaten sind daran gewöhnt, schwere Lasten zu tragen und raue Bedingungen zu ertragen. Nach einigen Tagen, um sich an ihre Ausrüstung zu gewöhnen (Entscheidung der SL), behandeln sie ihre <em>Stärke</em> als um einen Würfeltyp höher, wenn es um die Berechnung von @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor02gear00.JournalEntryPage.02gearnotes00000]{Belastung} und @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor02gear00.JournalEntryPage.02minimumstren00]{Mindeststärke} für Rüstung, Waffen und Ausrüstung geht. (Dies ist kumulativ zum Talent <em>@UUID[Compendium.swade-core-rules.swade-edges.Item.wKCK3CuIuwEMzRKz]{Kräftig}</em>).</p> <p>Sie erhalten auch eine freie Wiederholung für Konstitutionsproben, um @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor04theadv.JournalEntryPage.04hazards0000000]{Umweltgefahren} zu überstehen.</p>\n</div>",
  "WYxDKHdh40NGDHFd": "<div class=\"swade-core\">\n<p>Selbstvertrauen ist eine starke Rüstung gegen jene, die diese Person kleinreden wollen. Sie addiert +2 auf ihr Gesamtergebnis, wenn sie <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03test0000000000]{Herausfordern}</em> mit <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01traits00000000]{Verstand}</em> oder <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01traits00000000]{Willenskraft}</em> widersteht.</p>\n</div>",
  "PwhgMDi6QZBKrNiC": "<div class=\"swade-core\">\n<p>Dieser Held ignoriert 2 Punkte @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03damageeffect00]{Wundabzüge}.</p>\n</div>",
  "lceYdwypZjwSSuOU": "<div class=\"swade-core\">\n<p>Erfahrene Schützen lernen, den @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03recoil00000000]{Rückstoß} einer vollautomatischen Waffe zu kompensieren. Wenn ein Charakter mit diesem Talent sich in seinem Zug nicht bewegt, ignoriert er den Rückstoß-Malus, wenn er mit einer @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor02gear00.JournalEntryPage.02rateoffire0000]{Feuerrate} von 2 oder höher schießt.</p>\n</div>",
  "RUVuIEg91MNMB53C": "<div class=\"swade-core\">\n<p>Der Krieger erhöht seine @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01characters0000#abgeleitete-werte]{Parade} um +1, und der Bonusschadenswürfel bei <em>@UUID[Compendium.swade-core-rules.swade-skills.Item.jixNprOk5ao0aDyI]{Kämpfen}</em>-Proben ist ein W8 anstelle eines W6 (siehe @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03dealingdamag00#bonusschaden]{Bonusschaden}). Er muss bewaffnet sein, um diesen Vorteil zu erhalten, doch umfasst dies das Talent <em>@UUID[Compendium.swade-core-rules.swade-edges.Item.YVUeqfQ2v6hwnfrO]{Kampfkünstler}</em>, @UUID[Compendium.swade-core-rules.swade-rules.swadecor06bestia.JournalEntryPage.06specialabili04]{Klauen} oder andere Fähigkeiten, die als Waffen zählen.</p>\n</div>",
  "7HPzoPNm1q5xjqep": "<div class=\"swade-core\">\n<p>Dein Charakter macht weiter, wenn andere fallen. Er kann vier <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03damageeffect00]{Wunden}</em> einstecken, ehe er <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03damageeffect00#ausgeschaltet]{Ausgeschaltet}</em> ist (sein maximaler Wundabzug bleibt weiterhin -3).</p>\n</div>",
  "a52TIiBjb8VeKDv5": "<div class=\"swade-core\">\n<p>Dein Charakter macht weiter, wenn andere fallen. Er kann bis zu fünf <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03damageeffect00]{Wunden}</em> einstecken, ehe er <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03damageeffect00#ausgeschaltet]{Ausgeschaltet}</em> ist (sein maximaler Wundabzug bleibt weiterhin -3).</p>\n</div>",
  "zTYSjPjn5O1WpFLL": "<div class=\"swade-core\">\n<p>Dein Abenteurer hat schon einige Jahre auf dem Buckel, ist aber auch noch nicht reif fürs Altersheim. Seine @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01characters0000#abgeleitete-werte]{Bewegungsweite} sinkt um -1, und er verringert das Ergebnis seines @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03movement000000]{Sprintwürfels} um -1 (Minimum 1). Er erleidet außerdem einen Abzug von -1 auf Proben mit <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01traits00000000]{Geschicklichkeit}</em>, <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01traits00000000]{Konstitution}</em> und <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01traits00000000]{Stärke}</em>, aber nicht bei verknüpften @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01traits00000000#fertigkeiten]{Fertigkeiten}. Auf der positiven Seite erhält der Charakter durch die Weisheit des Alters 5 zusätzliche @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01characters0000]{Fertigkeitspunkte}, die er für alle @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01traits00000000#fertigkeiten]{Fertigkeiten} verwenden kann, die mit <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01traits00000000]{Verstand}</em> verknüpft sind.</p>\n</div>",
  "n4MZb733hAoLQdWg": "<div class=\"swade-core\">\n<p>(Leicht oder Schwer)</p>\n<p>In einer Gesellschaft, in der bestimmte Gruppen vorherrschen, gehört dein Held nicht dazu. Ein amerikanischer Ureinwohner in einer Westernstadt, ein Alien in einem Sci-Fi-Spiel voller menschlicher Marines oder ein Halbork in einer Gruppe von Elfen, Zwergen und Menschen sind mögliche Beispiele. Die Einheimischen werden vermutlich höhere Preise verlangen, Bitten um Hilfe ignorieren und den Charakter als Bürger zweiter Klasse behandeln.</p>\n<p>Außenseiter ziehen -2 von @UUID[Compendium.swade-core-rules.swade-skills.Item.k7fIVOghEx6y44xE]{Überredenproben} ab, mit denen sie Personen beeinflussen wollen, die nicht zu ihrer Art gehören. Die @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01characters0000#handicaps]{schwere} Version bedeutet zusätzlich, dass der Charakter wenige oder keine Rechte in dem Gebiet hat, in dem die Kampagne stattfindet. Er könnte unter Xenophoben einer anderen Spezies angehören, die Zivilisation könnte Fremden gegenüber grausam und intolerant handeln, oder er ist vielleicht sogar eine künstliche Intelligenz, deren Bewusstsein vom Gesetz nicht anerkannt wird.</p>\n</div>",
  "t6gh72alaLJLQ7a4": "<div class=\"swade-core\">\n<p>(Leicht oder Schwer)</p>\n<p>Persönliche Angriffe gehen dem Charakter wirklich unter die Haut. Bei einem leichten Handicap erleidet er einen Abzug von -2, wenn er <em>@UUID[Compendium.swade-core-rules.swade-skills.Item.yFPvkPIm0IR6eqch]{Provozieren}</em>-Angriffen widerstehen will. Bei einem schweren Handicap beträgt der Abzug -4.</p>\n</div>",
  "e3mu9DzoGHM6DOCf": "<div class=\"swade-core\">\n<p>(Leicht oder Schwer)</p>\n<p>Persönliche Angriffe gehen dem Charakter wirklich unter die Haut. Bei einem leichten Handicap erleidet er einen Abzug von -2, wenn er <em>@UUID[Compendium.swade-core-rules.swade-skills.Item.yFPvkPIm0IR6eqch]{Provozieren}</em>-Angriffen widerstehen will. Bei einem schweren Handicap beträgt der Abzug -4.</p>\n</div>",
  "onZ4pMyX9AY5lCSK": "<div class=\"swade-core\">\n<p>Nicht jeder hat Eiswasser in den Adern. Dein Held kann kein Blut sehen und hat große Angst davor, verletzt zu werden. Er erleidet einen Abzug von -2 auf @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor04theadv.JournalEntryPage.04fear0000000000#furchtproben]{Furchtproben} und wenn er @UUID[Compendium.swade-core-rules.swade-skills.Item.TlMOxNi4U4YOnHId]{Einschüchtern} widersteht.</p>\n</div>",
  "zpvG6oYNcgpaM4my": "<div class=\"swade-core\">\n<p>Charaktere, die gut mit ihrem Gewicht zurechtkommen, wählen das Talent <em>@UUID[Compendium.swade-core-rules.swade-edges.Item.wKCK3CuIuwEMzRKz]{Kräftig}</em>. Andere sind fettleibig. Ein Charakter kann nicht gleichzeitig <em>@UUID[Compendium.swade-core-rules.swade-edges.Item.wKCK3CuIuwEMzRKz]{Kräftig}</em> und <em>Fettleibig</em> sein, und dieses @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01hindrances0000]{Handicap} kann deine @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03sizeandscale00]{Größe} nicht über +3 anheben.</p>\n<p>Die <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03sizeandscale00]{Größe}</em> (und somit @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01characters0000#abgeleitete-werte]{Robustheit}) eines fettleibigen Helden steigt um +1. Seine @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01characters0000#abgeleitete-werte]{Bewegungsweite} sinkt um -1, und sein @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03movement000000]{Sprintwürfel} wird um einen Typ verringert (Minimum W4). Wenn es um getragene Rüstung und Ausrüstung (nicht Waffen) geht, wird seine @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01traits00000000]{Stärke} als um einen Würfeltyp niedriger behandelt. Er hat auch unter Umständen Schwierigkeiten, Rüstung und @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor02gear00.JournalEntryPage.02commongearta00]{Kleidung} zu finden, die passt, oder sich an enge Orte zu begeben.</p>\n</div>",
  "0UALfHf6bjfMUezZ": "<div class=\"swade-core\">\n<p>Dieser Griesgram ist übellaunig und streitlustig. Es fällt ihm schwer, etwas Nettes für andere zu tun, er lässt sich für seine Mühen bezahlen, benimmt sich daneben, selbst wenn man ihn belohnt oder ihm einen Gefallen tut. Neben den zu erwartenden rollenspielerischen Problemen ziehen fiese Charaktere -1 von @UUID[Compendium.swade-core-rules.swade-skills.Item.k7fIVOghEx6y44xE]{Überredenproben} ab.</p>\n</div>",
  "6xJV6hjIg6fFuoyS": "<div class=\"swade-core\">\n<p>(Leicht oder Schwer)</p>\n<p>Viele schließen vom Äußeren aufs Innere. Allerdings ist das für diese unglückselige Person nicht von Vorteil. Sie erleidet einen Abzug von -1 auf @UUID[Compendium.swade-core-rules.swade-skills.Item.k7fIVOghEx6y44xE]{Überredenproben}, oder -2, wenn sie ein @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01characters0000#handicaps]{schweres} @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01hindrances0000]{Handicap} ausgewählt hat.</p>\n</div>",
  "ZF4c6b8VNGtvCtCp": "<div class=\"swade-core\">\n<p>(Leicht oder Schwer)</p>\n<p>Der Held ist 12&nbsp;bis 15 Jahre alt (in menschlichen Jahren &ndash; passe dies für andere Abstammungen an). Er hat nur 4&nbsp;Punkte für seine @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01traits00000000]{Attribute} anstelle der üblichen&nbsp;5, und 10 Fertigkeitspunkte anstelle von 12. Er könnte auch unter rechtlichen Einschränkungen leiden, die vom Setting abhängen (er darf nicht Auto fahren, keine Waffe besitzen oder Ähnliches).</p>\n<p>Andererseits haben junge Leute oft ziemlich viel Glück. Sie erhalten zu Beginn einer jeden Spielsitzung einen zusätzlichen @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03bennies0000000]{Benny} (dies ist kumulativ zu anderen @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01edges000000000]{Talenten} wie <em>@UUID[Compendium.swade-core-rules.swade-edges.Item.7huwXlataZ2OaQXL]{Glück}</em> oder <em>@UUID[Compendium.swade-core-rules.swade-edges.Item.2mbFmjLj5liENPVl]{Großes Glück}</em>). Die meisten jungen Charaktere sollten auch das @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01hindrances0000]{Handicap} <em>@UUID[Compendium.swade-core-rules.swade-hindrances.Item.1NFYIxXLjVyPUUxJ]{Klein}</em> wählen, doch dies ist nicht verpflichtend.</p>\n<p>Bei einem @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01characters0000#handicaps]{schweren} @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01hindrances0000]{Handicap} ist der Charakter sehr jung (8 bis 11 Jahre alt). Er hat nur 3 Punkte für seine @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01traits00000000]{Attribute} und 10 für Fertigkeiten, sowie das Handicap <em>@UUID[Compendium.swade-core-rules.swade-hindrances.Item.1NFYIxXLjVyPUUxJ]{Klein}</em>. Sehr junge Helden ziehen zu Beginn einer jeden Spielsitzung zwei zusätzliche @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03bennies0000000]{Bennys}.</p>\n</div>",
  "H0BtmXBb2bNNa6Rf": "<div class=\"swade-core\">\n<p>(Leicht oder Schwer)</p>\n<p>Der Held ist 12&nbsp;bis 15 Jahre alt (in menschlichen Jahren &ndash; passe dies für andere Abstammungen an). Er hat nur 4&nbsp;Punkte für seine @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01traits00000000]{Attribute} anstelle der üblichen&nbsp;5, und 10 Fertigkeitspunkte anstelle von 12. Er könnte auch unter rechtlichen Einschränkungen leiden, die vom Setting abhängen (er darf nicht Auto fahren, keine Waffe besitzen oder Ähnliches).</p>\n<p>Andererseits haben junge Leute oft ziemlich viel Glück. Sie erhalten zu Beginn einer jeden Spielsitzung einen zusätzlichen @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03bennies0000000]{Benny} (dies ist kumulativ zu anderen @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01edges000000000]{Talenten} wie <em>@UUID[Compendium.swade-core-rules.swade-edges.Item.7huwXlataZ2OaQXL]{Glück}</em> oder <em>@UUID[Compendium.swade-core-rules.swade-edges.Item.2mbFmjLj5liENPVl]{Großes Glück}</em>). Die meisten jungen Charaktere sollten auch das @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01hindrances0000]{Handicap} <em>@UUID[Compendium.swade-core-rules.swade-hindrances.Item.1NFYIxXLjVyPUUxJ]{Klein}</em> wählen, doch dies ist nicht verpflichtend.</p>\n<p>Bei einem @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01characters0000#handicaps]{schweren} @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01hindrances0000]{Handicap} ist der Charakter sehr jung (8 bis 11 Jahre alt). Er hat nur 3 Punkte für seine @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01traits00000000]{Attribute} und 10 für Fertigkeiten, sowie das Handicap <em>@UUID[Compendium.swade-core-rules.swade-hindrances.Item.1NFYIxXLjVyPUUxJ]{Klein}</em>. Sehr junge Helden ziehen zu Beginn einer jeden Spielsitzung zwei zusätzliche @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03bennies0000000]{Bennys}.</p>\n</div>",
  "jqsyDcDjcUIunbLP": "<div class=\"swade-core\">\n<p>Dieser Abenteurer ist ziemlich dürr, klein oder beides. Seine @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03sizeandscale00]{Größe} wird um -1 verringert, wodurch auch seine @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01characters0000#abgeleitete-werte]{Robustheit} sinkt. Die <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03sizeandscale00]{Größe}</em> kann nicht unter -1 sinken, doch der Abzug auf @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01characters0000#abgeleitete-werte]{Robustheit} ist kumulativ. Ein kleiner Halbling hat beispielsweise <em>Größe</em> -1, verliert aber einen zusätzlichen Punkt Robustheit.</p>\n</div>",
  "koJmsYJdoxQ0F82G": "<div class=\"swade-core\">\n<p>(Leicht oder Schwer)</p>\n<p>Eine Behinderung oder eine alte Verletzung schränken die Bewegungsfähigkeit des Helden ein. Bei einem @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01characters0000#handicaps]{leichten} @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01hindrances0000]{Handicap} sinkt seine @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01characters0000#abgeleitete-werte]{Bewegungsweite} um -1 und sein @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03movement000000]{Sprintwürfel} verringert sich um einen Würfeltyp (wenn er einen W4 hat, verringere ihn auf W4-1). Bei einem @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01characters0000#handicaps]{schweren} Handicap sinkt die @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01characters0000#abgeleitete-werte]{Bewegungsweite} um -2, der Sprintwürfel verringert sich um einen Würfeltyp und er zieht -2 von @UUID[Compendium.swade-core-rules.swade-skills.Item.qc2GOKFIXIJEpTw1]{Athletikproben} und Proben ab, um <em>@UUID[Compendium.swade-core-rules.swade-skills.Item.qc2GOKFIXIJEpTw1]{Athletik}</em> zu widerstehen (wie zum Beispiel bei <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03test0000000000]{Herausfordern}</em> oder @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03grappling00000]{Ringen}).</p>\n<p>Langsame Charaktere dürfen nicht gleichzeitig <em>@UUID[Compendium.swade-core-rules.swade-edges.Item.WUNQjbr2nbUlvnR9]{Flink}</em> sein.</p>\n<p><strong>Prothesen:</strong> Ein Charakter mit der @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01characters0000#handicaps]{leichten} Version dieses @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01hindrances0000]{Handicaps} könnte eine Prothese haben. Wenn die Prothese verloren geht, erleidet er die Auswirkungen der @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01characters0000#handicaps]{schweren} Version von <em>Langsam</em>.</p>\n<p><strong>Rollstuhl:</strong> Ab dem viktorianischen Zeitalter können langsame Helden ohne Kosten das Spiel mit einem manuellen Rollstuhl beginnen. In der Moderne (1980 und später) kann der Charakter auch einen ultraleichten oder energiebetriebenen Rollstuhl verwenden.</p>\n<p>Alle Rollstühle erfordern relativ glatten Boden, um sie zu verwenden (Entscheidung der SL).</p>\n<ul>\n<li>MANUELL: Die @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01characters0000#abgeleitete-werte]{Bewegungsweite} entspricht dem halben @UUID[Compendium.swade-core-rules.swade-skills.Item.qc2GOKFIXIJEpTw1]{Athletikwert} (Maximum 3), und du kannst nicht sprinten.</li>\n<li>ULTRALEICHT: Die @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01characters0000#abgeleitete-werte]{Bewegungsweite} entspricht dem @UUID[Compendium.swade-core-rules.swade-skills.Item.qc2GOKFIXIJEpTw1]{Athletikwürfel}, und du kannst mit einem W4 (leicht) oder einem W4-1 (schwer) sprinten.</li>\n<li>ENERGIEBETRIEBEN: @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01characters0000#abgeleitete-werte]{Bewegungsweite} 6 auf flachem Boden, Bewegungsweite 3 auf unebenem Boden, Sprinten ist nicht möglich. Die meisten energiebetriebenen Rollstühle können ungefähr 15 km weit fahren, ehe sie wieder aufgeladen werden müssen.</li>\n</ul>\n</div>",
  "sx7Da1rKR9pUAfZG": "<div class=\"swade-core\">\n<p>(Leicht oder Schwer)</p>\n<p>Eine Behinderung oder eine alte Verletzung schränken die Bewegungsfähigkeit des Helden ein. Bei einem @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01characters0000#handicaps]{leichten} @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01hindrances0000]{Handicap} sinkt seine @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01characters0000#abgeleitete-werte]{Bewegungsweite} um -1 und sein @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03movement000000]{Sprintwürfel} verringert sich um einen Würfeltyp (wenn er einen W4 hat, verringere ihn auf W4-1). Bei einem @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01characters0000#handicaps]{schweren} Handicap sinkt die @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01characters0000#abgeleitete-werte]{Bewegungsweite} um -2, der Sprintwürfel verringert sich um einen Würfeltyp und er zieht -2 von @UUID[Compendium.swade-core-rules.swade-skills.Item.qc2GOKFIXIJEpTw1]{Athletikproben} und Proben ab, um <em>@UUID[Compendium.swade-core-rules.swade-skills.Item.qc2GOKFIXIJEpTw1]{Athletik}</em> zu widerstehen (wie zum Beispiel bei <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03test0000000000]{Herausfordern}</em> oder @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03grappling00000]{Ringen}).</p>\n<p>Langsame Charaktere dürfen nicht gleichzeitig <em>@UUID[Compendium.swade-core-rules.swade-edges.Item.WUNQjbr2nbUlvnR9]{Flink}</em> sein.</p>\n<p><strong>Prothesen:</strong> Ein Charakter mit der @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01characters0000#handicaps]{leichten} Version dieses @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01hindrances0000]{Handicaps} könnte eine Prothese haben. Wenn die Prothese verloren geht, erleidet er die Auswirkungen der @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01characters0000#handicaps]{schweren} Version von <em>Langsam</em>.</p>\n<p><strong>Rollstuhl:</strong> Ab dem viktorianischen Zeitalter können langsame Helden ohne Kosten das Spiel mit einem manuellen Rollstuhl beginnen. In der Moderne (1980 und später) kann der Charakter auch einen ultraleichten oder energiebetriebenen Rollstuhl verwenden.</p>\n<p>Alle Rollstühle erfordern relativ glatten Boden, um sie zu verwenden (Entscheidung der SL).</p>\n<ul>\n<li>MANUELL: Die @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01characters0000#abgeleitete-werte]{Bewegungsweite} entspricht dem halben @UUID[Compendium.swade-core-rules.swade-skills.Item.qc2GOKFIXIJEpTw1]{Athletikwert} (Maximum 3), und du kannst nicht sprinten.</li>\n<li>ULTRALEICHT: Die @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01characters0000#abgeleitete-werte]{Bewegungsweite} entspricht dem @UUID[Compendium.swade-core-rules.swade-skills.Item.qc2GOKFIXIJEpTw1]{Athletikwürfel}, und du kannst mit einem W4 (leicht) oder einem W4-1 (schwer) sprinten.</li>\n<li>ENERGIEBETRIEBEN: @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01characters0000#abgeleitete-werte]{Bewegungsweite} 6 auf flachem Boden, Bewegungsweite 3 auf unebenem Boden, Sprinten ist nicht möglich. Die meisten energiebetriebenen Rollstühle können ungefähr 15 km weit fahren, ehe sie wieder aufgeladen werden müssen.</li>\n</ul>\n</div>",
  "qco7WaIGiyhFSZlM": "<div class=\"swade-core\">\n<p>Dank Schwimmbädern, mühelosen Reisen zu Seen und Stränden oder bewusster Erziehung können die meisten Leute im 21. Jahrhundert schwimmen. Historisch gesehen allerdings konnten Leute, die nicht an einem gemäßigten Gewässer aufgewachsen sind, das nicht.</p>\n<p>Charaktere mit diesem Handicap erleiden einen Abzug von -2 auf @UUID[Compendium.swade-core-rules.swade-skills.Item.qc2GOKFIXIJEpTw1]{Athletikproben}, wenn sie schwimmen, und jeder Zoll, den sie sich im Wasser bewegen, kostet sie 3&ldquo; @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03movement000000]{Bewegungsweite}. Siehe auch @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor04theadv.JournalEntryPage.04drowning000000]{Ertrinken}.</p>\n</div>",
  "Ty8J9BtdGdP6IOKW": "<div class=\"swade-core\">\n<p>Dein Held hat ein bisschen weniger Glück als die meisten. Er erhält einen Benny weniger pro Spielsitzung als normal. Ein Charakter kann nicht gleichzeitig <em>Pech</em> und <em>@UUID[Compendium.swade-core-rules.swade-edges.Item.7huwXlataZ2OaQXL]{Glück}</em> haben.</p>\n</div>",
  "tuFvcLdagY2QYrDZ": "<div class=\"swade-core\">\n<p>(Leicht oder Schwer)</p>\n<p>Phobien sind überwältigende und irrationale Ängste, die den Verstand eines Helden heimsuchen. Wenn er sich in Gegenwart des Auslösers seiner Phobie befindet (Entscheidung der SL, aber normalerweise in Sichtweite) zieht er bei einem @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01characters0000#handicaps]{leichten} @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01hindrances0000]{Handicap} -1 von allen @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03traitrolls0000#eigenschaftsproben]{Eigenschaftsproben} ab, bei einem @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01characters0000#handicaps]{schweren} Handicap -2.</p>\n<p>Phobien sollten nicht zu offensichtlich sein &ndash; jeder sollte beispielsweise Angst vor Vampiren haben, also ist das keine Phobie, sondern gesunder Menschenverstand. Stattdessen sollte sich eine Phobie auf ein zufälliges Element fokussieren, das sein Verstand mit dem verursachenden Ereignis in Verbindung bringt. Denk daran: Phobien sind <em>irrationale</em> Ängste.</p>\n</div>",
  "UnNtoqgwBNQWSnzM": "<div class=\"swade-core\">\n<p>(Leicht oder Schwer)</p>\n<p>Phobien sind überwältigende und irrationale Ängste, die den Verstand eines Helden heimsuchen. Wenn er sich in Gegenwart des Auslösers seiner Phobie befindet (Entscheidung der SL, aber normalerweise in Sichtweite) zieht er bei einem @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01characters0000#handicaps]{leichten} @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01hindrances0000]{Handicap} -1 von allen @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03traitrolls0000#eigenschaftsproben]{Eigenschaftsproben} ab, bei einem @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01characters0000#handicaps]{schweren} Handicap -2.</p>\n<p>Phobien sollten nicht zu offensichtlich sein &ndash; jeder sollte beispielsweise Angst vor Vampiren haben, also ist das keine Phobie, sondern gesunder Menschenverstand. Stattdessen sollte sich eine Phobie auf ein zufälliges Element fokussieren, das sein Verstand mit dem verursachenden Ereignis in Verbindung bringt. Denk daran: Phobien sind <em>irrationale</em> Ängste.</p>\n</div>",
  "QAwbE4LSBKoZTFjY": "<div class=\"swade-core\">\n<p>Ein Warmduscher ist einfach nicht besonders bedrohlich. Vielleicht ist er ein bisschen speckig um die Körpermitte, hat ein zu nettes Gesicht oder eine sehr sanfte Stimme. Was auch immer das Problem ist, er hat Schwierigkeiten damit, wie ein harter Kerl auszusehen. Er zieht -2 ab, wenn er @UUID[Compendium.swade-core-rules.swade-skills.Item.TlMOxNi4U4YOnHId]{Einschüchtern}-@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03traitrolls0000#eigenschaftsproben]{Proben} ablegt.</p>\n</div>",
  "i6HdHYHtjqXOGBqZ": "<div class=\"swade-core\">\n<p>(Leicht oder Schwer)</p>\n<p>Die Augen deines Helden sind nicht mehr, was sie einmal waren. Er erleidet einen Abzug von -1 auf alle Eigenschaftswürfe, die von Sicht abhängen (wie @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03attacks0000000]{Fernkampfangriffe} und @UUID[Compendium.swade-core-rules.swade-skills.Item.Y0545TlaAqRRE2P0]{Wahrnehmungsproben}), oder -2, wenn du ein schweres Handicap hast.</p>\n<p>In Settings, in denen Brillen verfügbar sind, negieren sie den Abzug, solange du sie trägst. Wenn eine Brille im Kampf verloren geht oder zerbricht (die Wahrscheinlichkeit beträgt 50%, wenn der Charakter eine <em>Wunde</em> einsteckt, stürzt oder ein andere Art von Verletzung erleidet), ist der Charakter bis zum Ende seines nächsten Zugs <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03distractedan00]{Abgelenkt}</em> (und <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03distractedan00]{Verwundbar}</em> im Fall eines schweren Handicaps).</p>\n</div>",
  "ag8GEXf4cSMQWElk": "<div class=\"swade-core\">\n<p>(Leicht oder Schwer)</p>\n<p>Die Augen deines Helden sind nicht mehr, was sie einmal waren. Er erleidet einen Abzug von -1 auf alle Eigenschaftswürfe, die von Sicht abhängen (wie @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03attacks0000000]{Fernkampfangriffe} und @UUID[Compendium.swade-core-rules.swade-skills.Item.Y0545TlaAqRRE2P0]{Wahrnehmungsproben}), oder -2, wenn du ein schweres Handicap hast.</p>\n<p>In Settings, in denen Brillen verfügbar sind, negieren sie den Abzug, solange du sie trägst. Wenn eine Brille im Kampf verloren geht oder zerbricht (die Wahrscheinlichkeit beträgt 50%, wenn der Charakter eine <em>Wunde</em> einsteckt, stürzt oder ein andere Art von Verletzung erleidet), ist der Charakter bis zum Ende seines nächsten Zugs <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03distractedan00]{Abgelenkt}</em> (und <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03distractedan00]{Verwundbar}</em> im Fall eines schweren Handicaps).</p>\n</div>",
  "tL1IWFQH6IklcvnK": "<div class=\"swade-core\">\n<p>(Leicht oder Schwer)</p>\n<p>Charaktere, die ihr Gehör ganz oder zum Teil verloren haben, besitzen diesen Nachteil. Bei einem @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01characters0000#handicaps]{leichten} @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01hindrances0000]{Handicap} erleidet der Charakter einen Abzug von -4 auf @UUID[Compendium.swade-core-rules.swade-skills.Item.Y0545TlaAqRRE2P0]{Wahrnehmungsproben}, die mit Gehör zu tun haben, zum Beispiel wenn er bei lauten Geräuschen aufwachen soll. Ein @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01characters0000#handicaps]{schweres} @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01hindrances0000]{Handicap} bedeutet, dass der Charakter taub ist. Er kann nicht hören und scheitert automatisch bei allen @UUID[Compendium.swade-core-rules.swade-skills.Item.Y0545TlaAqRRE2P0]{Wahrnehmungsproben}, die auf Gehör basieren.</p>\n<p>Hörgeräte verringern den Abzug um 2, erfordern aber Batterien, und wenn der Charakter eine <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03damageeffect00]{Wunde}</em> einsteckt, @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor04theadv.JournalEntryPage.04hazards0000000]{stürzt} oder eine andere Art @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor04theadv.JournalEntryPage.04hazards0000000]{Verletzung} erleidet, besteht eine Chance von 50%, dass sie herausfallen.</p>\n</div>",
  "6xJV6ijIg6fFuoyS": "<div class=\"swade-core\">\n<p>Dein Held achtet nicht besonders auf die Welt, die ihn umgibt, und findet nicht einmal einen Heuhaufen in einem Häufchen Nadeln.</p>\n<p>Er erleidet -1 auf Proben mit <em>@UUID[Compendium.swade-core-rules.swade-skills.Item.su7eyijoB0RFpRB1]{Allgemeinwissen}</em> und <em>@UUID[Compendium.swade-core-rules.swade-skills.Item.Y0545TlaAqRRE2P0]{Wahrnehmung}</em>.</p>\n</div>",
  "YODh1z4EGLXlywaF": "<div class=\"swade-core\">\n<p>Dein Held zögert in Stresssituationen. Ziehe zwei @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03actioncardsi00]{Aktionskarten} im Kampf und verwende die schlechtere. Wenn du einen Joker ziehst, kannst du ihn normal verwenden und das Handicap für die Runde ignorieren (deshalb ist es auch nur ein leichtes Handicap, weil es tatsächlich die Chancen erhöht, einen Joker zu ziehen!).</p>\n<p>Zögerliche Charaktere können nicht die Talente <em>@UUID[Compendium.swade-core-rules.swade-edges.Item.H1xRqRutivEASOge]{Schnell}</em> oder <em>@UUID[Compendium.swade-core-rules.swade-edges.Item.zRpf7fTG1tykwKAs]{Kühler Kopf}</em> wählen.</p>\n</div>",
  "gymMrzYNFsuZnJIx": "<p>Avionen sind aufmerksamer als die meisten. Sie beginnen mit einem W6 in @UUID[Compendium.swade-core-rules.swade-skills.Item.Y0545TlaAqRRE2P0]{Wahrnehmung} (anstelle eines W4) und können die Fertigkeit auf W12+1 anheben.</p>",
  "JBptc54WI3H4IHCr": "<p>Die Menschen, die diese zerstörte Erde geerbt haben, beginnen das Spiel mit einem W6 in Konstitution anstelle eines W4. Das erhöht ihre maximale <em>Konstitution</em> auf W12+1.</p>",
  "F2QuNNyDj3urPX6W": "<p>Elfen sind gewandt und grazil. Sie beginnen mit einem W6 in <em>Geschicklichkeit</em> statt mit einem W4. Das erhöht ihre maximale <em>Geschicklichkeit</em> auf W12+1.</p>",
  "PdIwZKW9aqtZ9UbV": "<p>Halblinge sind allgemein sehr optimistische Kreaturen. Sie beginnen mit einem W6 in <em>Willenskraft</em> anstatt einem W4. Das erhöht ihre maximale <em>Willenskraft</em> auf W12+1.</p>",
  "yAvbCcTj29muJN56": "<p>Verringere die @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01characters0000#abgeleitete-werte]{Bewegungsweite} des Charakters um -1 und seinen @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03movement000000]{Sprintwürfel} um einen Schritt.</p>",
  "r5afuqrfLsC8blhj": "<p>Alle Himmlischen beginnen mit einem W6 in <em>@UUID[Compendium.swade-core-rules.swade-skills.Item.5qXzjDHdjaeYnBod]{Glaube}</em>. Das erhöht ihren maximalen <em>Glauben</em> auf W12+1.</p>",
  "zMGRA3gVb4YI1qD9": "<p>Ihre katzenhafte Anmut verleiht den Rakashanern einen W6 anstelle eines W4 in @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01traits00000000]{Geschicklichkeit}. Das erhöht ihre maximale Geschicklichkeit auf W12+1.</p>",
  "9rgZKfkcra1cRZyo": "<p>Zwerge haben im Vergleich zu den meisten anderen Völkern kurze Beine. Verringere ihre @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01characters0000#abgeleitete-werte]{Bewegungsweite} um -1 und ihren @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03movement000000]{Sprintwürfel} um einen Schritt.</p>",
  "ZkcNk6MSpkDDGpMT": "<p>Zwerge sind kräftig und knallhart. Sie beginnen mit einem W6 in Konstitution anstatt einem W4. Das erhöht ihre maximale Konstitution auf W12+1.</p>",
  "LpBn1TUzHNV3VFRW": "<div class=\"swade-core\">\n<p><span class=\"fontstyle0\">Die @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03movement000000]{Bewegungsweite} des Charakters steigt um +2, und sein @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03movement000000]{Sprintwürfel} wird um einen Würfeltyp verbessert.</span></p>\n<p><strong>Wert:</strong> 2</p>\n<p><strong>Maximum:</strong> 2</p>\n</div>",
  "iTV63p0YQXWZF3rt": "<article class=\"swade-core\">Halblinge bekommen einen zusätzlichen @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03bennies0000000]{Benny} pro Spielsitzung.</article>",
  "zQkvgqw1kUtgBIij": "<div class=\"swade-core\">\n<p>Die Wesenheit ist kleiner als der Durchschnitt, was ihre <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03sizeandscale00]{Größe}</em> und @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01characters0000#abgeleitete-werte]{Robustheit} um -1 verringert (siehe die @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor06bestia.JournalEntryPage.06sizetable00000]{Größentabelle}).</p>\n<p><strong>Wert:</strong> -1</p>\n<p><strong>Maximum:</strong> 1</p>\n</div>",
  "fUoz3zZ3fcf4Ozjb": "<div class=\"swade-core\">\n<p>Die Mitglieder dieser Abstammung haben eine Abneigung gegen ein anderes Volk, das in dem Setting recht weit verbreitet ist. Sie erleiden einen Abzug von -2 auf @UUID[Compendium.swade-core-rules.swade-skills.Item.k7fIVOghEx6y44xE]{Überredenproben}, wenn sie mit ihren Rivalen sprechen müssen, und sie werden auch bei kleinen Provokationen schnell feindselig. Dies kann nur einmal pro Abstammung ausgewählt werden.</p>\n<p><strong>Wert:</strong> -1</p>\n<p><strong>Maximum:</strong> Unbegrenzt</p>\n</div>",
  "zk4W4mwYBCR70M1H": "<div class=\"swade-core\">\n<p>Erde, Feuer, Luft und Wasser stellen die Grundlage der Elementarreiche dar, in denen seltsame, unergründliche Kreaturen leben.</p>\n<p>Elementare haben Körper aus purer Erde, Feuer, Luft oder Wasser, und ignorieren somit zusätzlichen Schaden durch <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03calledshots000]{Angesagte Ziele}</em>, ignorieren 1 Punkt @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03damageeffect00]{Wundabzüge}, atmen nicht, essen nicht und sind immun gegen @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor04theadv.JournalEntryPage.04poison00000000]{Gifte} und @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor04theadv.JournalEntryPage.04disease0000000]{Krankheiten}. Sie können nur über Magie oder <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03healing0000000]{Natürliche Heilung}</em> geheilt werden.</p>\n</div>",
  "kLw0l3pGFffK3kGc": "<div class=\"swade-core\">\n<p>Roboter, Golems und andere belebte Objekte werden kollektiv als <em>Konstrukte</em> bezeichnet. Einige sind intelligente Wesen, andere bloße Automaten, die dem Willen ihres Meisters folgen.</p>\n<p>Was auch immer ihre Ursprünge und ihr Material sind, Konstrukte haben mehrere Vorteile gegenüber Kreaturen aus Fleisch und Blut.</p>\n<p>Konstrukte addieren +2, wenn sie Erholungsproben gegen <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03damageeffect00]{Angeschlagen}</em> ablegen, ignorieren 1 Punkt @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03damageeffect00]{Wundabzüge}, atmen nicht, essen nicht und sind immun gegen @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor04theadv.JournalEntryPage.04disease0000000]{Krankheiten} und @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor04theadv.JournalEntryPage.04poison00000000]{Gifte}, verbluten nicht, und <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03damageeffect00]{Wunden}</em> werden mit <em>@UUID[Compendium.swade-core-rules.swade-skills.Item.lTxygYQbGn9OoxFz]{Reparieren}</em> anstelle von @UUID[Compendium.swade-core-rules.swade-powers.Item.R7PJ0KAU43GgLQC9]{Heilung} entfernt, ohne &bdquo;@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03healing0000000]{Goldene Stunde}&ldquo;.</p>\n</div>",
  "URRGGtopX2gc5a8M": "<article class=\"swade-core\">\n<p>W10 @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03movement000000]{Sprintwürfel}.</p>\n</article>",
  "R3mMga1S6dPN1jeF": "<div class=\"swade-core\">\n<p>+2 auf Erholung von @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03damageeffect00]{Angeschlagen}, @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01characters0000#abgeleitete-werte]{Parade} +2. Schwärme bestehen aus vielen kleinen Kreaturen, daher richten Hieb- und Stichwaffen keinen echten Schaden an. @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03areaeffectat00]{Flächeneffektangriffe} funktionieren normal, und ein Charakter kann zutreten, um jede Runde seinen Schaden in @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01traits00000000]{Stärke} zu verursachen. Manche Schwärme (Bienen, Hornissen, Vögel) können durch vollständiges Untertauchen in Wasser abgewehrt werden. Schwärme sind nicht intelligent und nutzen keine Mehrfachaktionen, Herausforderungen, etc.</p>\n</div>",
  "rj1JKO8r0JXyd1K6": "<div class=\"swade-core\">\n<p>@UUID[Compendium.swade-core-rules.swade-bestiary.Actor.CFTqZFD29ecgs9ng]{Zombies}, @UUID[Compendium.swade-core-rules.swade-bestiary.Actor.fvo4bjrQbIr2wSAg]{Skelette} und ähnliche fleischgewordene Schrecken sind besonders schwer zu zerstören.</p>\n<p>Sie addieren +2 auf @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01characters0000#abgeleitete-werte]{Robustheits}- und @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03traitrolls0000]{Willenskraftproben} zur Erholung von <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03damageeffect00]{Angeschlagen}</em>, ignorieren zusätzlichen Schaden durch <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03calledshots000]{Angesagte Ziele}</em>, ignorieren 1 Punkt @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03damageeffect00]{Wundabzüge}, müssen nicht atmen oder essen und sind immun gegen @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor04theadv.JournalEntryPage.04poison00000000]{Gifte} und @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor04theadv.JournalEntryPage.04disease0000000]{Krankheit}, <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03damageeffect00]{Verbluten}</em> nicht und können nur mit magischer <em>@UUID[Compendium.swade-core-rules.swade-powers.Item.R7PJ0KAU43GgLQC9]{Heilung}</em> geheilt werden.</p>\n</div>",
  "We48tELFzE9qCZ5E": "<div class=\"swade-core\">\n<p>Elite-@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03wildcardsand00]{Statisten} sind widerstandsfähiger als üblich. Dazu könnten besonders gezüchtete @UUID[Compendium.swade-core-rules.swade-bestiary.Actor.AbCvyUk4cSZKMjv1]{Orks} in einem Fantasy-Setting, besonders harte Schläger oder Agenten in der Moderne, oder sogar mutierte Tiere, die im Labor eines verrückten Wissenschaftlers&nbsp;erschaffen wurden, gehören.</p>\n<p><em>Widerstandsfähige</em> @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03wildcardsand00]{Statisten} können eine <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03damageeffect00]{Wunde}</em> erleiden, ehe sie <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03damageeffect00#ausgeschaltet]{Ausgeschaltet}</em> sind. @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03wildcardsand00]{Wildcards} können nicht <em>Widerstandsfähig</em> oder <em>@UUID[Compendium.swade-core-rules.swade-specialabilities.Item.ckc8WGlXl9uWsyWH]{Sehr Widerstandsfähig}</em> sein. Die Fähigkeiten existieren, um ausgewählte Statisten etwas näher an die Helden und Schurken heranzubringen, die sie anführen.</p>\n</div>",
  "LKZ0RCTOAcBQOFDL": "<div class=\"swade-core\">\n<p>Elite-@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03wildcardsand00]{Statisten} sind widerstandsfähiger als üblich. Dazu könnten besonders gezüchtete @UUID[Compendium.swade-core-rules.swade-bestiary.Actor.AbCvyUk4cSZKMjv1]{Orks} in einem Fantasy-Setting, besonders harte Schläger oder Agenten in der Moderne, oder sogar mutierte Tiere, die im Labor eines verrückten Wissenschaftlers&nbsp;erschaffen wurden, gehören.</p>\n<p><em>Widerstandsfähige</em> @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03wildcardsand00]{Statisten} können eine <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03damageeffect00]{Wunde}</em> erleiden, ehe sie <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03damageeffect00#ausgeschaltet]{Ausgeschaltet}</em> sind. @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03wildcardsand00]{Wildcards} können nicht <em>Widerstandsfähig</em> oder <em>@UUID[Compendium.swade-core-rules.swade-specialabilities.Item.ckc8WGlXl9uWsyWH]{Sehr Widerstandsfähig}</em> sein. Die Fähigkeiten existieren, um ausgewählte Statisten etwas näher an die Helden und Schurken heranzubringen, die sie anführen.</p>\n</div>",
  "A9beVwR3yV8v8o83": "<div class=\"swade-core\">\n<p>Sehr zähe oder entschlossene Kreaturen fallen nicht durch kleinere Verletzungen, egal wie viele sie erleiden. Ein ordentlicher Treffer ist notwendig, um eine dieser hartnäckigen Kreaturen zu Fall zu bringen. Wenn die Bestie <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03damageeffect00]{Angeschlagen}</em> ist, verursacht ein zweites <em>Angeschlagen</em>-Ergebnis keine <em>@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03damageeffect00]{Wunde}</em>.</p>\n</div>",
};

// Fallback per englischem Effekt-Namen (für auf Charakter importierte Effekte mit neuer ID)
const effectDescriptionsByName = {
  "Numb (1 point)": effectDescriptionsByID["7MiYdn0XeVCiUFQu"],
  "Numb (2 points)": effectDescriptionsByID["6Ix2kFqUUaf2mMVo"],
  "Blind (-2)": effectDescriptionsByID["GymyTzQpByx2blGD"],
  "Blind (-4)": effectDescriptionsByID["N3mKRqKW4Nl6VEb2"],
  "Pace x 2": effectDescriptionsByID["Cozm4EhOsLHu81hH"],
  "Agile": effectDescriptionsByID["zMGRA3gVb4YI1qD9"],
  "Alertness": effectDescriptionsByID["ABtO3YvOlRpVCogF"],
  "Ambidextrous": effectDescriptionsByID["PXxjFEmzs6bD1Chi"],
  "Ancestral Enemy": effectDescriptionsByID["fUoz3zZ3fcf4Ozjb"],
  "Aristocrat": effectDescriptionsByID["GMhfERXYVbrjQhhk"],
  "Attractive": effectDescriptionsByID["0OuAJRtfLz4tPcml"],
  "Bad Eyes (Major)": effectDescriptionsByID["ag8GEXf4cSMQWElk"],
  "Bad Eyes (Minor)": effectDescriptionsByID["i6HdHYHtjqXOGBqZ"],
  "Bad Luck": effectDescriptionsByID["Ty8J9BtdGdP6IOKW"],
  "Berserk": effectDescriptionsByID["1UkpIwduU7EtkEGz"],
  "Block": effectDescriptionsByID["lQ74CgjO4vUv7TQx"],
  "Brave": effectDescriptionsByID["V1WW7gVzZ4ttLOBh"],
  "Brawler": effectDescriptionsByID["PXxjFEmzs6bD1Tai"],
  "Brawny": effectDescriptionsByID["elSPHAiFU2C34XoO"],
  "Bruiser": effectDescriptionsByID["9NtKFiDH3miX0WZw"],
  "Can't Swim": effectDescriptionsByID["qco7WaIGiyhFSZlM"],
  "Champion": effectDescriptionsByID["UPNflRrXTEIheOjV"],
  "Clueless": effectDescriptionsByID["6xJV6ijIg6fFuoyS"],
  "Combat Reflexes": effectDescriptionsByID["Yo4QABeieRwTm0H7"],
  "Construct": effectDescriptionsByID["kLw0l3pGFffK3kGc"],
  "Elan": effectDescriptionsByID["9kFbhzHWhmnywHRy"],
  "Elderly": effectDescriptionsByID["zTYSjPjn5O1WpFLL"],
  "Elemental": effectDescriptionsByID["zk4W4mwYBCR70M1H"],
  "Faith": effectDescriptionsByID["r5afuqrfLsC8blhj"],
  "Fleet-Footed": effectDescriptionsByID["DiO4M0we7bx3OJs6"],
  "Great Luck": effectDescriptionsByID["6JymaOUPhhGgoEHK"],
  "Hard of Hearing": effectDescriptionsByID["tL1IWFQH6IklcvnK"],
  "Hard to Kill": effectDescriptionsByID["TPwbpi6elzEJpXaR"],
  "Hardy": effectDescriptionsByID["A9beVwR3yV8v8o83"],
  "Healer": "<div class=\"swade-core\">\n<p>Ein Held mit diesem Talent addiert +2 auf alle @UUID[Compendium.swade-core-rules.swade-skills.Item.Syo1BvITMeRV2Aat]{Heilen}-Proben, egal ob sie @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03healing0000000]{natürlicher} oder magischer Natur sind.</p>\n</div>",
  "Hesitant": effectDescriptionsByID["YODh1z4EGLXlywaF"],
  "Holy/Unholy Warrior": effectDescriptionsByID["hWEu2pgoT4yCDxiO"],
  "Imp Block": effectDescriptionsByID["dHqIrpXx8rA1HUYG"],
  "Imp Dodge": effectDescriptionsByID["6NHmKBHPjz7nRVa8"],
  "Imp Level Headed": effectDescriptionsByID["WkCdtT1UZ7kXYIuk"],
  "Imp Nerves of Steel": effectDescriptionsByID["PwhgMDi6QZBKrNiC"],
  "Improvisational Fighter": effectDescriptionsByID["tZfeHaS9PxaIn0mX"],
  "Investigator": effectDescriptionsByID["Ruqr6NxiggWbdyQq"],
  "Iron Jaw (Knockout)": effectDescriptionsByID["u7paWxVTE24pTFzq"],
  "Iron Jaw (Soak)": effectDescriptionsByID["3ApraUkQKIqc2F4k"],
  "Keen Senses": effectDescriptionsByID["gymMrzYNFsuZnJIx"],
  "Level Headed": effectDescriptionsByID["Autx8trPTM7LfBwU"],
  "Liquid Courage": effectDescriptionsByID["IZ2DQGALF6msWsTr"],
  "Luck": effectDescriptionsByID["RHUEBuZR1iLofMhq"],
  "Martial Artist": effectDescriptionsByID["8GuAKkQxOUCIgz5k"],
  "Martial Warrior": effectDescriptionsByID["0n4zlJ3cSXp8vNj0"],
  "Master of Arms": effectDescriptionsByID["1DeKo4LZY9MWC8qw"],
  "Mean": effectDescriptionsByID["0UALfHf6bjfMUezZ"],
  "Menacing": "<div class=\"swade-core\">\n<p>Es ist nicht immer ein Nachteil, ein ungehobelter Klotz zu sein, wenn man weiß, wie man es einsetzen kann. Bedrohlich erlaubt es einem Charakter, sein übles Aussehen oder seine noch üblere Einstellung auszunutzen. Der Charakter erhält +2 auf @UUID[Compendium.swade-core-rules.swade-skills.Item.TlMOxNi4U4YOnHId]{Einschüchtern}-Proben.</p>\n</div>",
  "Mentalist": effectDescriptionsByID["fOCC3PU2YmRCtLXh"],
  "Mild Mannered": effectDescriptionsByID["QAwbE4LSBKoZTFjY"],
  "Mr. Fix It": effectDescriptionsByID["ABtO3YvOlRpVCogG"],
  "Nerves of Steel": effectDescriptionsByID["AJjIBqfSGR2q4zPe"],
  "Obese": effectDescriptionsByID["zpvG6oYNcgpaM4my"],
  "Outsider": effectDescriptionsByID["n4MZb733hAoLQdWg"],
  "Pace (Ancestry)": effectDescriptionsByID["LpBn1TUzHNV3VFRW"],
  "Phobia (Major)": effectDescriptionsByID["UnNtoqgwBNQWSnzM"],
  "Phobia (Minor)": effectDescriptionsByID["tuFvcLdagY2QYrDZ"],
  "Power Surge": effectDescriptionsByID["CGGH14dBuyUTM43K"],
  "Quick": effectDescriptionsByID["w9LmDZVB1VeibUQX"],
  "Rapid Recharge": effectDescriptionsByID["jOTKhkcUVQCnkagM"],
  "Reduced Pace": effectDescriptionsByID["yAvbCcTj29muJN56"],
  "Resilient": effectDescriptionsByID["We48tELFzE9qCZ5E"],
  "Rock and Roll!": effectDescriptionsByID["lceYdwypZjwSSuOU"],
  "Size -1": effectDescriptionsByID["zQkvgqw1kUtgBIij"],
  "Slow (Major)": effectDescriptionsByID["sx7Da1rKR9pUAfZG"],
  "Slow (Minor)": effectDescriptionsByID["koJmsYJdoxQ0F82G"],
  "Small": effectDescriptionsByID["jqsyDcDjcUIunbLP"],
  "Soldier": effectDescriptionsByID["ioAMYg89nbX4dAnv"],
  "Speed": effectDescriptionsByID["URRGGtopX2gc5a8M"],
  "Spirited": effectDescriptionsByID["PdIwZKW9aqtZ9UbV"],
  "Streetwise": effectDescriptionsByID["J587NczYXdA9tt1M"],
  "Strong Willed": effectDescriptionsByID["WYxDKHdh40NGDHFd"],
  "Swarm": effectDescriptionsByID["R3mMga1S6dPN1jeF"],
  "Thief": effectDescriptionsByID["NSXoFUpev9UOXq5b"],
  "Thin Skinned (Major)": effectDescriptionsByID["e3mu9DzoGHM6DOCf"],
  "Thin Skinned (Minor)": effectDescriptionsByID["t6gh72alaLJLQ7a4"],
  "Timid": effectDescriptionsByID["onZ4pMyX9AY5lCSK"],
  "Tongue Tied": "<div class=\"swade-core\">\n<p>Dein Abenteurer versaut coole Sprüche (oder sie fallen ihm erst nachher ein!), schweift ab, wenn er jemanden von etwas überreden will, und bringt so gut wie alles, was er sagt, falsch rüber.</p>\n<p>Er erleidet einen @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor03rules0.JournalEntryPage.03traitrolls0000]{Abzug} von -1 auf Proben mit <em>@UUID[Compendium.swade-core-rules.swade-skills.Item.UVdSzNvdAPmGk0iO]{Darbietung}</em>, <em>@UUID[Compendium.swade-core-rules.swade-skills.Item.TlMOxNi4U4YOnHId]{Einschüchtern}</em>, <em>@UUID[Compendium.swade-core-rules.swade-skills.Item.yFPvkPIm0IR6eqch]{Provozieren}</em> und <em>@UUID[Compendium.swade-core-rules.swade-skills.Item.k7fIVOghEx6y44xE]{Überreden}</em>, die Sprechen erfordern.</p>\n</div>",
  "Tough": effectDescriptionsByID["ZkcNk6MSpkDDGpMT"],
  "Tough as Nails": effectDescriptionsByID["7HPzoPNm1q5xjqep"],
  "Tougher than Nails": effectDescriptionsByID["a52TIiBjb8VeKDv5"],
  "Ugly (Major)": effectDescriptionsByID["6xJV6hjIg6fFuoyS"],
  "Ugly (Minor)": "<div class=\"swade-core\">\n<p>(Leicht oder Schwer)</p>\n<p>Viele schließen vom Äußeren aufs Innere. Allerdings ist das für diese unglückselige Person nicht von Vorteil. Sie erleidet einen Abzug von -1 auf @UUID[Compendium.swade-core-rules.swade-skills.Item.k7fIVOghEx6y44xE]{Überredenproben}, oder -2, wenn sie ein @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01characters0000#handicaps]{schweres} @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01hindrances0000]{Handicap} ausgewählt hat.</p>\n</div>",
  "Undead": effectDescriptionsByID["rj1JKO8r0JXyd1K6"],
  "Use Chi": effectDescriptionsByID["9NydTG76la7m1eTA"],
  "Very Attractive": effectDescriptionsByID["7e49iewdr0t67N0R"],
  "Very Resilient": effectDescriptionsByID["LKZ0RCTOAcBQOFDL"],
  "Very Young": effectDescriptionsByID["H0BtmXBb2bNNa6Rf"],
  "Vigorous": effectDescriptionsByID["JBptc54WI3H4IHCr"],
  "Weapon Master": effectDescriptionsByID["RUVuIEg91MNMB53C"],
  "Woodsman": effectDescriptionsByID["0GFf6otn7L5IcEnG"],
  "Work the Crowd": effectDescriptionsByID["CJgSKeLop8G2Awfa"],
  "Young": effectDescriptionsByID["ZF4c6b8VNGtvCtCp"],
};

const AMBIGUOUS_EFFECT_IDS = new Set([
  "LpBn1TUzHNV3VFRW",
  "6xJV6ijIg6fFuoyS",
  "hWEu2pgoT4yCDxiO",
  "fOCC3PU2YmRCtLXh",
]);

const ambiguousEffectIdNames = {
  "LpBn1TUzHNV3VFRW": ["Construct", "Frail", "Pace (Ancestry)"],
  "6xJV6ijIg6fFuoyS": ["Clueless", "Tongue Tied", "Ugly (Minor)"],
  "hWEu2pgoT4yCDxiO": ["Healer", "Holy/Unholy Warrior"],
  "fOCC3PU2YmRCtLXh": ["Menacing", "Mentalist"],
};

// Diese Effekte zeigen den abstammungsspezifischen Item-Text statt des
// generischen (geteilte Handicap-IDs, Panzerung-Abstammung).
const ANCESTRY_GRANT_EFFECT_IDS = new Set([
  "qco7WaIGiyhFSZlM",
  "fUoz3zZ3fcf4Ozjb",
  "n4MZb733hAoLQdWg",
  "AncestryArmor001",
  "AncestryArmor002",
  "AncestryArmor003",
]);

const reverseEffectTranslations = {};
for (const [en, de] of Object.entries(effectTranslations)) {
  if (!(de in reverseEffectTranslations)) reverseEffectTranslations[de] = en;
}

const ARGA_CORE_SOURCES = new Set(['SWADE Core Rules', 'Savage Worlds Adventure Edition', 'Grundregelwerk']);

// Herkunft eines Items: 'core' (Grundregelwerk), 'fremd' (anderes Modul) oder
// 'unbekannt'. Effekte fremder Module tragen oft dieselben Namen wie die des
// Grundregelwerks, aber andere Regeln; der Namensabgleich der
// Effekt-Beschreibungen gilt für sie nicht.
function argaItemHerkunft(item) {
  if (!item || item.documentName !== 'Item') return 'unbekannt';
  const quelle = item._stats?.compendiumSource ?? item.flags?.core?.sourceId;
  if (typeof quelle === 'string' && quelle.startsWith('Compendium.')) {
    return quelle.startsWith('Compendium.swade-core-rules.') ? 'core' : 'fremd';
  }
  const pack = item.pack ?? item.parent?.pack;
  if (typeof pack === 'string' && pack) {
    return pack.startsWith('swade-core-rules.') ? 'core' : 'fremd';
  }
  const buch = typeof item.system?.source === 'string' ? item.system.source.trim() : '';
  if (buch) return ARGA_CORE_SOURCES.has(buch) ? 'core' : 'fremd';
  return 'unbekannt';
}

function argaItemOfElement(el) {
  const fenster = el?.closest?.('.application, .app');
  const app = fenster?.id ? foundry?.applications?.instances?.get(fenster.id) : null;
  const doc = app?.document ?? app?.object;
  return doc?.documentName === 'Item' ? doc : null;
}

// Andere Module verwenden Effekt-IDs des Grundregelwerks teils für inhaltlich
// andere Effekte. In deren Items zählt die ID deshalb nur zusammen mit einem
// Effektnamen des Grundregelwerks.
const ARGA_CORE_EFFEKTNAMEN = new Set([...Object.keys(effectTranslations), ...Object.values(effectTranslations)]);
function argaIdTrefferGilt(effectName, herkunft) {
  return herkunft !== 'fremd' || ARGA_CORE_EFFEKTNAMEN.has(effectName);
}

function resolveEffectDescription(effectId, effectName, item) {
  if (AMBIGUOUS_EFFECT_IDS.has(effectId)) {
    const enName = reverseEffectTranslations[effectName] ?? effectName;
    return effectDescriptionsByName[enName];
  }
  const herkunft = argaItemHerkunft(item);
  if (effectDescriptionsByID[effectId] && argaIdTrefferGilt(effectName, herkunft)) return effectDescriptionsByID[effectId];
  if (herkunft === 'fremd') return undefined;
  return effectDescriptionsByName[effectName];
}

function resolveAmbiguousEffectBySummary(effectId, summaryText) {
  const names = ambiguousEffectIdNames[effectId];
  if (!names || !summaryText) return undefined;
  let bestName = null, bestLen = -1;
  for (const enName of names) {
    const deName = effectTranslations[enName] ?? enName;
    for (const needle of [deName, enName]) {
      if (needle && summaryText.includes(needle) && needle.length > bestLen) {
        bestLen = needle.length;
        bestName = enName;
      }
    }
  }
  return bestName ? effectDescriptionsByName[bestName] : undefined;
}

// MutationObserver: übersetzt Effekt-Beschreibungen wenn <details> aufgeklappt wird
function findEffectDescription(details) {
  const effectId = details.getAttribute('data-effect-id');
  const summaryText = details.querySelector('summary')?.textContent?.trim();
  if (AMBIGUOUS_EFFECT_IDS.has(effectId)) {
    return resolveAmbiguousEffectBySummary(effectId, summaryText) ?? null;
  }
  const herkunft = argaItemHerkunft(argaItemOfElement(details));
  const label = details.querySelector('summary .effect-label')?.textContent?.trim() || summaryText || '';
  if (effectDescriptionsByID[effectId] && argaIdTrefferGilt(label, herkunft)) return effectDescriptionsByID[effectId];
  if (!label) return null;
  if (herkunft === 'fremd') return null;
  // Nur der genaue Name zählt: Ein Teiltreffer ordnete "Schnelle Heilung" dem
  // Talent "Schnell" zu.
  const enName = reverseEffectTranslations[label] ?? label;
  return effectDescriptionsByName[enName] ?? null;
}

Hooks.once('ready', () => {
  if (!argaActive()) return;

  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (!(node instanceof HTMLElement)) continue;
        const detailsList = node.matches?.('details[data-effect-id]')
          ? [node]
          : Array.from(node.querySelectorAll?.('details[data-effect-id]') ?? []);
        for (const details of detailsList) {
          const descHtml = findEffectDescription(details);
          if (!descHtml) continue;
          const descDiv = details.querySelector('div.description');
          applyEffectDescription(descDiv, descHtml);
        }
        // Nur innerhalb SWADE-eigener Inhalte ersetzen.
        applyEffectNamesScoped(node);
      }
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });

  document.body.addEventListener('toggle', (e) => {
    const details = e.target;
    if (!details.matches?.('details[data-effect-id]') || !details.open) return;
    const descHtml = findEffectDescription(details);
    if (!descHtml) return;
    const descDiv = details.querySelector('div.description');
    applyEffectDescription(descDiv, descHtml);
  }, true);
});

// Babele kann Enum-Werte wie "hearts" und Chat-Kartennamen nicht übersetzen,
// daher werden die Texte direkt im DOM per MutationObserver ersetzt.

const suitTranslations = {
  "hearts": "Herz",
  "spades": "Pik",
  "clubs": "Kreuz",
  "diamonds": "Karo"
};
const suitValues = new Set(Object.keys(suitTranslations));

const cardNameMap = {};
const suits = { "Hearts": "Herz", "Spades": "Pik", "Clubs": "Kreuz", "Diamonds": "Karo" };
const values = {
  "2": "2", "3": "3", "4": "4", "5": "5", "6": "6", "7": "7",
  "8": "8", "9": "9", "10": "10", "Jack": "Bube", "Queen": "Dame",
  "King": "König", "Ace": "Ass"
};
for (const [enSuit, deSuit] of Object.entries(suits)) {
  for (const [enVal, deVal] of Object.entries(values)) {
    cardNameMap[`${enVal} of ${enSuit}`] = `${deSuit} ${deVal}`;
  }
}
cardNameMap["Black Joker"] = "Schwarzer Joker";
cardNameMap["Red Joker"] = "Roter Joker";

// Sortiert nach Länge (längste zuerst) für sichere Ersetzung
const cardNameKeys = Object.keys(cardNameMap).sort((a, b) => b.length - a.length);

Hooks.once('ready', () => {
  if (!argaActive()) return;

  function translateCards(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const trimmed = node.textContent.trim();
      // Im Dateibrowser heißen Ordner wie die Kartenfarben ("clubs").
      if (node.parentElement?.closest('[id^="file-picker"], .filepicker')) continue;
      if (argaImEditor(node)) continue;

      if (suitValues.has(trimmed)) {
        node.textContent = node.textContent.replace(trimmed, suitTranslations[trimmed]);
        continue;
      }

      for (const en of cardNameKeys) {
        if (node.textContent.includes(en)) {
          node.textContent = node.textContent.replace(en, cardNameMap[en]);
        }
      }
    }
  }

  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node.nodeType === 1) translateCards(node);
      }
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });
});

// Hat ein Charakter ein Talent wie Frenzy, legt das SWADE-System dessen Aktion
// auf JEDE Waffe und beschriftet den Knopf fest als
// "<engl. Aktionsname> (<Quell-Item-Name>)". Ersetzt wird nur der sichtbare
// Text; data-action und die Aktionsdaten bleiben unangetastet, damit Wurf und
// Makro weiterlaufen. Erkennung ueber den Bindestrich im data-action:
// eingefuegte Schluessel heissen "<swid>-<key>", normale nie.
const ACTIVITY_DATA_ACTION_SKIP = new Set(['arcane-device', 'pp-adjust', 'arcane-device-pp-adjust']);

function argaFixActivityButtons(root) {
  if (!root || root.nodeType !== 1) return;
  const buttons = root.matches?.('.card-buttons button[data-action]')
    ? [root]
    : Array.from(root.querySelectorAll?.('.card-buttons button[data-action]') ?? []);
  for (const btn of buttons) {
    const da = btn.getAttribute('data-action') || '';
    if (!da.includes('-') || ACTIVITY_DATA_ACTION_SKIP.has(da)) continue;
    // letzten nicht-leeren Textknoten nehmen (ein evtl. vorangestelltes <i>-Icon bleibt)
    const textNode = Array.from(btn.childNodes).reverse()
      .find((n) => n.nodeType === 3 && n.textContent.trim());
    if (!textNode) continue;
    const label = textNode.textContent.trim();
    // "<Aktionsname> (<Quelle>)" -> nur die LETZTE Klammer abtrennen, damit
    // Aktionsnamen mit eigener Klammer (z.B. "Disarm Hand (Strength)") erhalten bleiben
    const m = label.match(/^(.*\S)\s+\(([^()]*)\)$/);
    if (!m) continue;
    // 1) bekannter engl. Aktionsname -> deutsche Uebersetzung
    // 2) bereits doppelt deutsch ("X (X)") -> einmal stehen lassen
    const de = ACTION_NAME_MAP[m[1]] ?? (m[1] === m[2] ? m[2] : null);
    if (!de || de === label) continue;
    textNode.textContent = textNode.textContent.replace(label, de);
  }
}

Hooks.once('ready', () => {
  if (!argaActive()) return;
  argaFixActivityButtons(document.body);
  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node.nodeType === 1) argaFixActivityButtons(node);
      }
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });
});

// swade-core-rules nutzt für seine Makro-Dialoge kein i18n; die Übersetzung
// läuft deshalb über DOM-Hooks, preCreate-Hooks und einen MutationObserver.

Hooks.once('ready', () => {
  if (!argaActive()) return;

  const style = document.createElement('style');
  style.textContent = `.dialog-form .form-group > label { white-space: nowrap !important; flex: 0 0 auto !important; }`;
  document.head.appendChild(style);
});

const macroDialogTranslations = new Map([
  ["Heal Wounds",                    "Wunden heilen"],
  ["Number of Wounds to Heal",       "Anzahl der zu heilenden Wunden"],
  ["Put -1 if a Critical Failure increases Wound level by one",
                                     "Gib -1 ein, wenn ein Kritischer Fehlschlag die Wundenstufe um eins erhöht"],
  ["Heal",                           "Heilen"],

  ["Apply Smite",                    "Waffe verbessern"],
  ["Weapon",                         "Waffe"],
  ["Damage Modifier",                "Schadensmodifikator"],
  ["Armor Piercing Modifier",        "Panzerbrechend-Modifikator"],
  ["Heavy Weapon",                   "Schwere Waffe"],
  ["Select the weapon and modifiers for Smite.",
                                     "Waffe und Modifikatoren auswählen."],
  ["Apply Effects",                  "Effekte anwenden"],

  ["Trait",                          "Eigenschaft"],
  ["Raise?",                         "mit Steigerung?"],
  ["Select the trait and choose the modification.",
                                     "Eigenschaft auswählen und Modifikation wählen."],
  ["Boost Trait",                    "Eigenschaft erhöhen"],
  ["Lower Trait",                    "Eigenschaft senken"],
  ["Attributes",                     "Attribute"],
  ["Skills",                         "Fertigkeiten"],
  ["No actor selected!",             "Kein Token ausgewählt!"],

  ["Fear Table Modifier",            "Furcht-Tabelle"],
  ["Fear Penalty",                   "Furchtabzug"],
  ["Input creature Fear Penalty (Positive Number, leave blank for 0)",
                                     "Furchtabzug der Kreatur eingeben (Zahl muss ohne Vorzeichen eingegeben werden; leer lassen für 0)"],
  ["Roll",                           "Würfeln"],
  ["Heart Attack",                   "Herzinfarkt"],
  ["Fear Table not found.",          "Furcht-Tabelle nicht gefunden."],

  ["Jack of All Trades",             "Alleskönner"],
  ["Skill",                          "Fertigkeit"],
  ["Type name of skill you want to learn.",
                                     "Name der Fertigkeit eingeben, die du erlernen möchtest."],
  ["Roll Smarts",                    "auf Verstand würfeln"],
  ["Skill Name",                     "Fertigkeitsname freitextlich"],
  ["Skill name input was invalid or canceled.",
                                     "Kein Fertigkeitsname eingegeben."],
  ["Core Skills Compendium pack not found.",
                                     "Grundfertigkeiten-Kompendium nicht gefunden."],

  ["Manage Status Effects",          "Status-Effekte verwalten"],
  ["Select the status effects you want to manage.",
                                     "Wähle die Status-Effekte aus, die du hinzufügen/entfernen möchtest."],
  ["Status Effects",                 "Status-Effekte"],
  ["Add",                            "Hinzufügen"],
  ["Remove",                         "Entfernen"],
  ["No effects selected for processing.",
                                     "Keine Effekte zur Verarbeitung ausgewählt."],

  ["Actor Item Patcher",             "Akteur-Items aktualisieren"],
  ["Patch Items",                    "Items aktualisieren"],
  ["Folders",                        "Ordner mit Akteuren"],
  ["Actors",                         "Akteure"],
  ["Packs",                          "Kompendien"],
  ["No actors or compendium packs selected. Aborting.",
                                     "Keine Akteure oder Kompendien ausgewählt. Abbruch."],
  ["Finished patching selected actors!",
                                     "Aktualisierung der ausgewählten Akteure abgeschlossen!"],

  ["All",                            "Alle"],
  ["None",                           "Keine"],
  ["Compendium Filters",             "Kompendium-Filter"],
  ["SEARCH",                         "SUCHE"],
  ["Search compendiums by name or module",
                                     "Kompendien nach Name oder Modul durchsuchen"],
  ["MODULES",                        "MODULE"],
  ["All Modules",                    "Alle Module"],

  ["SWADE Template Placement",       "Schablone platzieren"],
  ["Select the template type you want to place.",
                                     "Wähle den Schablonentyp aus, den du platzieren möchtest."],
  ["Template Types",                 "Schablonentypen"],
  // Englische Originale (falls SWADE-System nicht vorübersetzt)
  ['Small Cone (4", 2" wide)',       'Kleine Kegelschablone (4" lang, 2" breit)'],
  ['Cone (9", 3" wide)',             'Kegelschablone (9" lang, 3" breit)'],
  ['Stream (12" long, 1" wide)',     'Strahlschablone (12" lang, 1" breit)'],
  ['Small Blast (1" radius)',        'Kleine Flächenschablone (1" Radius)'],
  ['Medium Blast (2" radius)',       'Mittlere Flächenschablone (2" Radius)'],
  ['Large Blast (3" radius)',        'Große Flächenschablone (3" Radius)'],
  // Halb-übersetzte DOM-Varianten (SWADE-System übersetzt "Small"→"Klein" etc.)
  ['Klein Cone (4", 2" wide)',       'Kleine Kegelschablone (4" lang, 2" breit)'],
  ['Klein Blast (1" radius)',        'Kleine Flächenschablone (1" Radius)'],
  ["No active scene found!",         "Keine aktive Szene gefunden!"],
  ["This macro requires the SWADE system!",
                                     "Dieses Makro erfordert das SWADE-System!"],
  ["Invalid template selection!",    "Ungültige Schablonenauswahl!"],
  ["Template preset not found!",     "Schablonenvorlage nicht gefunden!"],

  ["Apply Poison",                   "Vergiftung anwenden"],
  ["Poison Type",                    "Giftart"],
  ["Choose the type of poison to apply.",
                                     "Art des Gifts auswählen."],
  ["Pick Your Poison",               "Gift auswählen"],
  ["Lethal Poison",                  "Tödliches Gift"],
  ["Mild Poison",                    "Leichtes Gift"],
  ["Paralyzing Poison",              "Lähmendes Gift"],
  ["Knockout Poison",                "K.O.-Gift"],
  ["Paralysis Duration (Rounds)",    "Lähmungsdauer (Runden)"],
  ["Optional. Specify a duration for paralysis (rounds). Defaults to 1 if left blank.",
                                     "Optional. Dauer der Lähmung angeben (in Runden). Standard ist 1, wenn leer gelassen."],
  ["Failure",                        "Fehlschlag"],
  ["Critical Failure",               "Kritischer Fehlschlag"],
  ["No valid actor found.",          "Kein gültiger Akteur gefunden."],

  ["Damage Roll",                    "Schadenswurf"],
  ["Roll Formula:",                  "Würfelformel:"],
  ["Flavor Text:",                   "Beschreibungstext:"],
  ["e.g., 3d6 or 3d6x",             "z.B. 3d6 oder 3d6x"],
  ["e.g., Fire, Falling, Breaking Things, etc.",
                                     "z.B. Feuer, Sturz, Zerstörung, etc."],
  ["Roll Damage",                    "Schaden würfeln"],
  ["Please enter a valid damage roll formula.",
                                     "Bitte eine gültige Würfelformel eingeben."],
  ["No flavor specified",            "Kein Beschreibungstext angegeben"],
  ["Failed to execute damage roll. Check your input.",
                                     "Schadenswurf fehlgeschlagen. Eingabe prüfen."],

  ["Warrior's Gift",                 "Kriegersegen"],
  ["Combat Edges",                   "Kampftalente"],
  ["Grant Edges",                    "Talente gewähren"],
  ["No Combat Edges found in available compendiums.",
                                     "Keine Kampftalente in den verfügbaren Kompendien gefunden."],

  ["No tokens selected and no character assigned. Please select a token or assign a character.",
                                     "Kein Token ausgewählt."],

  ["Speak Aloud Message",            "Öffentliche Chat-Nachricht"],
  ["Whisper to all players rather than a select few.",
                                     "An ALLE Spieler flüstern (statt nur an ausgewählte)"],
  ["Players",                        "Spieler"],
  ["Whisper",                        "Flüstern"],

  ["Add Basic Actions to New Characters",
                                     "Standard-Aktionen bei neuen Charakteren hinzufügen"],
  ["Create basic actions such as Jump or Disarm on new characters",
                                     "Neue Charaktere erhalten die Standard-Aktionen wie 'Springen' oder 'Entwaffnen'"],
  ["Enable Chi",                     "Chi aktivieren"],
  ["Adds Chi as an additional stat (enable in Tweaks)",
                                     "Fügt 'Chi' als weiteren Wert hinzu (kann in den Charakter-Optionen aktiviert werden)"],

  // Taktiker-Talent (Aktionskarte): Dialog + Canvas-Meldungen (Strings aus index.js)
  ["No eligible combatants to offer cards to.",
                                     "Keine geeigneten Ziele, denen Karten angeboten werden können."],
  ["Tactician: must be used during combat.",
                                     "Das Taktiker-Talent kann nur während eines Kampfes verwendet werden."],
  ["Tactician — Offer Action Card(s)", "Taktiker — Aktionskarte(n) anbieten"],
  ["Drawn Action Card(s):",          "Gezogene Aktionskarte(n):"],
  ["Offer each card to a target in combat, or choose Discard.",
                                     "Biete jede Karte einem Ziel im Kampf an oder wähle „Ablegen“."],
  ["Offer Cards",                    "Karten anbieten"],
  ["Discard",                        "Ablegen"],
  ["Cancel",                         "Abbrechen"],
  // Tactician: weitere Canvas-Meldungen (Notifications) aus index.js
  ["Tactician offers created. Waiting for GM to apply.",
                                     "Taktiker-Angebote erstellt – warte auf Zuweisung durch den Spielleiter."],
  ["All Tactician cards discarded.", "Alle Taktiker-Karten abgelegt."],
  ["Tactician payload invalid.",     "Taktiker-Daten ungültig."],
  ["Only GMs can apply this request.", "Nur Spielleiter können diese Anfrage anwenden."],
  ["No active combat.",              "Kein aktiver Kampf."],
  ["Target combatant not found.",    "Ziel-Kampfteilnehmer nicht gefunden."],
  ["Tactician card applied by GM.",  "Taktiker-Karte vom Spielleiter zugewiesen."],
  ["Failed to apply Tactician card.", "Zuweisen der Taktiker-Karte fehlgeschlagen."],
  ["Request sent to GM to apply the card.",
                                     "Anfrage zum Zuweisen der Karte an den Spielleiter gesendet."],
  ["Failed to request GM to apply the Tactician card.",
                                     "Anfrage an den Spielleiter zum Zuweisen der Taktiker-Karte fehlgeschlagen."],

  // Die Großschreibung im Dialog macht nur CSS – im DOM steht "Search"/"Modules".
  // Die Schlüssel in Großbuchstaben weiter oben greifen deshalb nie.
  ["Search",                         "Suche"],
  ["Modules",                        "Module"],
  ["Confirm Actor Item Patch",       "Item-Abgleich bestätigen"],
  ["Items with a compendium source link are matched first. Name matching is only used as a fallback.",
                                     "Items mit Kompendium-Quellverweis werden zuerst zugeordnet; der Namensabgleich dient nur als Rückfalloption."],
  // Satz, den <strong>-Zahlen in Fragmente zerlegen; die Leerzeichen in den
  // Werten sind nötig, damit er zusammengesetzt richtig lautet.
  ["Patch owned items for",          "Items im Besitz von "],
  ["actor(s) using",                 " Akteur(en) anhand von "],
  ["compendium pack(s)?",            " Kompendium-Pack(s) abgleichen?"],
]);

const patcherTextEN = "Select actors whose items to patch by selecting the actors themselves or the folder that contains them. Then select the compendiums to use for patching their owned items.";
const patcherTextDE = "Wähle Akteure (einzeln oder per Ordner), deren Items auf den neuesten Kompendium-Stand gebracht werden sollen. Dann wähle die Kompendien aus, die zum Aktualisieren verwendet werden sollen.\nNach dem Bestätigen werden anhand der Item-IDs alle Namen, Beschreibungen, Effekte, Aktionen etc. auf Grundlage der ausgewählten Kompendien aktualisiert.";

// Kartenwerte des SWADE-Aktionsdecks, soweit sie nicht als Zahl stehen bleiben.
const cardValueNamesDE = { 11: 'Bube', 12: 'Dame', 13: 'König', 14: 'Ass' };

const dynamicDialogPatterns = [
  { regex: /^Boost\/Lower (.+) Trait$/,
    replace: (m) => `Eigenschaft erhöhen/senken: ${m[1]}` },
  { regex: /^Select the Combat Edges you want to grant with (.+)\.$/,
    replace: (m) => `Wähle die Kampftalente aus, die du mit ${m[1]} gewähren möchtest.` },
  // Tactician-Dialog: "Card 1", "Card 2:" usw. (Nummer variabel)
  { regex: /^Card (\d+):$/, replace: (m) => `Karte ${m[1]}:` },
  { regex: /^Card (\d+)$/,  replace: (m) => `Karte ${m[1]}` },
  // Kartenname: swade-core-rules setzt ihn als "<Wert> of <Farbe>" zusammen –
  // die Farbe kommt aus der Sprachdatei, das "of" steht englisch im Programmtext.
  // Deutsch: Farbe zuerst, Bildkarten ausgeschrieben. Der Name steht an zwei
  // Stellen desselben Fensters, deshalb Ersatz innerhalb des umgebenden Textes.
  { regex: /^(.*?)(\d{1,2}) of (Pik|Herz|Karo|Kreuz)(.*)$/,
    replace: (m) => `${m[1]}${m[3]} ${cardValueNamesDE[Number(m[2])] ?? m[2]}${m[4]}` },
];

function translateMacroText(text) {
  if (!text || typeof text !== 'string') return text;
  const trimmed = text.trim();

  if (trimmed === patcherTextEN) return patcherTextDE;

  const exact = macroDialogTranslations.get(trimmed);
  if (exact) return exact;

  for (const pattern of dynamicDialogPatterns) {
    const match = trimmed.match(pattern.regex);
    if (match) return pattern.replace(match);
  }

  return null;
}

function translateMacroDOM(element) {
  if (!element) return;

  const titleEl = element.querySelector?.('.window-title');
  if (titleEl) {
    const translated = translateMacroText(titleEl.textContent);
    if (translated) titleEl.textContent = translated;
  }

  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT, null);
  let node;
  while ((node = walker.nextNode())) {
    const translated = translateMacroText(node.textContent);
    if (translated) node.textContent = translated;
  }

  for (const el of element.querySelectorAll?.('label, legend, p, .hint') ?? []) {
    for (const child of el.childNodes) {
      if (child.nodeType === Node.TEXT_NODE) {
        const translated = translateMacroText(child.textContent);
        if (translated) child.textContent = translated;
      }
    }
  }

  for (const btn of element.querySelectorAll?.('button') ?? []) {
    const label = btn.querySelector('.label') || btn;
    for (const child of label.childNodes) {
      if (child.nodeType === Node.TEXT_NODE) {
        const translated = translateMacroText(child.textContent);
        if (translated) child.textContent = translated;
      }
    }
  }

  for (const input of element.querySelectorAll?.('input[placeholder], textarea[placeholder]') ?? []) {
    const translated = translateMacroText(input.placeholder);
    if (translated) input.placeholder = translated;
  }

  for (const opt of element.querySelectorAll?.('optgroup') ?? []) {
    const translated = translateMacroText(opt.label);
    if (translated) opt.label = translated;
  }

  for (const span of element.querySelectorAll?.('.button-label') ?? []) {
    for (const child of span.childNodes) {
      if (child.nodeType === Node.TEXT_NODE) {
        const translated = translateMacroText(child.textContent);
        if (translated) child.textContent = translated;
      }
    }
  }

  for (const opt of element.querySelectorAll?.('select option') ?? []) {
    const translated = translateMacroText(opt.textContent);
    if (!translated) continue;
    // Ohne value-Attribut übermittelt eine Option ihren Text; der englische
    // Wert muss dann erhalten bleiben.
    if (!opt.hasAttribute('value')) opt.value = opt.textContent;
    opt.textContent = translated;
  }
}

for (const hook of ['renderDialogV2', 'renderDialog']) {
  Hooks.on(hook, (app, html) => {
    if (!argaActive()) return;
    const el = html instanceof HTMLElement ? html : html[0] || html;
    translateMacroDOM(el);
    // Der deutsche Text ist länger; die Dialoge werden dadurch höher und der
    // Ausführen-Knopf rutscht aus dem Bild. Breiter ziehen und die Höhe neu
    // berechnen lassen.
    try {
      if (typeof app?.setPosition !== 'function') return;
      const root = (app.element instanceof HTMLElement) ? app.element : el;
      const title = root?.querySelector?.('.window-title')?.textContent?.trim();
      if (root?.classList?.contains('actor-item-patcher')) {
        app.setPosition({ width: 820, height: 'auto' });
      } else if (title === 'Item-Abgleich bestätigen' || title === 'Confirm Actor Item Patch') {
        app.setPosition({ width: 560, height: 'auto' });
      }
    } catch (e) {}
  });
}

// Makro-Dialoge aufs Sichtfenster deckeln: nur .dialog-content scrollt, die
// Knopfleiste .form-footer bleibt unten sichtbar. DialogV2-Aufbau:
// .window-content > form.dialog-form > (.dialog-content + footer.form-footer)
Hooks.once('ready', () => {
  if (!argaActive()) return;
  if (document.getElementById('arga-macro-dialog-scroll')) return;
  const style = document.createElement('style');
  style.id = 'arga-macro-dialog-scroll';
  style.textContent = [
    '.application.macro-dialog { max-height: 92vh; }',
    '.application.macro-dialog .window-content { display: flex; flex-direction: column; min-height: 0; overflow: hidden; }',
    '.application.macro-dialog .dialog-form { display: flex; flex-direction: column; flex: 1 1 auto; min-height: 0; }',
    '.application.macro-dialog .dialog-content { flex: 1 1 auto; min-height: 0; overflow-y: auto; }',
    '.application.macro-dialog .form-footer { flex: 0 0 auto; }',
  ].join('\n');
  document.head.appendChild(style);
});

const macroNotificationPatterns = [
  { regex: /^(.+) was healed of all wounds\.$/,
    replace: (m) => `${m[1]} wurde vollständig geheilt.` },
  { regex: /^(.+) healed of (\d+) wounds?\.$/,
    replace: (m) => `${m[1]} wurde um ${m[2]} Wunde${m[2] !== "1" ? "n" : ""} geheilt.` },
  { regex: /^(.+) healed of NaN wounds?\.$/,
    replace: (m) => `${m[1]}: Heilung fehlgeschlagen — bitte eine gültige Zahl eingeben.` },
  { regex: /validation errors.*wounds.*must be an integer/,
    replace: () => "Validierungsfehler: Wunden-Wert muss eine ganze Zahl sein." },
  { regex: /^(.+) is not a Character or NPC type\.$/,
    replace: (m) => `${m[1]} ist kein Charakter oder NSC.` },
  { regex: /^(.+) is incapacitated due to exceeding maximum wounds\.$/,
    replace: (m) => `${m[1]} ist 'Ausgeschaltet' (wegen Überschreitung der maximalen Wunden).` },
  { regex: /^Incapacitated effect data could not be found\.$/,
    replace: () => "Effektdaten für 'Ausgeschaltet' konnten nicht gefunden werden." },
  { regex: /^(.+) failed to roll Smarts\.$/,
    replace: (m) => `${m[1]} konnte keinen Verstand-Wurf ablegen.` },
  { regex: /^(Added|Removed) selected effects\.$/,
    replace: (m) => `Ausgewählte Effekte ${m[1] === "Added" ? "hinzugefügt" : "entfernt"}.` },
  { regex: /^(.+) has been granted the (.+) Edges\.$/,
    replace: (m) => `${m[1]} erhält als Talent(e): ${m[2]}.` },
  { regex: /^(.+)'s temporary Edges removed\.$/,
    replace: (m) => `Temporäre Talente von ${m[1]} entfernt.` },
  { regex: /^The selected actor has no weapons\.$/,
    replace: () => "Der ausgewählte Akteur hat keine Waffen." },
  { regex: /^Please select a single token first\.$/,
    replace: () => "Bitte zuerst einen einzelnen Token auswählen." },
  { regex: /^The selected token has no associated actor\.$/,
    replace: () => "Der ausgewählte Token hat keinen zugeordneten Akteur." },
  { regex: /^You may not create documents in the locked compendium "(.+)"\.$/,
    replace: (m) => `Du kannst keine Dokumente im gesperrten Kompendium „${m[1]}" erstellen.` },
  { regex: /^(.+) must be used during combat\.?$/,
    replace: (m) => `${m[1]} kann nur während eines Kampfes verwendet werden.` },
];

function translateMacroNotification(msg) {
  if (!msg || typeof msg !== 'string') return null;
  const trimmed = msg.trim();

  const exact = macroDialogTranslations.get(trimmed);
  if (exact) return exact;

  for (const pattern of macroNotificationPatterns) {
    const match = trimmed.match(pattern.regex);
    if (match) return pattern.replace(match);
  }
  return null;
}

Hooks.once('ready', () => {
  if (!argaActive()) return;

  const origInfo = ui.notifications.info.bind(ui.notifications);
  const origWarn = ui.notifications.warn.bind(ui.notifications);
  const origError = ui.notifications.error.bind(ui.notifications);

  ui.notifications.info = (msg, options) => {
    const translated = translateMacroNotification(msg);
    return origInfo(translated || msg, options);
  };
  ui.notifications.warn = (msg, options) => {
    const translated = translateMacroNotification(msg);
    return origWarn(translated || msg, options);
  };
  ui.notifications.error = (msg, options) => {
    const translated = translateMacroNotification(msg);
    return origError(translated || msg, options);
  };
});

// Babele übersetzt Name und Beschreibung eines Items, nicht aber seine
// ActiveEffects. Dieser Hook übersetzt sie beim Anlegen auf einem Akteur mit.
Hooks.on('preCreateItem', (item, data, options, userId) => {
  if (!argaActive()) return;

  // Nur Items, die auf einen Akteur importiert werden (Drag & Drop / Makro)
  if (!item.parent) return;

  const effects = data.effects;
  if (!effects?.length) return;

  const parentDesc = data.system?.description ?? item.system?.description ?? '';
  // Beschreibungen aus den Tabellen gelten für Items anderer Module nur
  // eingeschränkt, sonst stünde dort dauerhaft der Text des Grundregelwerks.
  const herkunft = argaItemHerkunft(item);

  let changed = false;
  const updatedEffects = effects.map(e => {
    const eff = foundry.utils.deepClone(e);
    const origName = eff.name;

    if (origName && effectTranslations[origName]) {
      eff.name = effectTranslations[origName];
      changed = true;
    }

    const descHtml = (eff._id && ANCESTRY_GRANT_EFFECT_IDS.has(eff._id) && parentDesc)
                   ? parentDesc
                   : (eff._id && AMBIGUOUS_EFFECT_IDS.has(eff._id))
                   ? (origName ? effectDescriptionsByName[origName] : null)
                   : (eff._id && effectDescriptionsByID[eff._id] && argaIdTrefferGilt(origName, herkunft))
                   ? effectDescriptionsByID[eff._id]
                   : (herkunft !== 'fremd' && origName && effectDescriptionsByName[origName])
                   ? effectDescriptionsByName[origName]
                   : null;
    if (descHtml) {
      eff.description = descHtml;
      changed = true;
    }

    return eff;
  });

  if (changed) {
    item.updateSource({ effects: updatedEffects });
  }
});

const _aquaPick = (item) => {
  if (!item?.parent || item.type !== 'ability') return null;
  const cs = item.system?.choiceSets;
  if (!Array.isArray(cs)) return null;
  const set = cs[0];
  if (!set || set.title !== 'Wähle die Art des Aquarianers:') return null;
  if (typeof set.choice !== 'number' || set.choice < 0) return null;
  const chosen = set.choices?.[set.choice];
  const nm = chosen?.mutation?.name;
  const desc = chosen?.mutation?.system?.description;
  if (typeof nm === 'string' && nm && typeof desc === 'string' && desc) return { name: nm, description: desc };
  return null;
};

Hooks.on('preCreateItem', (item) => {
  if (!argaActive()) return;
  const p = _aquaPick(item);
  if (p && (item.name !== p.name || item.system?.description !== p.description)) {
    item.updateSource({ name: p.name, 'system.description': p.description });
  }
});

// update-Hooks laufen auf jedem Client; schreiben darf nur der auslösende.
Hooks.on('updateItem', (item, changes, options, userId) => {
  if (!argaActive()) return;
  if (userId !== game.user?.id) return;
  if (!foundry.utils.hasProperty(changes, 'system.choiceSets')) return;
  const p = _aquaPick(item);
  if (p && (item.name !== p.name || item.system?.description !== p.description)) {
    item.update({ name: p.name, 'system.description': p.description });
  }
});

const macroEffectNameMap = new Map([
  ["Smite Modifiers",    "Waffenverbesserung"],
  ["Lethal Poison",      "Tödliches Gift"],
  ["Paralyzing Poison",  "Lähmendes Gift"],
  ["Knockout Poison",    "K.O.-Gift"],
  ["Warrior's Gift",     "Kriegersegen"],
  ["Perished",           "Gestorben"],
  ["Bleeding Out",       "Verblutend"],
  ["Rending",            "Zerfleischt"],
  // Rückfall, falls der Converter den erzeugten Effekt nicht erreicht
  ["Armor 1 (Ancestry)", "Panzerung 1 (Abstammung)"],
  ["Armor 2 (Ancestry)", "Panzerung 2 (Abstammung)"],
  ["Armor 3 (Ancestry)", "Panzerung 3 (Abstammung)"],
  ["Ancestry Toughness", "Robustheit (Abstammung)"],
  ["Flight Pace 6",      "Bewegungsweite (Fliegen) 6"],
  ["Flight Pace 12",     "Bewegungsweite (Fliegen) 12"],
  ["Flight Pace 24 Run 2d6", "Bewegungsweite (Fliegen) 24, Sprintwürfel 2W6"],
  ["Heritage",           "Erbe"],
]);

// Schlüssel ist der englische Original-Name (Identifikation vor Umbenennung).
const macroEffectDescriptions = new Map([
  ["Bleeding Out",
    "<p>Der verwundete Charakter liegt im Sterben und muss zu Beginn eines jeden Zugs eine Konstitutionsprobe ablegen. Bei einem Fehlschlag stirbt er. Bei einem Erfolg überlebt er, muss aber im nächsten Zug wieder würfeln (oder jede Minute, wenn er außerhalb des Kampfes ist). Bei einer Steigerung wird er stabilisiert und muss nicht mehr würfeln.</p>"
    + "<p>Andere Charaktere können die Blutung stoppen, indem sie eine <em>Heilenprobe</em> ablegen. Dies ist eine Aktion, und wenn sie erfolgreich ist, ist der Patient stabilisiert.</p>"
    + "<p>Die Macht <em>Heilung</em> kann Wunden ebenfalls stabilisieren, ebenso wie ein „natürlicher\" Heilungswurf von einem Wesen mit <em>Regeneration</em>.</p>"],
  ["Rending",
    "<p>Einige Kreaturen haben besonders brutale Klauen oder Waffen. Opfer, die von einem zerfleischenden Angriff <em>Angeschlagen</em> werden oder eine Wunde erleiden, bluten und müssen zu Beginn ihres nächsten Zuges als freie Aktion eine Konstitutionsprobe ablegen.</p>"
    + "<p>Ein Fehlschlag verursacht eine Wunde, und das Opfer muss im nächsten Zug eine weitere Konstitutionsprobe ablegen. Ein Erfolg bedeutet, dass das Opfer keine Wunde erleidet, aber dennoch im nächsten Zug eine Konstitutionsprobe ablegen muss. Eine Steigerung beendet die Blutung, und keine weiteren Würfe sind wegen dieses Angriffs nötig.</p>"
    + "<p>Eine erfolgreiche Probe mit <em>Heilen</em> oder der Macht <em>Heilung</em> stillt die Blutung ebenfalls.</p>"],
  ["Armor 1 (Ancestry)", "<p>Die Spezies hat eine dicke Haut oder ist mit festem Material wie Schuppen oder sogar Fels bedeckt. Dies gewährt für jedes Mal, welches du diese Eigenschaft auswählst, +2 @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor02gear00.JournalEntryPage.02armor000000000]{Panzerung}.</p>"],
  ["Armor 2 (Ancestry)", "<p>Die Spezies hat eine dicke Haut oder ist mit festem Material wie Schuppen oder sogar Fels bedeckt. Dies gewährt für jedes Mal, welches du diese Eigenschaft auswählst, +2 @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor02gear00.JournalEntryPage.02armor000000000]{Panzerung}.</p>"],
  ["Armor 3 (Ancestry)", "<p>Die Spezies hat eine dicke Haut oder ist mit festem Material wie Schuppen oder sogar Fels bedeckt. Dies gewährt für jedes Mal, welches du diese Eigenschaft auswählst, +2 @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor02gear00.JournalEntryPage.02armor000000000]{Panzerung}.</p>"],
  ["Heritage", "<p>Halbelfen könnten die Anmut ihres elfischen Elternteils oder die Anpassungsfähigkeit ihrer menschlichen Vorfahren erhalten. Ein Halbelf kann entweder mit einem freien Anfänger-@UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01edges000000000]{Talent} seiner Wahl oder einem W6 anstelle eines W4 in @UUID[Compendium.swade-core-rules.swade-rules.JournalEntry.swadecor01charac.JournalEntryPage.01traits00000000]{Geschicklichkeit} beginnen (was auch sein Maximum für Geschicklichkeit auf W12+1 anhebt).</p>"],
]);

const macroEffectNamePatterns = [
  { regex: /^Boost (.+)$/, replace: (m) => `Eigenschaft erhöhen: ${m[1]}` },
  { regex: /^Lower (.+)$/, replace: (m) => `Eigenschaft senken: ${m[1]}` },
];

// Hier den generischen armorDesc NICHT setzen, wenn der Effekt bereits eine
// abstammungsspezifische Beschreibung trägt.
const ANCESTRY_ARMOR_EFFECT_NAMES = new Set([
  "Armor 1 (Ancestry)",
  "Armor 2 (Ancestry)",
  "Armor 3 (Ancestry)",
]);

Hooks.on('preCreateActiveEffect', (effect) => {
  if (!argaActive()) return;

  const name = effect.name;
  if (!name) return;

  const updates = {};

  const exact = macroEffectNameMap.get(name);
  if (exact) {
    updates.name = exact;
  } else {
    for (const p of macroEffectNamePatterns) {
      const match = name.match(p.regex);
      if (match) {
        updates.name = p.replace(match);
        break;
      }
    }
  }

  const descDE = macroEffectDescriptions.get(name);
  if (descDE && !(ANCESTRY_ARMOR_EFFECT_NAMES.has(name) && effect.description)) {
    updates.description = descDE;
  }

  if (Object.keys(updates).length) {
    effect.updateSource(updates);
  }
});

const macroChatPatterns = [
  // Nur sichtbarer Text; Knopf-Klasse und data-payload bleiben unverändert,
  // sonst funktioniert "Karte zuweisen" nicht mehr.
  { regex: /^<p><strong>Tactician<\/strong> — (.+?) discards (.+?)\.<\/p>$/,
    replace: (m) => `<p><strong>Taktiker</strong> — ${m[1]} legt ${m[2]} ab.</p>` },
  { regex: /^<p><strong>Tactician Offer<\/strong> — (.+?) offers (.+?) to (.+?)\.<\/p>\n<p><em>GM:<\/em> click <strong>Apply Card<\/strong> to assign this card to (.+?)\.<\/p>\n<button class="swade-tactician-apply" data-payload="([^"]*)">Apply Card \(GM\)<\/button>$/,
    replace: (m) => `<p><strong>Taktiker-Angebot</strong> — ${m[1]} bietet ${m[3]} die Karte ${m[2]} an.</p>\n<p><em>SL:</em> Klicke auf <strong>Karte zuweisen</strong>, um ${m[4]} diese Karte zuzuweisen.</p>\n<button class="swade-tactician-apply" data-payload="${m[5]}">Karte zuweisen (SL)</button>` },
  { regex: /^<p><strong>Tactician<\/strong>: (.+?) gives (.+?) to (.+?)\.<\/p>$/,
    replace: (m) => `<p><strong>Taktiker</strong>: ${m[1]} gibt ${m[2]} an ${m[3]}.</p>` },
  { regex: /^<p>(.+?) accepts a Tactician card offer\.<\/p><button class="swade-tactician-apply" data-payload="([^"]*)">Apply Card \(GM\)<\/button>$/,
    replace: (m) => `<p>${m[1]} nimmt ein Taktiker-Kartenangebot an.</p><button class="swade-tactician-apply" data-payload="${m[2]}">Karte zuweisen (SL)</button>` },
  { regex: /^<p>(.+?) declines the Tactician card offer\.<\/p>$/,
    replace: (m) => `<p>${m[1]} lehnt das Taktiker-Kartenangebot ab.</p>` },
  { regex: /^(.+) gains temporary proficiency in (.+) \(d(\d+)\)\.$/,
    replace: (m) => `${m[1]} erhält die temporäre Fertigkeit ${m[2]} (W${m[3]}).` },
  { regex: /^(.+) must try again after additional study or effort\.$/,
    replace: (m) => `${m[1]} muss noch etwas üben oder weitere Studien betreiben (und kann es danach erneut versuchen).` },
  { regex: /^(.+) loses their temporary proficiency with (.+)\.$/,
    replace: (m) => `${m[1]} verliert die temporäre Fertigkeit ${m[2]}.` },
  { regex: /^(.+) has been granted the (.+) Edges\.$/,
    replace: (m) => `${m[1]} erhält als Talent(e): ${m[2]}.` },
  { regex: /^(.+)'s temporary Edges removed\.$/,
    replace: (m) => `Temporäre Talente von ${m[1]} entfernt.` },
  { regex: /^(.+) has perished from (.+)$/,
    replace: (m) => `${m[1]} ist an ${m[2]} gestorben` },
  { regex: /^(.+) is Distracted, Stunned, takes (\d+) Wound\(s\), and will perish from the lethal poison in (\d+) rounds\.$/,
    replace: (m) => `${m[1]} ist Abgelenkt, Betäubt, erhält ${m[2]} Wunde(n) und wird in ${m[3]} Runden an dem tödlichen Gift sterben.` },
  { regex: /^(.+) is Distracted and suffers (Fatigue|Exhaustion) from the mild poison\.$/,
    replace: (m) => `${m[1]} ist durch das leichte Gift Abgelenkt und ${m[2] === "Fatigue" ? "Erschöpft" : "Entkräftet"}.` },
  { regex: /^(.+) is Distracted, Stunned, and cannot attempt to recover from being Stunned for (\d+) rounds\.$/,
    replace: (m) => `${m[1]} ist Abgelenkt, Betäubt und kann ${m[2]} Runden lang nicht versuchen, sich vom Zustand der Betäubung zu erholen.` },
  { regex: /^(.+) is Distracted, Stunned, and may attempt to recover from paralysis on their next turn\.$/,
    replace: (m) => `${m[1]} ist Abgelenkt und Betäubt (gelähmt), kann aber in der nächsten Runde versuchen, sich von der Lähmung (dem Zustand der Betäubung) zu erholen.` },
  { regex: /^(.+) is Distracted, Incapacitated, and Unconscious for (\d+) hours\.$/,
    replace: (m) => `${m[1]} ist Abgelenkt, Ausgeschaltet und bewusstlos für ${m[2]} Stunden.` },
];

Hooks.on('preCreateChatMessage', (msg) => {
  if (!argaActive()) return;

  const content = msg.content;
  if (!content || typeof content !== 'string') return;
  const trimmed = content.trim();

  for (const p of macroChatPatterns) {
    const match = trimmed.match(p.regex);
    if (match) {
      msg.updateSource({ content: p.replace(match) });
      return;
    }
  }
});

// Das SWADE-System mischt bei der Effektdauer englische und deutsche Begriffe.
Hooks.once('ready', () => {
  if (!argaActive()) return;

  const roundsObserver = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node.nodeType !== Node.ELEMENT_NODE) continue;
        const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT, null);
        let textNode;
        while ((textNode = walker.nextNode())) {
          const text = textNode.textContent;
          if (!text) continue;
          if (/\d+\s+Rounds?\s+(Verbleibend|Remaining)/i.test(text)) {
            textNode.textContent = text
              .replace(/(\d+)\s+Rounds\s+(Verbleibend|Remaining)/gi, '$1 Runden verbleibend')
              .replace(/(\d+)\s+Round\s+(Verbleibend|Remaining)/gi, '$1 Runde verbleibend');
          }
        }
      }
    }
  });
  roundsObserver.observe(document.body, { childList: true, subtree: true });
});

Hooks.once('ready', () => {
  if (!argaActive()) return;

  const expiryLabels = new Map([
    ['', 'Effekt endet nicht'],
    ['turnStart', 'Zugbeginn (nächster Zug)'],
    ['turnStartPrompt', 'Zugbeginn (mit Nachfrage)'],
    ['turnEnd', 'Zugende (nächster Zug)'],
    ['turnEndPrompt', 'Zugende (mit Nachfrage)'],
  ]);

  const localizeExpiry = (root) => {
    const selects = root.matches?.('select[name="duration.expiry"]')
      ? [root]
      : root.querySelectorAll?.('select[name="duration.expiry"]') ?? [];
    for (const sel of selects) {
      for (const opt of sel.options) {
        const de = expiryLabels.get(opt.value);
        if (de && opt.textContent !== de) opt.textContent = de;
      }
      const label = sel.closest('.form-group')?.querySelector('label');
      if (label && label.textContent.trim() === 'Expiration Behavior') {
        label.textContent = 'Effekt-Ende';
      }
    }
  };

  const expiryObserver = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node.nodeType !== Node.ELEMENT_NODE) continue;
        localizeExpiry(node);
      }
    }
  });
  expiryObserver.observe(document.body, { childList: true, subtree: true });
});

Hooks.once('ready', () => {
  if (!argaActive()) return;

  const attrNames = new Map([
    ['Agility', 'Geschick'],
    ['Smarts', 'Verstand'],
    ['Spirit', 'Willenskraft'],
    ['Strength', 'Stärke'],
    ['Vigor', 'Konstitution'],
  ]);

  const localizeWizard = (win) => {
    const title = win.querySelector('.window-title');
    if (title && title.textContent.trim() === 'A.E.G.I.S.') {
      title.textContent = 'Assistent für aktive Effekte';
    }
    const heading = win.querySelector('.main-grid h2.underline');
    if (heading && /Active\s*Effect\s*Guided/i.test(heading.textContent)) {
      heading.replaceChildren();
      const icon = document.createElement('i');
      icon.className = 'fa-solid fa-shield-quartered';
      heading.append(icon, ' Assistent für aktive Effekte');
    }
    for (const label of win.querySelectorAll('.changes-list .change .label')) {
      const m = label.textContent.match(/^(\S+)(\s[\s\S]*)?$/);
      if (m && attrNames.has(m[1])) {
        label.textContent = attrNames.get(m[1]) + (m[2] ?? '');
      }
    }
  };

  const wizardObserver = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node.nodeType !== Node.ELEMENT_NODE) continue;
        if (node.matches?.('.active-effect-wizard')) {
          localizeWizard(node);
        } else {
          node.querySelectorAll?.('.active-effect-wizard').forEach(localizeWizard);
          const w = node.closest?.('.active-effect-wizard');
          if (w) localizeWizard(w);
        }
      }
    }
  });
  wizardObserver.observe(document.body, { childList: true, subtree: true });
});

Hooks.once('ready', () => {
  if (!argaActive()) return;

  const localizeCurrency = (root) => {
    if (!root || root.nodeType !== Node.ELEMENT_NODE) return;
    const apply = (el) => {
      if (!el || el.textContent.trim() !== 'Currency') return;
      let replaced = false;
      for (const child of el.childNodes) {
        if (child.nodeType === Node.TEXT_NODE && child.textContent.includes('Currency')) {
          child.textContent = child.textContent.replace('Currency', 'Währung');
          replaced = true;
        }
      }
      if (!replaced) el.textContent = 'Währung';
    };
    const sel = 'label[for$="-currency"], label[for*="currency" i]';
    if (root.matches?.(sel)) apply(root);
    root.querySelectorAll?.(sel).forEach(apply);
    if (root.matches?.('label, span') && root.textContent.trim() === 'Currency') apply(root);
    root.querySelectorAll?.('label, span').forEach((el) => {
      if (el.textContent.trim() === 'Currency') apply(el);
    });
  };

  const toEl = (x) => (x instanceof HTMLElement) ? x : (x && x[0] instanceof HTMLElement ? x[0] : null);

  localizeCurrency(document.body);

  for (const hook of ['renderActorSheet', 'renderApplicationV2']) {
    Hooks.on(hook, (app, html) => {
      const el = toEl(html) || toEl(app?.element);
      if (el) localizeCurrency(el);
    });
  }

  const currencyObserver = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node.nodeType !== Node.ELEMENT_NODE) continue;
        localizeCurrency(node);
      }
    }
  });
  currencyObserver.observe(document.body, { childList: true, subtree: true });
});

Hooks.on('renderApplicationV2', (app, element) => {
  if (!argaActive()) return;
  const root = (element instanceof HTMLElement) ? element : app?.element;
  if (!(root instanceof HTMLElement) || !root.classList.contains('choice-dialog')) return;
  const title = root.querySelector('.window-title');
  if (title && title.textContent.trim() === 'SWADE ChoiceDialog') {
    title.textContent = 'SWADE Auswahldialog';
  }
});

// RollTable-Titel werden in einer Versalien-Schrift ohne ß-Glyphe gesetzt.
// Nur die Anzeige wird auf "ss" geändert, der gespeicherte Name bleibt.
Hooks.on('renderApplicationV2', (app, element) => {
  if (!argaActive()) return;
  if (((app?.document ?? app?.object)?.documentName) !== 'RollTable') return;
  const root = (element instanceof HTMLElement) ? element : app?.element;
  if (!(root instanceof HTMLElement)) return;
  const h1 = root.querySelector('.sheet-header h1');
  if (!h1) return;
  for (const node of h1.childNodes) {
    if (node.nodeType === 3 && node.nodeValue.includes('\u00df')) {
      node.nodeValue = node.nodeValue.replace(/\u00df/g, 'ss');
    }
  }
});

// Das Suchfeld der SWADE-Inhaltsübersicht filtert gegen die englischen
// Originalnamen – "Regeln" findet nichts, "rules" schon. Die native Suche wird
// gekappt (Klon entfernt direkte Listener, stopPropagation die delegierten) und
// durch einen Filter über den sichtbaren deutschen Text ersetzt.

function argaTocNormalize(s) {
  return (s ?? '')
    .toLocaleLowerCase('de')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ß/g, 'ss');
}

Hooks.on('renderCompendiumTOC', (app, html) => {
  if (!argaActive()) return;

  const root = html instanceof HTMLElement ? html
             : html?.[0] instanceof HTMLElement ? html[0]
             : app?.element instanceof HTMLElement ? app.element
             : null;
  if (!root) return;

  // Nur die seitenbasierte Regel-Übersicht; andere Kompendien haben diese
  // Struktur nicht und behalten ihre native Suche.
  if (!root.querySelector('li.page')) return;

  const input = root.querySelector('input[type="search"][name="search"]');
  if (!input || input.dataset.argaSearch) return;

  const fresh = input.cloneNode(true);
  fresh.dataset.argaSearch = '1';
  fresh.placeholder = 'Suchen';
  input.replaceWith(fresh);

  // Der Modus-Umschalter würde den Ersatz-Filter überschreiben.
  root.querySelector('.toggle-search-mode')?.style.setProperty('display', 'none');

  const runFilter = () => {
    const q = argaTocNormalize(fresh.value.trim());
    for (const li of root.querySelectorAll('li.page')) {
      const name = li.querySelector('a.name')?.textContent ?? li.textContent;
      const treffer = !q || argaTocNormalize(name).includes(q);
      li.style.display = treffer ? 'flex' : 'none';
    }
  };

  const onInput = (e) => { e.stopPropagation(); runFilter(); };
  fresh.addEventListener('input', onInput);
  for (const ev of ['keydown', 'keyup', 'change', 'search']) {
    fresh.addEventListener(ev, (e) => e.stopPropagation());
  }

  runFilter();
});

// Dasselbe für Item- und Akteur-Kompendien, die SWADE ebenfalls als
// CompendiumTOC öffnet (Variante li.toc-entry statt li.page).
Hooks.on('renderCompendiumTOC', (app, html) => {
  if (!argaActive()) return;

  const root = html instanceof HTMLElement ? html
             : html?.[0] instanceof HTMLElement ? html[0]
             : app?.element instanceof HTMLElement ? app.element
             : null;
  if (!root) return;

  // Die seitenbasierte Regel-Übersicht behandelt der Block oben.
  if (root.querySelector('li.page')) return;
  if (!root.querySelector('li.toc-entry')) return;

  const input = root.querySelector('input[type="search"][name="search"]');
  if (!input || input.dataset.argaSearch) return;

  const fresh = input.cloneNode(true);
  fresh.dataset.argaSearch = '1';
  fresh.placeholder = 'Suchen';
  input.replaceWith(fresh);

  root.querySelector('.toggle-search-mode')?.style.setProperty('display', 'none');

  // Akteur-Kompendien haben zusätzlich eine Kategorie-Auswahl. Ihr nativer
  // Filter läse das Suchfeld wieder mit den englischen Namen; sie wird deshalb
  // ebenfalls ersetzt und hier mitberücksichtigt (Vergleich wie im System über
  // system.category des Index).
  const kategorieAlt = root.querySelector('select[name="category"]');
  let kategorie = null;
  if (kategorieAlt) {
    kategorie = kategorieAlt.cloneNode(true);
    kategorieAlt.replaceWith(kategorie);
    // Die Auswahl stammt aus dem Index, den Babele nicht übersetzt. Nur die
    // Beschriftung wird deutsch; der Wert bleibt englisch, weil er mit dem
    // Index verglichen wird.
    for (const opt of kategorie.options) {
      const de = converters.vehicleCategory(opt.value);
      if (de) opt.textContent = de;
    }
    // Nach deutscher Beschriftung sortieren; die leere Auswahl bleibt oben.
    const gewaehlt = kategorie.value;
    const sortiert = [...kategorie.options].sort((a, b) =>
      (a.value === '' ? -1 : b.value === '' ? 1 : a.textContent.localeCompare(b.textContent, 'de')));
    kategorie.replaceChildren(...sortiert);
    kategorie.value = gewaehlt;
  }
  let kategorieVon = null;
  const kategorienLaden = async () => {
    if (kategorieVon) return;
    const index = await app?.collection?.getIndex?.({ fields: ['system.category'] });
    kategorieVon = new Map([...(index ?? [])].map((e) => [e._id, e.system?.category ?? '']));
  };

  const runFilter = () => {
    const q = argaTocNormalize(fresh.value.trim());
    const kat = kategorie?.value ?? '';
    if (kat && !kategorieVon) {
      kategorienLaden().then(runFilter).catch(() => {});
      return;
    }
    for (const li of root.querySelectorAll('li.toc-entry')) {
      const name = li.querySelector('a.name')?.textContent ?? li.textContent;
      const passtKat = !kat || kategorieVon.get(li.dataset.entryId) === kat;
      const treffer = passtKat && (!q || argaTocNormalize(name).includes(q));
      li.style.display = treffer ? 'flex' : 'none';
    }
  };
  kategorie?.addEventListener('change', (e) => { e.stopPropagation(); runFilter(); });

  const onInput = (e) => { e.stopPropagation(); runFilter(); };
  fresh.addEventListener('input', onInput);
  for (const ev of ['keydown', 'keyup', 'change', 'search']) {
    fresh.addEventListener(ev, (e) => e.stopPropagation());
  }

  runFilter();
});

const ARGA_SCR_BANNER_DIR = 'modules/swade-core-rules/assets/art/banners';
const ARGA_OWN_BANNER_20 = 'modules/argas-swade-translation-german/assets/banners/banner_20.webp';

function argaResortSwadeBanners(root) {
  const rows = root.querySelectorAll('li[data-pack^="swade-core-rules."], li[data-pack="argas-swade-translation-german.makros"]');
  let pos = 0;
  for (const row of rows) {
    const img = row.querySelector('img.compendium-banner');
    if (!img) continue;
    pos += 1;
    if (pos > 20) break;
    const src = pos === 20
      ? ARGA_OWN_BANNER_20
      : `${ARGA_SCR_BANNER_DIR}/banner_${String(pos).padStart(2, '0')}.webp`;
    if (img.getAttribute('src') !== src) {
      img.setAttribute('src', src);
    }
  }
}

// Die deutsche Reihenfolge gilt nur, wenn die Ebene der Zeile auf
// „alphabetisch" steht; bei manueller Sortierung bleibt die gezogene
// Reihenfolge stehen.
function argaSortsAlphabetically(row) {
  const folderId = row.closest('li.folder[data-folder-id]')?.dataset?.folderId;
  if (folderId) {
    const folder = game.folders?.get(folderId);
    if (folder) return folder.sorting === 'a';
  }
  try { return game.packs?.sortingMode === 'a'; } catch (e) { return false; }
}

// Der Kompendium-Ordner des Originals steht ab Werk auf „manuell". Er wird
// einmalig auf „alphabetisch" gestellt; der Merker ist eine Welteinstellung,
// damit eine spätere Umstellung durch den Nutzer bestehen bleibt. Ordner darf
// nur der SL ändern.
async function argaVoreinstellungOrdnerSortierung() {
  try {
    if (!game.user?.isGM) return;
    if (game.settings.get(MODULE_ID, 'ordnerSortierungVoreingestellt') === true) return;
    const folder = game.packs?.get(ARGA_RULES_PACK)?.folder;
    if (folder && folder.sorting !== 'a') await folder.update({ sorting: 'a' });
    await game.settings.set(MODULE_ID, 'ordnerSortierungVoreingestellt', true);
    ui.compendium?.render();
  } catch (e) {
    console.warn(`${MODULE_ID} | Ordner-Sortierung konnte nicht voreingestellt werden`, e);
  }
}

Hooks.once('ready', () => {
  if (!argaActive()) return;
  argaVoreinstellungOrdnerSortierung();
});

function argaSortSwadeDirectory(root) {
  const collator = new Intl.Collator(game.i18n.lang);
  const titleOf = (li) => {
    const el = li.querySelector('.compendium-name, .entry-name, .document-name, h3, h4, a');
    return (el?.textContent ?? '').trim();
  };
  const targets = root.querySelectorAll('li[data-pack^="swade-core-rules."], li[data-pack="argas-swade-translation-german.makros"]');
  if (targets.length < 2) return;
  const byParent = new Map();
  for (const li of targets) {
    const parent = li.parentElement;
    if (!parent) continue;
    if (!byParent.has(parent)) byParent.set(parent, []);
    byParent.get(parent).push(li);
  }
  for (const [parent, items] of byParent) {
    if (items.length < 2) continue;
    if (!argaSortsAlphabetically(items[0])) continue;
    if (items.some((li) => !titleOf(li))) continue;
    const sorted = items.slice().sort((a, b) => collator.compare(titleOf(a), titleOf(b)));
    if (items.every((li, i) => li === sorted[i])) continue;
    const anchor = items[0].previousSibling;
    for (const li of items) li.remove();
    const ref = anchor ? anchor.nextSibling : parent.firstChild;
    for (const li of sorted) parent.insertBefore(li, ref);
  }
}

// „Regeln" immer an den Anfang, alphabetisch stuende das Pack unter „R" mitten
// in der Liste. Nur <li>-Umordnung im Sidebar-DOM; die Banner werden danach neu
// vergeben, damit das Motiv von oben nach unten aufgeht.
const ARGA_RULES_PACK = 'swade-core-rules.swade-rules';

function argaMoveRulesFirst(root) {
  for (const rules of root.querySelectorAll(`li[data-pack="${ARGA_RULES_PACK}"]`)) {
    const parent = rules.parentElement;
    if (!parent || !argaSortsAlphabetically(rules)) continue;
    // Nur innerhalb der eigenen Gruppe, Packs anderer Module bleiben stehen.
    const sibs = Array.from(parent.children).filter(
      (li) => li.matches?.('li[data-pack^="swade-core-rules."], li[data-pack="argas-swade-translation-german.makros"]')
    );
    const first = sibs[0];
    if (first && first !== rules) parent.insertBefore(rules, first);
  }
}

// Bei nicht deutscher Anzeigesprache bleibt die Reihenfolge Foundry überlassen
// (alphabetisch nach englischem Namen, „Rules" nicht vorn). Nur das eigene
// Makro-Pack rückt hinter die Packs des Originals, weil es sonst ohne Banner
// mitten im Motiv stünde. Die Banner werden danach nach Position vergeben: das
// Original nummeriert sie nach Pack-Kennung, nicht nach angezeigtem Namen
// („Ancestries" = swade-races trägt Banner 12).
function argaEigenesPackAnsEnde(root) {
  const eigenes = root.querySelector(`li[data-pack="${MODULE_ID}.makros"]`);
  const parent = eigenes?.parentElement;
  if (!parent || !argaSortsAlphabetically(eigenes)) return;
  const originale = Array.from(parent.children).filter((li) => li.matches?.('li[data-pack^="swade-core-rules."]'));
  const letztes = originale[originale.length - 1];
  if (!letztes || letztes.nextSibling === eigenes) return;
  parent.insertBefore(eigenes, letztes.nextSibling);
}

function argaHideMacroPack(root) {
  let hide = argaModuleDisabled();
  if (!hide) {
    try { hide = game.settings.get(MODULE_ID, 'hideMacroPack') === true; } catch (e) {}
  }
  if (!hide) return;
  root.querySelector(`li[data-pack="${MODULE_ID}.makros"]`)?.remove();
}

Hooks.on('renderCompendiumDirectory', (app, html) => {
  const root = html instanceof HTMLElement ? html
             : html?.[0] instanceof HTMLElement ? html[0]
             : app?.element instanceof HTMLElement ? app.element
             : null;
  if (!root) return;
  argaHideMacroPack(root);
  if (argaModuleDisabled()) return;
  // Deutsche Reihenfolge und „Regeln" vorn nur bei deutscher Anzeige.
  if (game.settings.get('core', 'language') !== 'de') {
    argaEigenesPackAnsEnde(root);
    argaResortSwadeBanners(root);
    return;
  }
  argaSortSwadeDirectory(root);       // erst alphabetisch nach deutschem Namen …
  argaMoveRulesFirst(root);           // … dann „Regeln" an den Anfang …
  argaResortSwadeBanners(root);       // … dann die Banner auf die neuen Positionen
});

// styles/swade-fixes.css nennt das Initiative-Symbol mit festem Pfad ab der
// Server-Wurzel. Läuft Foundry unter einem Adress-Präfix (routePrefix), stimmt
// dieser Pfad nicht; dann wird dieselbe Regel mit dem Pfad samt Präfix
// nachgereicht. Ohne Präfix bleibt es bei der CSS-Datei.
function argaInitiativeSymbolRegel() {
  const fest = '/systems/swade/assets/ui/card-hand-gradient.svg';
  const pfad = foundry.utils.getRoute(fest.slice(1));
  if (pfad === fest) return null;
  return '.combat-sidebar.swade li.combatant .token-initiative .roll,'
    + '.combat-sidebar.swade li.combatant-group .token-initiative .roll'
    + `{--initiative-icon-hover:url('${pfad}');}`;
}

Hooks.once('setup', () => {
  try {
    const regel = argaInitiativeSymbolRegel();
    if (!regel || document.getElementById('arga-initiative-symbol')) return;
    const styleEl = document.createElement('style');
    styleEl.id = 'arga-initiative-symbol';
    styleEl.textContent = regel;
    document.head.appendChild(styleEl);
  } catch (e) {
    console.warn(`${MODULE_ID} | Pfad des Initiative-Symbols konnte nicht angepasst werden`, e);
  }
});

Hooks.once('i18nInit', () => {
  if (!argaActive()) return;
  const value = 'UUID eingeben oder {type} hineinziehen';
  const t = game.i18n.translations;
  foundry.utils.setProperty(t, 'HTMLDocumentTagsElement.PLACEHOLDER', value);
  if (Object.prototype.hasOwnProperty.call(t, 'HTMLDocumentTagsElement.PLACEHOLDER')) {
    t['HTMLDocumentTagsElement.PLACEHOLDER'] = value;
  }
});

const ARGA_WIN_RESTORE_KEY = 'argas-swade-translation-german.windows';

async function argaRestoreWindows(list) {
  for (const entry of list) {
    try {
      let app = null;
      if (entry.uuid) {
        const doc = await fromUuid(entry.uuid);
        // Einzelne Journal-Seiten nie öffnen: sonst schreibt die deutsche
        // Übersetzung ins gesperrte Basis-Kompendium zurück.
        if (doc?.documentName === "JournalEntryPage") continue;
        const sheet = doc?.sheet;
        if (!sheet) continue;
        const opts = entry.pageId ? { pageId: entry.pageId } : {};
        if (sheet instanceof foundry.applications.api.ApplicationV2) {
          // Position als Render-Option uebergeben: Fenster mit mehrstufigem
          // Render bestimmen ihre Lage beim Oeffnen selbst, nachtraegliches
          // Verschieben verpufft dort.
          const renderOpts = { force: true, ...opts };
          if (entry.pos && Object.keys(entry.pos).length) renderOpts.position = entry.pos;
          await sheet.render(renderOpts);
        } else {
          await sheet.render(true, opts);
        }
        app = sheet;
      } else if (entry.pack) {
        const pack = game.packs.get(entry.pack);
        if (!pack) continue;
        // Wie beim Journal: Position als Render-Option, sonst verpufft sie.
        const packOpts = {};
        if (entry.pos && Object.keys(entry.pos).length) packOpts.position = entry.pos;
        await pack.render(true, packOpts);
        app = [...foundry.applications.instances.values()].find((a) => a.collection === pack)
           ?? Object.values(ui.windows).find((w) => w.collection === pack)
           ?? null;
        if (!app) continue;
      } else {
        continue;
      }
      if (entry.pos && Object.keys(entry.pos).length) app.setPosition(entry.pos);
      if (entry.min) await app.minimize();
    } catch (e) {}
  }
}

function argaApplySidebar(expanded) {
  if (typeof expanded !== 'boolean') return;
  try {
    const sb = ui.sidebar;
    if (!sb) return;
    const isExpanded = typeof sb.expanded === 'boolean' ? sb.expanded
                     : typeof sb._collapsed === 'boolean' ? !sb._collapsed
                     : null;
    if (isExpanded === expanded) return;
    if (expanded) {
      if (typeof sb.expand === 'function') sb.expand();
      else if (typeof sb.toggleExpanded === 'function') sb.toggleExpanded(true);
    } else {
      if (typeof sb.collapse === 'function') sb.collapse();
      else if (typeof sb.toggleExpanded === 'function') sb.toggleExpanded(false);
    }
  } catch (e) {}
}

function argaApplySidebarTab(tab) {
  if (!tab) return;
  try {
    const sb = ui.sidebar;
    if (!sb) return;
    if (typeof sb.changeTab === 'function') sb.changeTab(tab, 'primary');
    else if (typeof sb.activateTab === 'function') sb.activateTab(tab);
  } catch (e) {}
}

Hooks.once('ready', () => {
  let raw = null;
  try { raw = sessionStorage.getItem(ARGA_WIN_RESTORE_KEY); } catch (e) { return; }
  if (!raw) return;
  try { sessionStorage.removeItem(ARGA_WIN_RESTORE_KEY); } catch (e) {}
  let data = null;
  try { data = JSON.parse(raw); } catch (e) { return; }
  const windows = Array.isArray(data) ? data
                : Array.isArray(data?.windows) ? data.windows : [];
  const sidebarExpanded = Array.isArray(data) ? undefined : data?.sidebarExpanded;
  const sidebarTab = Array.isArray(data) ? undefined : data?.sidebarTab;
  if (!windows.length && typeof sidebarExpanded !== 'boolean' && !sidebarTab) return;
  setTimeout(() => {
    argaApplySidebarTab(sidebarTab);
    argaApplySidebar(sidebarExpanded);
    if (windows.length) argaRestoreWindows(windows);
  }, 500);
});

Hooks.once('init', () => {
  argaRegisterSettings();
});

// Verhindert ein zweites Begruessungsfenster, solange eines offen ist.
let argaWelcomeOpen = false;

function argaModulVersion() {
  try { return String(game.modules.get(MODULE_ID)?.version ?? ''); } catch (e) { return ''; }
}

// Das Ausblenden gilt nur für die Modulversion, bei der es gesetzt wurde. Bei
// jeder anderen Version wird der Haken zurückgenommen, damit die
// Moduleinstellung den Zustand zeigt.
function argaWelcomeAusgeblendet() {
  if (game.settings.get(MODULE_ID, 'welcomeDismissed') !== true) return false;
  if (game.settings.get(MODULE_ID, 'welcomeDismissedVersion') === argaModulVersion()) return true;
  game.settings.set(MODULE_ID, 'welcomeDismissed', false);
  return false;
}

// Benny-Animationen beim Schließen des Begrüßungsfensters (Klassen
// `arga-benny-…` in swade-fixes.css); jedes Schließen nimmt die nächste der
// Reihe. dauer: Laufzeit in Millisekunden, danach werden die Elemente entfernt;
// anzahl: Zahl der Bennys (Vorgabe 1). Ein einzelner Benny nimmt bei jedem
// Auftritt das nächste der sechs Bilder des Originalmoduls, mehrere zeigen
// sie nebeneinander.
const ARGA_WELCOME_BENNYS = [
  { klasse: 'arga-benny-anflug', dauer: 2050 },
  { klasse: 'arga-benny-schneller', dauer: 1700 },
  { klasse: 'arga-benny-regen', dauer: 2600, anzahl: 14 },
];

// Startet den Benny über der Mitte des Fensters. Das Element liegt außerhalb
// des Fensters, weil Foundry ein schließendes Fenster nach spätestens einer
// Sekunde entfernt.
function argaBennyStarten(fensterEl) {
  if (!fensterEl?.isConnected) return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) return;
  let stelle = 0;
  try {
    stelle = Number(game.settings.get(MODULE_ID, 'welcomeBenny')) || 0;
    game.settings.set(MODULE_ID, 'welcomeBenny', (stelle + 1) % ARGA_WELCOME_BENNYS.length);
  } catch (e) {}
  const benny = ARGA_WELCOME_BENNYS[stelle % ARGA_WELCOME_BENNYS.length];
  const r = fensterEl.getBoundingClientRect();
  if (!r.width || !r.height) return;
  const zufall = (von, bis) => von + Math.random() * (bis - von);
  const anzahl = benny.anzahl ?? 1;
  let bild = 0;
  if (anzahl === 1) {
    try {
      bild = Number(game.settings.get(MODULE_ID, 'welcomeBennyBild')) || 0;
      game.settings.set(MODULE_ID, 'welcomeBennyBild', (bild + 1) % 6);
    } catch (e) {}
  }
  for (let i = 0; i < anzahl; i += 1) {
    const buehne = document.createElement('div');
    buehne.className = `arga-benny-buehne ${benny.klasse}`;
    buehne.style.left = `${r.left + r.width / 2}px`;
    buehne.style.top = `${r.top + r.height / 2}px`;
    // Absolute Adresse: eine relative würde Chrome vom Ordner dieser CSS-Datei aus auflösen.
    const bildPfad = foundry.utils.getRoute(`modules/swade-core-rules/assets/bennies/bennie_${((bild + i) % 6) + 1}.webp`);
    buehne.style.setProperty('--arga-benny-bild', `url("${bildPfad}")`);
    if (anzahl > 1) {
      buehne.style.setProperty('--arga-benny-x', `${Math.round(zufall(-r.width / 2 + 30, r.width / 2 - 30))}px`);
      buehne.style.setProperty('--arga-benny-oben', `${Math.round(-r.height / 2)}px`);
      buehne.style.setProperty('--arga-benny-unten', `${Math.round(r.height / 2)}px`);
      buehne.style.setProperty('--arga-benny-start', `${zufall(0, 1.1).toFixed(2)}s`);
      buehne.style.setProperty('--arga-benny-zeit', `${zufall(1.1, 1.5).toFixed(2)}s`);
      buehne.style.setProperty('--arga-benny-kipp', `${Math.round(zufall(540, 1260))}deg`);
      buehne.style.setProperty('--arga-benny-roll', `${Math.round(zufall(-240, 240))}deg`);
    }
    buehne.innerHTML = '<div class="arga-benny-lage"><div class="arga-benny-dreh"></div></div><div class="arga-benny-blitz"></div>';
    document.body.appendChild(buehne);
    setTimeout(() => buehne.remove(), benny.dauer + 100);
  }
  fensterEl.classList.add('arga-welcome-benny');
}

async function argaShowWelcomeDialog() {
  if (argaWelcomeOpen) return;
  if (argaModuleDisabled()) return;
  // Drei Voraussetzungen fuer die vollstaendige Uebersetzung.
  const isGerman = game.settings.get('core', 'language') === 'de';
  const coreActive = game.modules.get('swade-core-rules')?.active === true;
  let isMetric = false;
  try { isMetric = game.settings.get('swade', 'weightUnit') === 'metric'; } catch (e) {}
  const isGM = game.user?.isGM === true;

  // "Nicht mehr anzeigen" greift nur, solange die Voraussetzungen erfuellt sind,
  // die dieser Nutzer selbst beeinflussen kann - beim Spielleiter alle drei, bei
  // Spielern nur die Anzeigesprache. Faellt spaeter eine weg, erscheint das
  // Fenster trotz gesetztem Haken erneut.
  const dismissApplies = isGM ? (coreActive && isGerman && isMetric) : isGerman;
  try {
    if (dismissApplies && argaWelcomeAusgeblendet()) return;
  } catch (e) {
    return;
  }
  const LOGO = `modules/${MODULE_ID}/assets/icons/Savage-Worlds-Fanprodukt-Logo.webp`;
  const RED = '#aa0000';
  const GREEN = '#1f6b35';

  // Liefert die drei Zellen einer Zeile des Rasters (Punkt | Text | Haken).
  // ✓/✗ bewusst als Textzeichen U+2713/U+2717: sie haben keine Emoji-Variante
  // und nehmen deshalb die per CSS gesetzte Farbe an.
  const checkRow = (ok, text) =>
    `<span style="padding-right:0.4rem;">•</span>`
    + `<span>${text}</span>`
    + `<span style="color:${ok ? GREEN : RED};font-weight:bold;font-size:1.2em;padding-left:1cm;">${ok ? '✓' : '✗'}</span>`;

  // Ein deaktiviertes Modul laesst sich zuschalten, ein fehlendes nicht.
  const coreInstalled = !!game.modules.get('swade-core-rules');

  const coreHint = coreActive ? ''
    : !coreInstalled
      ? `<div style="color:${RED};">Das kostenpflichtige Originalmodul <strong>SWADE Core Rules</strong> ist nicht installiert.<br>Ohne das Original findet <strong>keine Übersetzung</strong> statt – bitte zuerst installieren.</div>`
      : isGM
        ? `<div style="color:${RED};">Das kostenpflichtige Originalmodul <strong>SWADE Core Rules</strong> ist nicht aktiv.<br>Ohne das Original findet <strong>keine Übersetzung</strong> statt (beim Zuschalten startet die Welt neu).</div>`
        : `<div style="color:${RED};">Das Originalmodul <strong>SWADE Core Rules</strong> ist nicht aktiv – ohne das Original findet <strong>keine Übersetzung</strong> statt. Zuschalten kann es nur der Spielleiter.</div>`;
  const langHint = isGerman ? ''
    : `<div style="color:${RED};">Ohne deutsche Anzeigesprache übersetzt das Modul nicht – bitte umstellen.</div>`;
  const metricHint = isMetric ? ''
    : isGM
      ? `<div style="color:${RED};">Die deutschen Regeltexte nennen <strong>Kilogramm als Gewichtseinheit</strong> – daher bitte auf metrisch umstellen. Bereits in der Welt vorhandene (Kompendiums-) Gegenstände werden automatisch umgerechnet. Wird die Gewichtseinheit später wieder auf imperial zurückgestellt, erhalten die Gegenstände ihr ursprüngliches Gewicht in Pfund zurück.</div>`
      : `<div style="color:${RED};">Die deutschen Regeltexte nennen <strong>Kilogramm als Gewichtseinheit</strong>. Umstellen kann die Gewichtseinheit nur der Spielleiter.</div>`;

  const dynamic = `
      <hr style="width:100%;margin:0;">
      <div style="font-weight:bold;text-align:center;">Prüfung der Voraussetzungen</div>
      <div style="display:grid;grid-template-columns:auto auto auto;align-items:center;row-gap:0.55rem;width:fit-content;align-self:center;">
        ${checkRow(coreActive, 'SWADE Core Rules geladen')}
        ${checkRow(isGerman, 'Anzeigesprache auf „Deutsch“')}
        ${checkRow(isMetric, 'Metrische Gewichtseinheiten (kg)')}
      </div>
      ${coreHint}
      ${langHint}
      ${metricHint}`;

  // Nur der obere Bereich (arga-welcome-scroll) scrollt; Haken und Knopfleiste
  // stehen darunter und bleiben sichtbar. Die Originalmaße am Logo sind nötig,
  // weil das Fenster sonst vor dem Laden des Bildes gemessen wird und danach
  // über den Bildschirmrand wächst.
  const content = `
    <div style="display:flex;flex-direction:column;gap:0.7rem;">
      <div class="arga-welcome-scroll" style="display:flex;flex-direction:column;gap:0.7rem;">
        <div style="text-align:center;"><img src="${LOGO}" alt="" width="436" height="255" style="display:block;max-width:240px;height:auto;margin:0 auto;border:none;"></div>
        <div style="text-align:center;">Danke für das Installieren von</div>
        <div style="text-align:center;font-size:1.3em;font-weight:bold;">Arga's SWADE Translation (German)</div>
        <div>Es handelt sich um ein Fan-Produkt, welches mit ausdrücklicher Genehmigung von Ulisses Spiele das kostenpflichtige englische Originalmodul</div>
        <div style="text-align:center;font-weight:bold;">Savage Worlds Adventure Edition Core Rules (swade-core-rules)</div>
        <div>mittels des Moduls <strong>Babele</strong> ins Deutsche übersetzt. Die Originaldateien werden dabei nicht verändert. Items, die bei aktivem Modul erstellt wurden, bleiben allerdings dauerhaft deutsch.<br>Bitte nimm in den Spieleinstellungen <span style="color:${RED};font-weight:bold;">keine Änderungen</span> bei der Parade-Fertigkeit (Fighting) oder den Fahrzeugfertigkeiten (Boating, Driving, Piloting, Riding) vor. Die Begriffe werden im Spiel automatisch übersetzt.</div>
        <div style="margin-top:0.4rem;">Englische Inhalte, die schon in deiner Spielwelt liegen, überträgt der Konverter dieses Moduls bei Bedarf dauerhaft ins Deutsche (zu finden in den Moduleinstellungen).</div>
        <div style="text-align:center;margin-top:0.4rem;">Viel Spaß – Arga.</div>
        ${dynamic}
      </div>
      <hr style="width:100%;margin:0;">
      <label style="display:flex;align-items:center;justify-content:center;gap:0.4rem;">
        <input type="checkbox" name="dismiss"> Begrüßungsfenster nicht mehr anzeigen
      </label>
    </div>
  `;

  // Ein Knopf setzt alles um, was dieser Nutzer setzen darf: Anzeigesprache
  // jeder, Gewichtseinheit und Zuschalten des Originalmoduls nur der
  // Spielleiter. Ein nicht installiertes Originalmodul bleibt ein Hinweis.
  const fixLang = !isGerman;
  const fixMetric = isGM && !isMetric;
  const fixCore = isGM && !coreActive && coreInstalled;

  const buttons = [];
  if (fixLang || fixMetric || fixCore) {
    buttons.push({
      action: 'fulfill',
      label: 'Voraussetzungen erfüllen',
      callback: async () => {
        let worldChanged = false;
        if (fixCore) {
          // Wie die Modulverwaltung: vorhandene Konfiguration kopieren und nur
          // diesen einen Eintrag setzen.
          try {
            const cfg = foundry.utils.deepClone(game.settings.get('core', 'moduleConfiguration') ?? {});
            cfg['swade-core-rules'] = true;
            await game.settings.set('core', 'moduleConfiguration', cfg);
            worldChanged = true;
          } catch (e) {
            ui.notifications?.warn('SWADE Core Rules konnte nicht zugeschaltet werden – bitte in der Modulverwaltung aktivieren.');
          }
        }
        if (fixMetric) {
          try {
            await game.settings.set('swade', 'weightUnit', 'metric');
            // Vor dem Neuladen abwarten. Zweites Argument: die Welt stand
            // vorher auf imperial, Zahlen ohne Merker sind also Pfund-Werte.
            const wapi = game.modules.get(MODULE_ID)?.api?.weight;
            if (wapi?.convertAllItemWeights) await wapi.convertAllItemWeights(true, false);
            worldChanged = true;
          } catch (e) {
            ui.notifications?.warn('Die Gewichtseinheit konnte nicht umgestellt werden – das kann nur der Spielleiter.');
          }
        }
        if (fixLang) {
          try { await game.settings.set('core', 'language', 'de'); } catch (e) {}
        }
        // Bis das Neuladen greift, bleibt die Seite sichtbar stehen.
        try { game.modules.get(MODULE_ID)?.api?.weight?.waitNotice?.('<strong>Die Seite wird neu geladen …</strong>'); } catch (e) {}
        // Welt-Einstellungen wirken erst nach einem Neuladen bei allen Beteiligten.
        if (worldChanged) {
          try { if (game.user?.can('SETTINGS_MODIFY')) game.socket?.emit('reload'); } catch (e) {}
        }
        location.reload();
      },
    });
  }
  buttons.push({
    action: 'close',
    label: 'Schließen',
    default: true,
  });

  const onRenderWelcome = (app) => {
    const ours = app?.element?.classList?.contains('arga-welcome-dialog')
      || app?.options?.window?.title === "Arga's SWADE Translation (German)";
    if (!ours) return;
    Hooks.off('renderDialogV2', onRenderWelcome);
    const el = app.element;
    if (!el) return;
    const dismiss = el.querySelector('input[name="dismiss"]');
    if (dismiss) {
      dismiss.addEventListener('change', () => {
        try { game.settings.set(MODULE_ID, 'welcomeDismissed', dismiss.checked); } catch (e) {}
      });
    }

    // Jeder Weg des Schließens (Knopf, Kreuz, Escape) läuft über close().
    let bennyGestartet = false;
    const schliessen = app.close.bind(app);
    app.close = async (...args) => {
      if (!bennyGestartet) {
        bennyGestartet = true;
        try { argaBennyStarten(app.element); } catch (e) {}
      }
      return schliessen(...args);
    };

    // Hoehe, Scrollbalken und Platzierung erledigt swade-fixes.css: die Klasse
    // zentriert ueber die eigene Groesse, ganz ohne Messung.
    el.classList.add('arga-welcome-zentriert');

    // Beim Verschieben muss die Zentrierung weichen; damit das Fenster dabei
    // nicht springt, wird die aktuelle Lage vorher fest uebernommen.
    const kopf = el.querySelector('.window-header');
    if (kopf) {
      kopf.addEventListener('pointerdown', () => {
        if (!el.classList.contains('arga-welcome-zentriert')) return;
        const b = el.getBoundingClientRect();
        const links = Math.round(b.left);
        const oben = Math.round(b.top);
        el.classList.remove('arga-welcome-zentriert');
        el.style.left = `${links}px`;
        el.style.top = `${oben}px`;
        try { Object.assign(app.position, { left: links, top: oben }); } catch (e) {}
      }, { capture: true });
    }
  };
  Hooks.on('renderDialogV2', onRenderWelcome);

  argaWelcomeOpen = true;
  try {
    await foundry.applications.api.DialogV2.wait({
      window: { title: "Arga's SWADE Translation (German)" },
      classes: ['arga-welcome-dialog'],
      position: { width: 520 },
      content,
      buttons,
      rejectClose: false,
    });
  } catch (e) {
    Hooks.off('renderDialogV2', onRenderWelcome);
  } finally {
    argaWelcomeOpen = false;
  }
}

Hooks.once('ready', async () => {
  // Nachbarmodule lesen `welcomeDismissed`, um ihr eigenes Fenster
  // auszurichten; der Wert muss deshalb schon vor dem Öffnen stimmen.
  try { argaWelcomeAusgeblendet(); } catch (e) {}
  // Beim Umschalten per Makro das Begrüßungsfenster einmalig überspringen.
  try {
    if (sessionStorage.getItem('argas-swade-translation-german.suppressWelcome') === '1') {
      sessionStorage.removeItem('argas-swade-translation-german.suppressWelcome');
      return;
    }
  } catch (e) {}
  await argaShowWelcomeDialog();
});

// Wird die Gewichtseinheit im laufenden Spiel zurueckgestellt, ist eine
// Voraussetzung wieder offen. Nur beim Spielleiter, denn nur er kann sie
// zurueckstellen - Mitspieler saehen sonst ein Fenster ohne Handhabe.
Hooks.on('updateSetting', (setting) => {
  if (!game.user?.isGM) return;
  const key = setting?.key ?? `${setting?.namespace ?? ''}.${setting?.name ?? ''}`;
  if (key !== 'swade.weightUnit') return;
  let metric = false;
  try { metric = game.settings.get('swade', 'weightUnit') === 'metric'; } catch (e) {}
  if (metric) return;
  argaShowWelcomeDialog();
});

Hooks.once('init', () => {
  const mod = game.modules.get(MODULE_ID);
  if (!mod) return;
  mod.api = Object.assign(mod.api ?? {}, {
    effectTranslations,
    // item: Besitzer des Effekts; bei Items anderer Module gelten die Tabellen
    // nur eingeschränkt (siehe argaIdTrefferGilt).
    resolveEffectDescriptionFor(effectId, enName, parentDesc, item = null) {
      if (effectId && ANCESTRY_GRANT_EFFECT_IDS.has(effectId) && parentDesc) return parentDesc;
      if (effectId && AMBIGUOUS_EFFECT_IDS.has(effectId)) return (enName && effectDescriptionsByName[enName]) || null;
      const herkunft = argaItemHerkunft(item);
      if (effectId && effectDescriptionsByID[effectId] && argaIdTrefferGilt(enName, herkunft)) return effectDescriptionsByID[effectId];
      if (herkunft !== 'fremd' && enName && effectDescriptionsByName[enName]) return effectDescriptionsByName[enName];
      return null;
    },
  });
});
