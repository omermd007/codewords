import { secureShuffle } from './crypto';
import { MOVIES_TV_WORDS } from './moviesPack';
import { dealSynergyWords } from './synergy';
import type { BuiltInPackId, PackId } from './types';

export interface PackInfo {
  id: BuiltInPackId;
  name: string;
  tagline: string;
  words: readonly string[];
}

const CLASSIC_WORDS: readonly string[] = [
  // A–M polysemous & classic hooks
  'ANCHOR', 'APPLE', 'ARCH', 'ATLAS', 'AUTUMN', 'BADGE', 'BALANCE', 'BALLOON',
  'BAMBOO', 'BANK', 'BANNER', 'BAR', 'BARK', 'BARREL', 'BATTERY', 'BEACON',
  'BEAR', 'BED', 'BELL', 'BELT', 'BERRY', 'BLADE', 'BLANKET', 'BLAZE',
  'BLOCK', 'BOARD', 'BOLT', 'BOND', 'BONFIRE', 'BOOK', 'BOOT', 'BORDER',
  'BOTTLE', 'BOW', 'BOX', 'BRANCH', 'BRASS', 'BREEZE', 'BRICK', 'BRIDGE',
  'BRUSH', 'BUBBLE', 'BUCKET', 'BUCKLE', 'BUFFALO', 'BUGLE', 'BULB', 'BULLET',
  'BUNK', 'BUTTON', 'CABIN', 'CABLE', 'CACTUS', 'CAGE', 'CAKE', 'CALENDAR',
  'CAMP', 'CANAL', 'CANDLE', 'CANNON', 'CANOE', 'CANOPY', 'CANVAS', 'CANYON',
  'CAP', 'CAPE', 'CAPITAL', 'CAPTAIN', 'CARBON', 'CARD', 'CARGO', 'CARPET',
  'CAST', 'CASTLE', 'CHAIN', 'CHALK', 'CHAMBER', 'CHANNEL', 'CHAPEL', 'CHARGE',
  'CHARM', 'CHART', 'CHECK', 'CHEST', 'CHIME', 'CHIMNEY', 'CHIP', 'CHISEL',
  'CHORD', 'CIRCLE', 'CIRCUIT', 'CLAMP', 'CLAW', 'CLAY', 'CLIFF', 'CLOAK',
  'CLOCK', 'CLOUD', 'CLOVER', 'CLUB', 'COACH', 'COAL', 'COAST', 'COBRA',
  'CODE', 'COIN', 'COLD', 'COLLAR', 'COLONY', 'COLUMN', 'COMET', 'COMPASS',
  'CONCERT', 'COPPER', 'CORAL', 'CORD', 'CORK', 'CORNER', 'COTTON', 'COUNCIL',
  'COUNTER', 'COURT', 'COVER', 'CRADLE', 'CRANE', 'CRATER', 'CREEK', 'CREST',
  'CRICKET', 'CROWN', 'CRUISE', 'CRYSTAL', 'CUBE', 'CURTAIN', 'CYCLE', 'DAGGER',
  'DAISY', 'DAM', 'DANCE', 'DART', 'DATE', 'DAWN', 'DECK', 'DECOY',
  'DEGREE', 'DELTA', 'DEN', 'DESERT', 'DESK', 'DIAL', 'DIAMOND', 'DICE',
  'DOCK', 'DOME', 'DOMINO', 'DOSSIER', 'DOVE', 'DRAFT', 'DRAGON', 'DRAIN',
  'DRESS', 'DRIFT', 'DRILL', 'DROP', 'DRUM', 'DUCK', 'DUNE', 'DUSK',
  'DUST', 'EAGLE', 'ECLIPSE', 'EDGE', 'ELBOW', 'EMBER', 'EMBLEM', 'EMERALD',
  'EMPIRE', 'ENGINE', 'ENVELOPE', 'EPOCH', 'EQUATOR', 'ESTATE', 'FABLE', 'FABRIC',
  'FACE', 'FAIR', 'FALCON', 'FALL', 'FAN', 'FANG', 'FARM', 'FEATHER',
  'FENCE', 'FERRY', 'FIBER', 'FIELD', 'FIGURE', 'FILE', 'FILTER', 'FINGER',
  'FIRE', 'FISH', 'FLAG', 'FLAME', 'FLANK', 'FLARE', 'FLASK', 'FLEET',
  'FLINT', 'FLOCK', 'FLOOD', 'FLUTE', 'FOAM', 'FOCUS', 'FOG', 'FOIL',
  'FORGE', 'FORK', 'FORT', 'FOSSIL', 'FOUNTAIN', 'FOX', 'FRAME', 'FROST',
  'FUEL', 'FUSE', 'GALE', 'GALLERY', 'GAMBIT', 'GARDEN', 'GARNET', 'GATE',
  'GAUGE', 'GEAR', 'GEM', 'GEYSER', 'GHOST', 'GIANT', 'GLACIER', 'GLASS',
  'GLIDE', 'GLOBE', 'GLOVE', 'GOLD', 'GORGE', 'GRACE', 'GRAIN', 'GRANITE',
  'GRAPE', 'GRASS', 'GRAVITY', 'GREEN', 'GRIFFIN', 'GROUND', 'GUARD', 'GUILD',
  'GULF', 'HAMMER', 'HARBOR', 'HARP', 'HARVEST', 'HATCH', 'HAWK', 'HEART',
  'HELMET', 'HERALD', 'HINGE', 'HIVE', 'HOLLOW', 'HONEY', 'HOOD', 'HOOK',
  'HORIZON', 'HORN', 'HOUND', 'HOURGLASS', 'HULL', 'ICE', 'ICON', 'IGLOO',
  'INDEX', 'INK', 'IRON', 'ISLAND', 'IVORY', 'JACK', 'JADE', 'JAM',
  'JAR', 'JAW', 'JET', 'JEWEL', 'JIGSAW', 'JOCKEY', 'JOURNAL', 'JUGGLER',
  'JUNGLE', 'KEEL', 'KEY', 'KING', 'KITE', 'KNIGHT', 'KNOT', 'LABYRINTH',
  'LACE', 'LADDER', 'LAGOON', 'LAMP', 'LANCE', 'LANTERN', 'LAP', 'LASSO',
  'LATCH', 'LAVA', 'LEAF', 'LEAGUE', 'LEDGER', 'LEMON', 'LENS', 'LEOPARD',
  'LEVER', 'LIBRARY', 'LIGHT', 'LIGHTHOUSE', 'LIME', 'LINE', 'LINK', 'LION',
  'LOCK', 'LOCKET', 'LODGE', 'LOG', 'LOOM', 'LOOP', 'LOTUS', 'LOUNGE',
  'LUCK', 'LUTE', 'LYNX', 'MAGNET', 'MAIL', 'MALLET', 'MAMMOTH', 'MANOR',
  'MANTLE', 'MAPLE', 'MARBLE', 'MARCH', 'MARGIN', 'MARINA', 'MARKET', 'MARSH',
  'MASK', 'MASS', 'MAST', 'MATCH', 'MAZE', 'MEADOW', 'MEDAL', 'MERCURY',
  'METEOR', 'MINE', 'MINT', 'MIRAGE', 'MIRROR', 'MIST', 'MOAT', 'MODEL',
  'MOLE', 'MONARCH', 'MONK', 'MONSOON', 'MOON', 'MORTAR', 'MOSAIC', 'MOSS',
  'MOTH', 'MOUNT', 'MOUSE', 'MUG', 'MUSEUM', 'MYTH',
  // N–Z polysemous & classic hooks
  'NAIL', 'NEBULA', 'NEEDLE', 'NET', 'NETWORK', 'NEXUS', 'NIGHT', 'NINJA',
  'NOBLE', 'NODE', 'NOMAD', 'NOTE', 'NOVEL', 'OASIS', 'OBELISK', 'OCEAN',
  'OCTAVE', 'OIL', 'OLIVE', 'OMEN', 'OPAL', 'OPERA', 'ORANGE', 'ORBIT',
  'ORCHARD', 'ORGAN', 'OUTLAW', 'OUTPOST', 'OWL', 'PADDLE', 'PALACE', 'PALETTE',
  'PALM', 'PAN', 'PANORAMA', 'PAPER', 'PARACHUTE', 'PARADOX', 'PARK', 'PASS',
  'PASSPORT', 'PATCH', 'PATROL', 'PATTERN', 'PEAK', 'PEARL', 'PEBBLE', 'PENDULUM',
  'PENNANT', 'PEPPER', 'PHANTOM', 'PHOENIX', 'PIANO', 'PIE', 'PILLAR', 'PILOT',
  'PIN', 'PINE', 'PIPE', 'PIRATE', 'PISTON', 'PITCH', 'PIVOT', 'PLANE',
  'PLANET', 'PLATE', 'PLAY', 'PLAZA', 'PLEDGE', 'PLOT', 'PLUME', 'POCKET',
  'POINT', 'POISON', 'POLE', 'POOL', 'PORT', 'PORTAL', 'PORTRAIT', 'POST',
  'POTION', 'POUND', 'POWDER', 'PRAIRIE', 'PRESS', 'PRINCE', 'PRISM', 'PRIZE',
  'PROPHET', 'PULSE', 'PUMPKIN', 'PUPIL', 'PUZZLE', 'PYRAMID', 'QUARRY', 'QUARTZ',
  'QUEEN', 'QUEST', 'QUIVER', 'RABBIT', 'RACKET', 'RADAR', 'RAFT', 'RAIN',
  'RAVEN', 'RAY', 'RAZOR', 'REALM', 'REBEL', 'REEF', 'RELIC', 'RIBBON',
  'RIDDLE', 'RIDGE', 'RING', 'RIPPLE', 'RIVAL', 'RIVER', 'ROBIN', 'ROBOT',
  'ROCK', 'ROCKET', 'ROOT', 'ROSE', 'ROTOR', 'ROUND', 'ROW', 'RULER',
  'RUNE', 'SABER', 'SADDLE', 'SAFARI', 'SAIL', 'SALOON', 'SALT', 'SANCTUARY',
  'SAND', 'SAPPHIRE', 'SATURN', 'SCALE', 'SCEPTER', 'SCHOLAR', 'SCHOOL', 'SCORPION',
  'SCOUT', 'SCREEN', 'SCROLL', 'SEAL', 'SENTINEL', 'SERPENT', 'SHADOW', 'SHARD',
  'SHARK', 'SHELL', 'SHIELD', 'SHIP', 'SHORE', 'SHOT', 'SHRINE', 'SIGNAL',
  'SILK', 'SILVER', 'SINK', 'SIREN', 'SKETCH', 'SKULL', 'SKY', 'SLATE',
  'SLEIGH', 'SLIP', 'SMOKE', 'SNARE', 'SNOW', 'SOLAR', 'SONAR', 'SOUL',
  'SOUND', 'SPACE', 'SPARK', 'SPEAR', 'SPECTER', 'SPELL', 'SPHERE', 'SPHINX',
  'SPIDER', 'SPIKE', 'SPINE', 'SPIRIT', 'SPOT', 'SPRING', 'SPUR', 'SPY',
  'SQUARE', 'STAGE', 'STAMP', 'STAR', 'STATE', 'STATUE', 'STEAM', 'STEEL',
  'STEM', 'STICK', 'STOCK', 'STONE', 'STORM', 'STRAND', 'STRAW', 'STREAM',
  'STRIKE', 'STRING', 'SUB', 'SUIT', 'SUMMIT', 'SUN', 'SUNDIAL', 'SURGE',
  'SWAN', 'SWARM', 'SWING', 'SWITCH', 'SWORD', 'SYMBOL', 'TABLE', 'TABLET',
  'TAG', 'TAIL', 'TALON', 'TANGO', 'TAP', 'TAPESTRY', 'TARGET', 'TAVERN',
  'TEMPEST', 'TEMPLE', 'TENT', 'THORN', 'THREAD', 'THRONE', 'THUNDER', 'TICK',
  'TIDE', 'TIE', 'TIGER', 'TIMBER', 'TIME', 'TITAN', 'TOKEN', 'TOMB',
  'TOOTH', 'TORCH', 'TORNADO', 'TOTEM', 'TOWER', 'TRACK', 'TRAIL', 'TRAIN',
  'TRAP', 'TREASURE', 'TREATY', 'TRENCH', 'TRIDENT', 'TRIGGER', 'TRIP', 'TROPHY',
  'TRUMPET', 'TRUNK', 'TUBE', 'TUNNEL', 'TURRET', 'TUSK', 'TWILIGHT', 'TYPHOON',
  'UMBRELLA', 'UNICORN', 'VALLEY', 'VAMPIRE', 'VAULT', 'VELVET', 'VENOM', 'VESSEL',
  'VIKING', 'VINE', 'VIPER', 'VISOR', 'VOLCANO', 'VORTEX', 'VOYAGE', 'VULTURE',
  'WAGON', 'WAKE', 'WALL', 'WARDEN', 'WATCH', 'WATER', 'WAVE', 'WEB',
  'WEDGE', 'WELL', 'WHALE', 'WHEEL', 'WHIP', 'WHISPER', 'WILLOW', 'WIND',
  'WING', 'WITCH', 'WIZARD', 'WOLF', 'WREATH', 'WRENCH', 'YACHT', 'YARD',
  'ZEPHYR', 'ZODIAC',
];

