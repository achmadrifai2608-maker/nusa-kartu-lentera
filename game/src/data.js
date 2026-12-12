// NUSA — Kartu Lentera: card, enemy, relic and event data.
// Every name, number and creature here is invented for this game: a lantern
// keeper climbs the drowned temple of Segara Wengi, fighting shadow spirits
// with a deck of prayer-cards. Cards combine into plans — mark a foe with
// Minyak (oil), then ignite it; stack Perisai (shield), then slam with it.

export const CARD_TYPES = { attack: 'Serangan', skill: 'Jurus', power: 'Aji' };

// kind drives combat resolution in game.js; `up` is the upgraded override.
export const CARDS = {
  tebas:      { name: 'Tebasan Lentera', cost: 1, type: 'attack', rarity: 'starter', art: 'blade',  text: 'Deal 6 damage.', dmg: 6, up: { dmg: 9, text: 'Deal 9 damage.' } },
  tangkis:    { name: 'Tangkis Bambu', cost: 1, type: 'skill', rarity: 'starter', art: 'shield', text: 'Gain 5 Block.', block: 5, up: { block: 8, text: 'Gain 8 Block.' } },
  minyak:     { name: 'Minyak Jelantah', cost: 1, type: 'skill', rarity: 'common', art: 'oil', text: 'Apply 3 Oil. Oiled foes burn for double from Api cards.', oil: 3, up: { oil: 5, text: 'Apply 5 Oil. Oiled foes burn for double from Api cards.' } },
  api:        { name: 'Semburan Api', cost: 1, type: 'attack', rarity: 'common', art: 'flame', text: 'Deal 7 damage. If the target is Oiled, deal 7 more and remove Oil.', dmg: 7, ignite: 7, up: { dmg: 10, ignite: 10, text: 'Deal 10 damage. If the target is Oiled, deal 10 more and remove Oil.' } },
  keris:      { name: 'Keris Pusaka', cost: 2, type: 'attack', rarity: 'rare', art: 'keris', text: 'Deal 14 damage. Draw 1 card.', dmg: 14, draw: 1, up: { dmg: 18, text: 'Deal 18 damage. Draw 1 card.' } },
  hujan:      { name: 'Hujan Panah Bambu', cost: 2, type: 'attack', rarity: 'uncommon', art: 'rain', text: 'Deal 5 damage to ALL enemies twice.', dmg: 5, hits: 2, all: true, up: { dmg: 7, text: 'Deal 7 damage to ALL enemies twice.' } },
  perisai:    { name: 'Perisai Rotan', cost: 1, type: 'skill', rarity: 'common', art: 'shield', text: 'Gain 8 Block. If you already have Block, gain 4 more.', block: 8, blockIf: 4, up: { block: 11, blockIf: 6, text: 'Gain 11 Block. If you already have Block, gain 6 more.' } },
  slam:       { name: 'Hantaman Perisai', cost: 1, type: 'attack', rarity: 'uncommon', art: 'slam', text: 'Deal damage equal to your Block.', dmgFromBlock: true, up: { bonus: 6, text: 'Deal damage equal to your Block + 6.' } },
  mantra:     { name: 'Mantra Fajar', cost: 1, type: 'power', rarity: 'rare', art: 'sun', text: 'At the start of your turn, gain 1 Energy every other turn.', power: 'mantra', up: { cost: 0, text: 'At the start of your turn, gain 1 Energy every other turn.' } },
  racun:      { name: 'Racun Upas', cost: 1, type: 'skill', rarity: 'common', art: 'poison', text: 'Apply 4 Poison. Poison deals damage each turn, then fades.', poison: 4, up: { poison: 7, text: 'Apply 7 Poison. Poison deals damage each turn, then fades.' } },
  lemah:      { name: 'Kabut Pelemah', cost: 1, type: 'skill', rarity: 'common', art: 'fog', text: 'Apply 2 Weak. Weak foes deal 25% less damage.', weak: 2, up: { weak: 3, text: 'Apply 3 Weak. Weak foes deal 25% less damage.' } },
  rentan:     { name: 'Tanda Rentan', cost: 1, type: 'skill', rarity: 'uncommon', art: 'mark', text: 'Apply 2 Vulnerable. Vulnerable foes take 50% more damage.', vuln: 2, up: { vuln: 3, text: 'Apply 3 Vulnerable. Vulnerable foes take 50% more damage.' } },
  napas:      { name: 'Napas Panjang', cost: 0, type: 'skill', rarity: 'common', art: 'breath', text: 'Draw 2 cards. Exhaust.', draw: 2, exhaust: true, up: { draw: 3, text: 'Draw 3 cards. Exhaust.' } },
  amarah:     { name: 'Amarah Gunung', cost: 2, type: 'attack', rarity: 'uncommon', art: 'volcano', text: 'Deal 11 damage to ALL enemies. Take 2 damage.', dmg: 11, all: true, selfDmg: 2, up: { dmg: 15, text: 'Deal 15 damage to ALL enemies. Take 2 damage.' } },
  sembuh:     { name: 'Daun Sembuh', cost: 1, type: 'skill', rarity: 'uncommon', art: 'leaf', text: 'Heal 6 HP. Exhaust.', heal: 6, exhaust: true, up: { heal: 10, text: 'Heal 10 HP. Exhaust.' } },
  ganda:      { name: 'Tebasan Ganda', cost: 1, type: 'attack', rarity: 'common', art: 'blade', text: 'Deal 4 damage twice.', dmg: 4, hits: 2, up: { dmg: 6, text: 'Deal 6 damage twice.' } },
  benteng:    { name: 'Benteng Batu', cost: 2, type: 'skill', rarity: 'uncommon', art: 'fort', text: 'Gain 14 Block. Your Block does not fade next turn.', block: 14, retainBlock: true, up: { block: 18, text: 'Gain 18 Block. Your Block does not fade next turn.' } },
  bara:       { name: 'Bara Abadi', cost: 1, type: 'power', rarity: 'uncommon', art: 'flame', text: 'At the start of your turn, apply 1 Oil to a random enemy.', power: 'bara', up: { cost: 0, text: 'At the start of your turn, apply 1 Oil to a random enemy.' } },
  kilat:      { name: 'Sabetan Kilat', cost: 0, type: 'attack', rarity: 'common', art: 'bolt', text: 'Deal 3 damage. Draw 1 card.', dmg: 3, draw: 1, up: { dmg: 5, text: 'Deal 5 damage. Draw 1 card.' } },
  pusaka:     { name: 'Doa Pusaka', cost: 2, type: 'skill', rarity: 'rare', art: 'prayer', text: 'Gain 2 Energy. Draw 2 cards. Exhaust.', energy: 2, draw: 2, exhaust: true, up: { energy: 3, text: 'Gain 3 Energy. Draw 2 cards. Exhaust.' } },
  gelombang:  { name: 'Gelombang Segara', cost: 3, type: 'attack', rarity: 'rare', art: 'wave', text: 'Deal 18 damage to ALL enemies. Apply 2 Weak to all.', dmg: 18, all: true, weakAll: 2, up: { dmg: 24, text: 'Deal 24 damage to ALL enemies. Apply 2 Weak to all.' } },
  duri:       { name: 'Duri Bambu', cost: 1, type: 'power', rarity: 'uncommon', art: 'thorn', text: 'Whenever you are attacked, deal 3 damage back.', power: 'duri', up: { thorns: 5, text: 'Whenever you are attacked, deal 5 damage back.' } },
  fokus:      { name: 'Fokus Dalang', cost: 1, type: 'skill', rarity: 'common', art: 'eye', text: 'Gain 2 Strength this combat. Exhaust.', strength: 2, exhaust: true, up: { strength: 3, text: 'Gain 3 Strength this combat. Exhaust.' } },
  tusuk:      { name: 'Tusukan Sunyi', cost: 1, type: 'attack', rarity: 'uncommon', art: 'dagger', text: 'Deal 8 damage. If the target intends to attack, deal 6 more.', dmg: 8, dmgVsAttack: 6, up: { dmg: 11, dmgVsAttack: 8, text: 'Deal 11 damage. If the target intends to attack, deal 8 more.' } },
};

