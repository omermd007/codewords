import { secureShuffle } from './crypto';
import { MOVIES_TV_WORDS } from './moviesPack';
import type { BuiltInPackId, PackId } from './types';

export interface PackInfo {
  id: BuiltInPackId;
  name: string;
  tagline: string;
  words: readonly string[];
}

const CLASSIC_WORDS: readonly string[] = [
  'ANCHOR', 'APPLE', 'ARCH', 'ATLAS', 'AUTUMN', 'BADGE', 'BALANCE', 'BALLOON',
  'BAMBOO', 'BANNER', 'BARREL', 'BASIN', 'BASKET', 'BEACON', 'BEAR', 'BELL',
  'BELT', 'BENCH', 'BERRY', 'BLADE', 'BLANKET', 'BLAZE', 'BLOSSOM', 'BOARD',
  'BOLT', 'BOND', 'BONFIRE', 'BOOK', 'BOOT', 'BORDER', 'BOTTLE', 'BOULDER',
  'BOW', 'BRANCH', 'BRASS', 'BREEZE', 'BRICK', 'BRIDGE', 'BROOM', 'BRUSH',
  'BUBBLE', 'BUCKET', 'BUCKLE', 'BUDGET', 'BUFFALO', 'BUGLE', 'BULB', 'BULLET',
  'BUNDLE', 'BUNK', 'CABIN', 'CABLE', 'CACTUS', 'CAGE', 'CAKE', 'CALENDAR',
  'CAMEL', 'CAMP', 'CANAL', 'CANDLE', 'CANNON', 'CANOE', 'CANOPY', 'CANVAS',
  'CANYON', 'CAPE', 'CAPTAIN', 'CARBON', 'CARD', 'CARGO', 'CARPET', 'CARRIAGE',
  'CASTLE', 'CEDAR', 'CELLAR', 'CHAIN', 'CHALK', 'CHAMBER', 'CHANNEL', 'CHAPEL',
  'CHARCOAL', 'CHARM', 'CHART', 'CHEST', 'CHIME', 'CHIMNEY', 'CHISEL', 'CHORD',
  'CIDER', 'CIRCLE', 'CIRCUIT', 'CITADEL', 'CLAMP', 'CLAW', 'CLAY', 'CLIFF',
  'CLOAK', 'CLOCK', 'CLOUD', 'CLOVER', 'COACH', 'COAL', 'COAST', 'COBALT',
  'COBRA', 'COIN', 'COLLAR', 'COLONY', 'COLUMN', 'COMET', 'COMPASS', 'CONCERT',
  'CONDOR', 'CONDUIT', 'COPPER', 'CORAL', 'CORD', 'CORK', 'CORNER', 'CORRIDOR',
  'COTTON', 'COUGAR', 'COUNCIL', 'COUNTER', 'COURT', 'COVE', 'CRADLE', 'CRANE',
  'CRATE', 'CRATER', 'CREEK', 'CREST', 'CRICKET', 'CRIMSON', 'CROWN', 'CRUISE',
  'CRUMB', 'CRYSTAL', 'CUBE', 'CURTAIN', 'CUSHION', 'DAGGER', 'DAISY', 'DAM',
  'DART', 'DAWN', 'DECK', 'DECOY', 'DELTA', 'DEN', 'DESERT', 'DESK',
  'DIAL', 'DIAMOND', 'DICE', 'DOCK', 'DOME', 'DOMINO', 'DOSSIER', 'DOVE',
  'DRAFT', 'DRAGON', 'DRAIN', 'DRAWER', 'DRIFT', 'DRILL', 'DRUM', 'DUNE',
  'DUSK', 'DUST', 'EAGLE', 'ECLIPSE', 'EDGE', 'ELBOW', 'ELM', 'EMBER',
  'EMBLEM', 'EMERALD', 'EMPIRE', 'ENGINE', 'ENVELOPE', 'EPOCH', 'EQUATOR', 'ESCORT',
  'ESTATE', 'FABLE', 'FABRIC', 'FALCON', 'FAN', 'FANG', 'FARM', 'FEATHER',
  'FENCE', 'FERN', 'FERRY', 'FIBER', 'FIELD', 'FIGURE', 'FILTER', 'FINCH',
  'FINGER', 'FJORD', 'FLAG', 'FLAME', 'FLANK', 'FLARE', 'FLASK', 'FLEET',
  'FLINT', 'FLOCK', 'FLOOD', 'FLUTE', 'FOAM', 'FOCUS', 'FOG', 'FOIL',
  'FORGE', 'FORK', 'FORT', 'FOSSIL', 'FOUNTAIN', 'FOX', 'FRAME', 'FROST',
  'FUNNEL', 'FURNACE', 'FUSE', 'GALE', 'GALLERY', 'GAMBIT', 'GARDEN', 'GARLAND',
  'GARNET', 'GATE', 'GAUGE', 'GAZE', 'GEAR', 'GEM', 'GEYSER', 'GHOST',
  'GIANT', 'GLACIER', 'GLADE', 'GLASS', 'GLEAM', 'GLIDER', 'GLOBE', 'GLOVE',
  'GOGGLES', 'GOLD', 'GORGE', 'GRAIN', 'GRANITE', 'GRAPE', 'GRAVEL', 'GRIFFIN',
  'GROVE', 'GUARD', 'GUILD', 'GULF', 'HAMMER', 'HAMMOCK', 'HARBOR', 'HARP',
  'HARVEST', 'HATCH', 'HAWK', 'HAZEL', 'HEARTH', 'HELM', 'HELMET', 'HERALD',
  'HERON', 'HINGE', 'HIVE', 'HOLLOW', 'HONEY', 'HOOD', 'HOOK', 'HORIZON',
  'HORN', 'HOUND', 'HOURGLASS', 'HULL', 'HUMMINGBIRD', 'HUT', 'ICEBERG', 'ICON',
  'IGLOO', 'INDEX', 'INDIGO', 'INGOT', 'INK', 'INLET', 'ISLAND', 'IVORY',
  'IVY', 'JACKAL', 'JACKET', 'JADE', 'JAR', 'JASPER', 'JAW', 'JET',
  'JEWEL', 'JIGSAW', 'JOCKEY', 'JOURNAL', 'JUGGLER', 'JUNGLE', 'JUNIPER', 'KEEL',
  'KETTLE', 'KEY', 'KEYSTONE', 'KILN', 'KINGDOM', 'KITE', 'KNIGHT', 'KNOT',
  'LABYRINTH', 'LACE', 'LADDER', 'LAGOON', 'LAMP', 'LANCE', 'LANTERN', 'LAPEL',
  'LARK', 'LASSO', 'LATCH', 'LAVA', 'LAWN', 'LEAF', 'LEAGUE', 'LEDGER',
  'LENS', 'LEOPARD', 'LEVER', 'LIBRARY', 'LIGHTHOUSE', 'LILAC', 'LIME', 'LINEN',
  'LINK', 'LION', 'LOCKET', 'LODGE', 'LOOM', 'LOOP', 'LOTUS', 'LOUNGE',
  'LUTE', 'LYNX', 'MAGNET', 'MAGPIE', 'MAIL', 'MALLET', 'MAMMOTH', 'MANOR',
  'MANTLE', 'MAPLE', 'MARBLE', 'MARCH', 'MARGIN', 'MARINA', 'MARKER', 'MARKET',
  'MARSH', 'MASK', 'MAST', 'MATCH', 'MAZE', 'MEADOW', 'MEDAL', 'MERCURY',
  'MESA', 'METEOR', 'MINT', 'MIRAGE', 'MIRROR', 'MIST', 'MITTEN', 'MOAT',
  'MONARCH', 'MONK', 'MONOLITH', 'MONSOON', 'MOON', 'MOOSE', 'MORTAR', 'MOSAIC',
  'MOSS', 'MOTH', 'MOUND', 'MULE', 'MURAL', 'MUSEUM', 'MUSTARD', 'MYTH',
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
 * Deals 25 unique uppercase words from selected packs.
 * Prefers excluding words from `excludeWords` (e.g., previous board during consensus refresh).
 */
export function dealWords(
  packIds: readonly PackId[],
  excludeWords: readonly string[] = [],
  count = 25,
  customWords: readonly string[] = [],
): string[] {
  const pool = getWordPool(packIds, customWords);
  const excluded = new Set(excludeWords.map((w) => w.toUpperCase()));
  const fresh = pool.filter((word) => !excluded.has(word));

  // Guarantee the group's custom words actually show up when mixed with big packs.
  const hasCustom = packIds.includes('custom');
  const hasOthers = packIds.some((id) => id !== 'custom');
  if (hasCustom && hasOthers) {
    const customSet = new Set(sanitizeCustomWords(customWords));
    const customFresh = secureShuffle(fresh.filter((w) => customSet.has(w)));
    const quota = Math.min(customFresh.length, 10);
    const picked = customFresh.slice(0, quota);
    const rest = secureShuffle(fresh.filter((w) => !picked.includes(w)));
    const combined = [...picked, ...rest].slice(0, count);
    if (combined.length >= count) {
      return secureShuffle(combined);
    }
  }

  if (fresh.length >= count) {
    return secureShuffle(fresh).slice(0, count);
  }

  const remainder = pool.filter((word) => excluded.has(word));
  const combined = [...secureShuffle(fresh), ...secureShuffle(remainder)];
  return combined.slice(0, count);
}