const TECH_WORDS: readonly string[] = [
  'ALGORITHM', 'ANALOG', 'ANTENNA', 'API', 'ARRAY', 'ASTEROID', 'ATOM', 'AVATAR',
  'BANDWIDTH', 'BATTERY', 'BINARY', 'BIT', 'BROWSER', 'BUFFER', 'BUG', 'BYTE',
  'CACHE', 'CAPSULE', 'CHIP', 'CIPHER', 'CLIENT', 'CLONE', 'CLUSTER', 'CODE',
  'COMPILER', 'CONSOLE', 'CORE', 'COSMOS', 'CURSOR', 'CYBER', 'DAEMON', 'DATA',
  'DEBUG', 'DECODE', 'DIGITAL', 'DIODE', 'DISK', 'DOMAIN', 'DRONE', 'ECHO',
  'ELECTRON', 'ENCRYPT', 'FIBER', 'FIREWALL', 'FIRMWARE', 'FLUX', 'FREQUENCY', 'FUSION',
  'GADGET', 'GALAXY', 'GATEWAY', 'GIGABYTE', 'GLITCH', 'GRAVITY', 'GRID', 'HACKER',
  'HARDWARE', 'HOLOGRAM', 'HOST', 'HYPERLINK', 'IMPULSE', 'INTERFACE', 'ISOTOPE', 'KERNEL',
  'LASER', 'LATENCY', 'LAUNCH', 'LED', 'LOGIC', 'MAINFRAME', 'MATRIX', 'MEMORY',
  'MESH', 'MICROCHIP', 'MODEM', 'MODULE', 'MONITOR', 'NEBULA', 'NETWORK', 'NEURAL',
  'NODE', 'ORBIT', 'PACKET', 'PATCH', 'PAYLOAD', 'PHOTON', 'PIXEL', 'PLASMA',
  'PORTAL', 'PRISM', 'PROBE', 'PROTOCOL', 'PROXY', 'PULSAR', 'QUANTUM', 'QUASAR',
  'RADAR', 'REACTOR', 'RELAY', 'ROBOT', 'ROCKET', 'ROUTER', 'SATELLITE', 'SCANNER',
  'SCRIPT', 'SENSOR', 'SERVER', 'SIGNAL', 'SILICON', 'SOCKET', 'SOLAR', 'SONAR',
  'SPECTRUM', 'SYNTAX', 'TELEMETRY', 'TERMINAL', 'THREAD', 'TOKEN', 'TURBINE', 'VECTOR',
  'VIRTUAL', 'VOLT', 'VORTEX', 'WIDGET', 'WIRELESS', 'ZENITH',
];