export const STARTER_DECK = ['tebas', 'tebas', 'tebas', 'tebas', 'tangkis', 'tangkis', 'tangkis', 'tangkis', 'minyak', 'api'];

// move pools: [kind, weight, amount] kind: atk, atk2 (two hits), def, buff, debuff, summon-less special
export const ENEMIES = {
  kuntilanak: { name: 'Kuntilanak Kabut', hp: [42, 50], art: 'ghost', hue: 150, moves: [['atk', 3, 7], ['debuff', 1, 1], ['atk2', 2, 4]] },
  banaspati:  { name: 'Banaspati Api', hp: [38, 46], art: 'firehead', hue: 18, moves: [['atk', 3, 9], ['buff', 1, 2], ['atk', 2, 6]] },
  leak:       { name: 'Leak Topeng', hp: [52, 60], art: 'mask', hue: 275, moves: [['atk2', 2, 5], ['def', 1, 10], ['atk', 2, 11]] },
  buto:       { name: 'Buto Ijo', hp: [68, 78], art: 'ogre', hue: 110, moves: [['atk', 3, 13], ['def', 1, 12], ['buff', 1, 3]] },
  tuyul:      { name: 'Tuyul Pencuri', hp: [26, 32], art: 'imp', hue: 45, moves: [['atk', 3, 5], ['steal', 1, 15], ['atk2', 2, 3]] },
  genderuwo:  { name: 'Genderuwo Raksasa', hp: [86, 96], art: 'ape', hue: 25, moves: [['atk', 3, 15], ['atk2', 1, 7], ['def', 1, 14]] },
  rangda:     { name: 'Rangda Penjaga Gerbang', hp: [150, 150], art: 'queen', hue: 330, boss: true, moves: [['atk2', 2, 7], ['debuff', 1, 2], ['atk', 3, 17], ['buff', 1, 2]] },
};

