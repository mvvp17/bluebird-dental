/* ==========================================================================
   Bluebird Dental — Configuration & Static Catalogs
   Edit META.feedbackUrl once your Bluebird Dental Google Form is ready.
   ========================================================================== */
window.Bluebird = window.Bluebird || {};

Bluebird.CONFIG = {
  META: {
    title: 'Bluebird Dental',
    version: '1.0.0',
    creator: 'Emily Yim',
    // Paste your Bluebird Dental Google Form link here when ready (e.g., 'https://forms.gle/...')
    feedbackUrl: '',
  },

  // Logical stage framing used for automatic viewport scaling on laptops/desktops
  WORLD_W: 1060,
  WORLD_H: 620,
  TEETH_COUNT: 12,        // 6 upper (4 incisors + 2 canines) + 6 lower
  MAX_ALBUM_PHOTOS: 24,
  SEAT_COUNT: 4,
  PATIENTS_PER_STAR: 5,
  SAVE_KEY: 'bluebird_dental_save_v1',

  PATIENT_NAMES: [
    'Cleo', 'Hana', 'Milo', 'Sora', 'Yuki', 'Theo', 'Nora', 'Toby',
    'Mina', 'Leo', 'Kiki', 'Arlo', 'Pipa', 'Juno', 'Nico', 'Lulu',
    'Benji', 'Momo', 'Remy', 'Taro', 'Iris', 'Ollie', 'Boba', 'Finn',
  ],

  HAIR_COLORS: ['#4A352A', '#2B3142', '#7C4D30', '#C47B46', '#5F4B8B', '#D49E5D'],
  SKIN_TONES: ['#FFE2CF', '#FAD3B8', '#F2C19E', '#E3AC84', '#F9DCCB'],
  OUTFIT_COLORS: ['#6CB4F5', '#8FD3C1', '#F6A7C1', '#B7A2F6', '#F9C784', '#72C2E8'],

  THEMES: [
    {
      id: 'bluebird',
      name: 'Bluebird Sky',
      price: 0,
      bgTop: '#EDF6FC',
      bgBottom: '#D7ECFA',
      wallStripe: 'rgba(255,255,255,0.45)',
      accent: '#3B9AE1',
      accentDark: '#2577B8',
      accentSoft: '#D6ECFC',
      border: '#C5E0F5',
      couch: '#83C3F5',
      couchDark: '#5CA2DF',
      floor: '#F7EFE3',
      floorEdge: '#E7DAC7',
      desk: '#FFFFFF',
      deskBand: '#7BBDF2',
    },
    {
      id: 'matcha',
      name: 'Matcha Mint',
      price: 120,
      bgTop: '#EEF9F3',
      bgBottom: '#D7EFE2',
      wallStripe: 'rgba(255,255,255,0.45)',
      accent: '#3CA37E',
      accentDark: '#2A7D5F',
      accentSoft: '#D5F2E6',
      border: '#B9E2D0',
      couch: '#7ACBA9',
      couchDark: '#56AD89',
      floor: '#F7F1E5',
      floorEdge: '#E4D8C4',
      desk: '#FFFFFF',
      deskBand: '#74C6A3',
    },
    {
      id: 'peach',
      name: 'Peach Sorbet',
      price: 180,
      bgTop: '#FFF4EE',
      bgBottom: '#FCE2D4',
      wallStripe: 'rgba(255,255,255,0.48)',
      accent: '#E8836B',
      accentDark: '#C4624B',
      accentSoft: '#FFE1D9',
      border: '#F3C9BE',
      couch: '#F5A58E',
      couchDark: '#DF8369',
      floor: '#FAF0E8',
      floorEdge: '#E8D5C7',
      desk: '#FFFFFF',
      deskBand: '#F2A089',
    },
    {
      id: 'lavender',
      name: 'Lavender Cloud',
      price: 240,
      bgTop: '#F4F0FD',
      bgBottom: '#E3DAF7',
      wallStripe: 'rgba(255,255,255,0.45)',
      accent: '#8271D8',
      accentDark: '#6150B5',
      accentSoft: '#E5DFFB',
      border: '#CFC4F1',
      couch: '#A798E8',
      couchDark: '#8676CE',
      floor: '#F5F0F7',
      floorEdge: '#DFD4E8',
      desk: '#FFFFFF',
      deskBand: '#A596E6',
    },
  ],

  BRACKET_SHAPES: [
    { id: 'square', name: 'Classic Square', price: 0 },
    { id: 'heart',  name: 'Sweet Heart',    price: 90 },
    { id: 'star',   name: 'Starlight',      price: 140 },
    { id: 'flower', name: 'Blossom Flower', price: 190 },
  ],

  FAV_BAND_SWATCHES: [
    { name: 'Sky Blue', hex: '#49A6EE' },
    { name: 'Bubblegum', hex: '#F476A8' },
    { name: 'Mint', hex: '#4AC7A1' },
    { name: 'Lavender', hex: '#9D83F0' },
    { name: 'Butter', hex: '#F5C451' },
    { name: 'Coral', hex: '#F2856D' },
  ],

  REWARDS: {
    checkup: 60,
    checkup_cavity: 75,
    braces: 95,
    root_canal: 110,
    extraction: 120,
    gentleBonus: 15,
    colorMatchBonus: 20,
    tipJarMin: 8,
    tipJarMax: 16,
  },

  VISIT_LABELS: {
    checkup: 'Checkup',
    checkup_cavity: 'Checkup + Cavities',
    braces: 'Braces',
    root_canal: 'Root Canal',
    extraction: 'Extraction',
  },
};