const TRAVEL_WORDS: readonly string[] = [
  'AIRPORT', 'ALMOND', 'ALPINE', 'AMBER', 'APRICOT', 'ARCHIPELAGO', 'AROMA', 'AVENUE',
  'AVOCADO', 'BACKPACK', 'BAGEL', 'BAGUETTE', 'BAKERY', 'BALSAMIC', 'BANANA', 'BANQUET',
  'BARISTA', 'BASIL', 'BAZAAR', 'BEACH', 'BISTRO', 'BOARDWALK', 'BOULEVARD', 'BOUTIQUE',
  'BRIOCHE', 'BROTH', 'BRUNCH', 'BUFFET', 'BUNGALOW', 'CABANA', 'CAFE', 'CALDERA',
  'CAMPSITE', 'CAPPUCCINO', 'CARAMEL', 'CARAVAN', 'CARDAMOM', 'CASHEW', 'CATHEDRAL', 'CAVIAR',
  'CHAI', 'CHALET', 'CHAMPAGNE', 'CHARTER', 'CHATEAU', 'CHEDDAR', 'CHERRY', 'CHESTNUT',
  'CHILI', 'CHOCOLATE', 'CHURRO', 'CINNAMON', 'CITRUS', 'CLOVE', 'COCKTAIL', 'COCOA',
  'COCONUT', 'COFFEE', 'CONCIERGE', 'CORIANDER', 'COURTYARD', 'CRANBERRY', 'CREPE', 'CROISSANT',
  'CRUISE', 'CUISINE', 'CUMIN', 'CURRY', 'CUSTARD', 'CUSTOMS', 'DELI', 'DEPARTURE',
  'DESSERT', 'DETOUR', 'DINER', 'DUMPLING', 'EMBASSY', 'ESPRESSO', 'EXCURSION', 'EXPEDITION',
  'FIG', 'FONDUE', 'FRONTIER', 'GALLEY', 'GARLIC', 'GELATO', 'GINGER', 'GONDOLA',
  'GOURMET', 'GRANOLA', 'GROCERY', 'GUAVA', 'GUIDEBOOK', 'HARVEST', 'HAZELNUT', 'HIGHWAY',
  'HINTERLAND', 'HOSTEL', 'HOTEL', 'ITINERARY', 'JALAPENO', 'JAM', 'JASMINE', 'JOURNEY',
  'KAYAK', 'KIWI', 'LANDMARK', 'LATTE', 'LAVENDER', 'LAYOVER', 'LEMON', 'LOAF',
  'LOBSTER', 'LUGGAGE', 'MACARON', 'MANGO', 'MARZIPAN', 'MATCHA', 'MENU', 'METROPOLIS',
  'MOCHA', 'MONUMENT', 'MOZZARELLA', 'MUFFIN', 'MUSHROOM', 'NECTAR', 'NOODLE', 'NUTMEG',
  'OASIS', 'OLIVE', 'OMELET', 'ORCHARD', 'OREGANO', 'OYSTER', 'PAELLA', 'PAGODA',
  'PALACE', 'PANCAKE', 'PANINI', 'PANORAMA', 'PAPAYA', 'PAPRIKA', 'PARADISE', 'PARMESAN',
  'PASSPORT', 'PASTA', 'PASTRY', 'PATIO', 'PEACH', 'PEANUT', 'PEAR', 'PECAN',
  'PENINSULA', 'PEPPER', 'PESTO', 'PICNIC', 'PIER', 'PINEAPPLE', 'PISTACHIO', 'PIZZA',
  'PLAZA', 'POMEGRANATE', 'PORT', 'POSTCARD', 'PRETZEL', 'PROMENADE', 'PROVINCE', 'PUMPKIN',
  'QUICHE', 'RAILWAY', 'RAMEN', 'RASPBERRY', 'RECIPE', 'REEF', 'RESORT', 'RISOTTO',
  'RIVIERA', 'ROADTRIP', 'ROSEMARY', 'ROUTE', 'RUNWAY', 'SAFARI', 'SAFFRON', 'SAGE',
  'SALMON', 'SALSA', 'SANDWICH', 'SAVANNA', 'SCONE', 'SEAPORT', 'SESAME', 'SHERBET',
  'SHORELINE', 'SKYLINE', 'SORBET', 'SOUFFLE', 'SOUVENIR', 'SPICE', 'STRAIT', 'SUBWAY',
  'SUITCASE', 'SUMMIT', 'SUNRISE', 'SUSHI', 'SYRUP', 'TACO', 'TAHINI', 'TANGERINE',
  'TAPAS', 'TART', 'TAVERN', 'TAXI', 'TEMPLE', 'TERRACE', 'THYME', 'TIRAMISU',
  'TOAST', 'TOFFEE', 'TRAM', 'TREK', 'TROPICS', 'TRUFFLE', 'TUNDRA', 'TURMERIC',
  'VALLEY', 'VANILLA', 'VERANDA', 'VILLA', 'VINEGAR', 'VINEYARD', 'VISA', 'VISTA',
  'VOLCANO', 'VOYAGE', 'WAFFLE', 'WALNUT', 'WATERFALL', 'WAYPOINT', 'WHARF', 'ZEST',
];