export const ENCOUNTERS = {
  easy: [['kuntilanak'], ['banaspati'], ['tuyul', 'tuyul'], ['leak']],
  hard: [['buto'], ['kuntilanak', 'banaspati'], ['leak', 'tuyul'], ['banaspati', 'banaspati']],
  elite: [['genderuwo'], ['buto', 'leak']],
  boss: [['rangda']],
};

export const RELICS = {
  lentera:  { name: 'Lentera Pusaka', icon: '🏮', text: 'Start each combat with 1 extra Energy on turn 1.' },
  kerisKecil: { name: 'Keris Kecil', icon: '🗡️', text: 'Your first Attack each combat deals 6 more damage.' },
  kain:     { name: 'Kain Tenun', icon: '🧣', text: 'Gain 4 Block at the start of each combat.' },
  kendi:    { name: 'Kendi Air Suci', icon: '🏺', text: 'Heal 4 HP after each combat.' },
  mata:     { name: 'Mata Garuda', icon: '🦅', text: 'Draw 1 extra card on turn 1.' },
  gelang:   { name: 'Gelang Perak', icon: '⭕', text: 'Gain 25% more gold.' },
};

export const POTIONS = {
  api:   { name: 'Ramuan Api', icon: '🔥', text: 'Deal 12 damage to an enemy.' },
  sembuh:{ name: 'Jamu Sembuh', icon: '🌿', text: 'Heal 12 HP.' },
  energi:{ name: 'Kopi Tubruk', icon: '☕', text: 'Gain 2 Energy.' },
};

export const EVENTS = [
  { title: 'Sumur Tua di Pelataran', body: 'A stone well breathes cold air. Something glints far below, and the rope looks older than the temple.',
    choices: [
      { label: 'Climb down (−8 HP, gain a relic)', act: 'well' },
      { label: 'Drink from the bucket (heal 10)', act: 'drink' },
      { label: 'Walk away', act: 'leave' } ] },
  { title: 'Pedagang Bayangan', body: 'A merchant with no shadow spreads a mat of cards that whisper your name.',
    choices: [
      { label: 'Trade 30 gold for a rare card', act: 'trade' },
      { label: 'Trade a card away (remove 1 random, heal 12)', act: 'sacrifice' },
      { label: 'Refuse politely', act: 'leave' } ] },
  { title: 'Pohon Beringin Keramat', body: 'Offerings circle the roots. The leaves move against the wind, listening.',
    choices: [
      { label: 'Leave an offering (upgrade a random card)', act: 'offer' },
      { label: 'Rest in the shade (heal 14)', act: 'rest' },
      { label: 'Take the offerings (+45 gold, −6 HP)', act: 'steal' } ] },
];
