import { FLOOR_HEIGHT } from './ManorConfig.js';

export const STORY_CHAPTERS = [
  { id: 1, label: 'CH I · THE LETTER', objective: 'Read Clara’s letter inside the Grand Foyer' },
  { id: 2, label: 'CH II · BLOODLINE KEYS', objective: 'Recover the 5 Relic Keys across Blackwood Manor' },
  { id: 3, label: 'CH III · THE BANISHING', objective: 'Break the curse at the Ritual Chapel Altar' },
  { id: 4, label: 'CH IV · DAWN ESCAPE', objective: 'Sprint out through the South Estate Gate!' },
];

export const JOURNAL_NOTES = [
  {
    id: 'note_clara',
    title: "Clara's Torn Letter",
    location: 'Grand Foyer',
    pos: [3.2, 1.05, 7.6],
    body:
      'If you are reading this, I did not make it back before midnight.\n\n' +
      'Lord Blackwood did not abandon this estate — he sealed four bound spirits inside it in 1894. ' +
      'To break the iron ward on the front gate, you must recover all five Relic Keys hidden in the Kitchen, ' +
      'Library, Alchemy Lab, 2F Master Bedroom, and the Blackwood Crypt.\n\n' +
      'Stay quiet. Crouch [C] when they stare down the hall. Bring all five keys to the Ritual Chapel altar.',
  },
  {
    id: 'note_banquet',
    title: 'The Last Banquet (Oct 1894)',
    location: 'Grand Banquet Hall',
    pos: [-9.2, 1.05, 5.2],
    body:
      'Guest Register — Final Entry:\n\n' +
      '"Lady Evelyn Blackwood locked the courtyard doors at the ninth chime. She walked softly beneath the candles, ' +
      'smiling as her guests fell silent. Now The Matron still patrols the lower wings, guarding her dining hall and foyer."',
  },
  {
    id: 'note_library',
    title: 'Ledger of the Four Seals',
    location: 'Grand Library',
    pos: [12.8, 1.05, -2.4],
    body:
      'Each guardian obeys a room, not chaos:\n' +
      '• The Matron — Foyer, Parlor & Banquet Hall\n' +
      '• The Hollow Stag — Courtyard, Woods & Graveyard\n' +
      '• The Grinning Mimic — Library, Lab & Wine Cellar\n' +
      '• The Snatcher — Second Floor Gallery & Infirmary\n\n' +
      'They do NOT blindly pass through walls. Listen for their footsteps — slamming doors or sprinting draws them straight to you.',
  },
  {
    id: 'note_lab',
    title: "Dr. Mercer's Autopsy Log",
    location: 'Alchemy Lab & Morgue',
    pos: [-11.8, 1.05, -12.0],
    body:
      'Subject #4 shows no pulse, yet its grin widens whenever lanterns flicker.\n\n' +
      'We kept the Alchemist Key inside the morgue behind the kitchen pantry. ' +
      'If it catches your scent, break line-of-sight around the banquet tables or dash upstairs — ' +
      'The Snatcher takes over above the mezzanine.',
  },
  {
    id: 'note_master',
    title: "Clara's Final Warning",
    location: '2F Master Gothic Bedroom',
    pos: [-10.0, FLOOR_HEIGHT + 1.05, 0.2],
    body:
      'I hid the Heirloom Key here before The Snatcher spotted me on the balcony.\n\n' +
      'Do NOT run straight to the south gate once you hold all five keys! The gate ward will hold firm until ' +
      'you shatter the seal at the Ritual Chapel Sarcophagus directly north of the Grand Foyer.',
  },
  {
    id: 'note_crypt',
    title: 'Epitaph of the Hollow Stag',
    location: 'Blackwood Crypt',
    pos: [24.2, 1.05, -7.8],
    body:
      'Carved into dark granite:\n\n' +
      '"Here sleeps the Keeper of the East Grounds. Neither wood nor stone may keep him from the trespasser who steals ' +
      'the Crypt Sanctum Key. Take it quickly — and return to the Ritual Chapel before the moon sets."',
  },
];

export const KEY_STORY_LINES = {
  key_kitchen: 'The pantry air grows ice-cold — something shifted in the lower hall.',
  key_library: 'A shelf groans shut behind you. The Grinning Mimic heard that.',
  key_alchemy: 'Green embers flare across the morgue. Only the upper & crypt seals remain.',
  key_master: 'Footsteps race across the 2F balcony! One step closer to freeing Clara.',
  key_crypt: 'The Crypt howls! Take all 5 Relic Keys to the Ritual Chapel Altar!',
};

export const ALTAR_POS = [0, 1.35, -13.6];
export const GATE_ESCAPE_POS = [0, 1.35, 22.8];