export const WORD_PACKS: Record<BuiltInPackId, PackInfo> = {
  classic: {
    id: 'classic',
    name: 'Classic Dossier',
    tagline: 'Timeless double-meaning words for sharp spy clues',
    words: CLASSIC_WORDS,
  },
  tech: {
    id: 'tech',
    name: 'Tech & Sci-Fi',
    tagline: 'Computing, engineering, cosmos & cyber signals',
    words: TECH_WORDS,
  },
  pop_culture: {
    id: 'pop_culture',
    name: 'Movies & TV',
    tagline: 'Blockbusters, binge-worthy shows, heroes & villains',
    words: MOVIES_TV_WORDS,
  },
  travel: {
    id: 'travel',
    name: 'Food & Travel',
    tagline: 'World flavors, landmarks & expeditions',
    words: TRAVEL_WORDS,
  },
};

export const ALL_PACK_IDS: readonly BuiltInPackId[] = ['pop_culture', 'classic', 'tech', 'travel'];

export const CUSTOM_WORD_LIMIT = 400;
export const CUSTOM_WORD_REGEX = /^[A-Z0-9][A-Z0-9 '&.-]{0,17}$/;

export function getPackName(id: PackId): string {
  if (id === 'custom') return 'Custom Pack';
  return WORD_PACKS[id]?.name ?? id;
}

/**
 * Normalizes pasted custom words: splits on newlines/commas/semicolons, uppercases,
 * collapses whitespace, enforces an allow-list pattern, dedupes, and caps the count.
 */
export function sanitizeCustomWords(raw: string | readonly string[]): string[] {
  const parts = typeof raw === 'string' ? raw.split(/[\n,;]+/) : raw;
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of parts) {
    if (typeof part !== 'string') continue;
    const word = part.trim().replace(/\s+/g, ' ').toUpperCase();
    if (!CUSTOM_WORD_REGEX.test(word) || seen.has(word)) continue;
    seen.add(word);
    out.push(word);
    if (out.length >= CUSTOM_WORD_LIMIT) break;
  }
  return out;
}

export function getWordPool(packIds: readonly PackId[], customWords: readonly string[] = []): string[] {
  const unique = new Set<string>();
  const builtIns = packIds.filter((id): id is BuiltInPackId => id !== 'custom' && id in WORD_PACKS);
  for (const id of builtIns) {
    for (const word of WORD_PACKS[id].words) {
      unique.add(word.toUpperCase());
    }
  }
  if (packIds.includes('custom')) {
    for (const word of sanitizeCustomWords(customWords)) {
      unique.add(word);
    }
  }
  // Guarantee enough words for a full board.
  if (unique.size < 25) {
    for (const word of WORD_PACKS.classic.words) {
      unique.add(word);
    }
  }
  return Array.from(unique);
}

/**
 * Deals 25 unique uppercase words balanced evenly across all selected packs.
 * When multiple packs are chosen (e.g., Movies & TV + Classic), each pack receives
 * an equal share of the board (e.g., 12–13 each) and forms its own synergy clusters
 * so one tag-dense pack can never crowd out the others.
 */
export function dealWords(
  packIds: readonly PackId[],
  excludeWords: readonly string[] = [],
  count = 25,
  customWords: readonly string[] = [],
): string[] {
  const cleanCustom = packIds.includes('custom') ? sanitizeCustomWords(customWords) : [];
  const builtIns = packIds.filter((id): id is BuiltInPackId => id !== 'custom' && id in WORD_PACKS);

  const packPools: string[][] = builtIns.map((id) =>
    Array.from(new Set(WORD_PACKS[id].words.map((w) => w.toUpperCase()))),
  );
  if (cleanCustom.length > 0) {
    packPools.push(cleanCustom);
  }

  // Single pack (or empty fallback): delegate directly to synergy dealer.
  if (packPools.length <= 1) {
    const pool = getWordPool(packIds, customWords);
    return dealSynergyWords(pool, excludeWords, count, cleanCustom);
  }

  // Multi-pack balanced quota: distribute slots evenly with randomized remainder.
  const orderedPools = secureShuffle(packPools);
  const baseShare = Math.floor(count / orderedPools.length);
  const remainder = count % orderedPools.length;

  const picked: string[] = [];
  const excludedBase = excludeWords.map((w) => w.toUpperCase());

  for (let i = 0; i < orderedPools.length; i += 1) {
    const pool = orderedPools[i]!;
    const target = Math.min(baseShare + (i < remainder ? 1 : 0), count - picked.length, pool.length);
    if (target <= 0) continue;

    const alreadyPicked = [...excludedBase, ...picked];
    const slice = dealSynergyWords(pool, alreadyPicked, target);
    for (const w of slice) {
      if (!picked.includes(w) && picked.length < count) {
        picked.push(w);
      }
    }
  }

  // If a small custom pack couldn't fill its full share, top up evenly from combined pool.
  if (picked.length < count) {
    const fullPool = getWordPool(packIds, customWords);
    const remaining = dealSynergyWords(fullPool, [...excludedBase, ...picked], count - picked.length);
    for (const w of remaining) {
      if (!picked.includes(w) && picked.length < count) {
        picked.push(w);
      }
    }
  }

  return secureShuffle(picked.slice(0, count));
}
