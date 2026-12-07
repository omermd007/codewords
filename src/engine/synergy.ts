import { secureRandomInt, secureShuffle } from './crypto';
import { MOVIES_WORD_TAGS } from './moviesPack';
import type { CardColor, Team } from './types';

/**
 * Curated semantic hooks for Classic, Tech, and Travel words so boards across
 * every pack form natural 2–4 card clue clusters, cross-bridges, and decoy traps.
 */
const THEME_TAG_LISTS: Record<string, readonly string[]> = {
  sea: [
    'ANCHOR', 'BEACH', 'BOAT', 'CANAL', 'CAPTAIN', 'CLAM', 'COAST', 'CORAL',
    'COVE', 'CREEK', 'CRUISE', 'DELTA', 'DOCK', 'FERRY', 'FISH', 'FLEET',
    'FLOOD', 'FOAM', 'GONDOLA', 'GULF', 'HARBOR', 'HULL', 'ICEBERG', 'INLET',
    'ISLAND', 'KAYAK', 'KEEL', 'LAGOON', 'LIGHTHOUSE', 'LOBSTER', 'MARINA',
    'OASIS', 'OCEAN', 'OYSTER', 'PADDLE', 'PEARL', 'PENINSULA', 'PIER', 'POOL',
    'PORT', 'RAFT', 'REEF', 'RIPPLE', 'RIVER', 'SAIL', 'SALMON', 'SALT',
    'SAND', 'SEAPORT', 'SHARK', 'SHELL', 'SHIP', 'SHORE', 'SHORELINE', 'SINK',
    'SIREN', 'STRAIT', 'STREAM', 'SUB', 'SURGE', 'SWAN', 'TIDE', 'TRIDENT',
    'TROPICS', 'VESSEL', 'VIKING', 'VOYAGE', 'WAKE', 'WATER', 'WATERFALL',
    'WAVE', 'WELL', 'WHALE', 'WHARF', 'YACHT',
  ],
  sky: [
    'AIRPORT', 'BALLOON', 'BREEZE', 'CLOUD', 'COMET', 'DAWN', 'DUSK', 'EAGLE',
    'ECLIPSE', 'FALCON', 'FEATHER', 'FLARE', 'FOG', 'GALE', 'GLIDE', 'HAWK',
    'HORIZON', 'JET', 'JETPACK', 'KITE', 'LARK', 'METEOR', 'MIST', 'MONSOON',
    'MOON', 'NEBULA', 'NIGHT', 'ORBIT', 'OWL', 'PANORAMA', 'PARACHUTE',
    'PHOENIX', 'PILOT', 'PLANE', 'PLANET', 'PLUME', 'RAIN', 'RAVEN', 'RAY',
    'ROBIN', 'ROCKET', 'RUNWAY', 'SATELLITE', 'SKY', 'SKYLINE', 'SNOW', 'SOLAR',
    'STAR', 'STORM', 'SUN', 'SUNRISE', 'TEMPEST', 'THUNDER', 'TORNADO',
    'TWILIGHT', 'TYPHOON', 'UMBRELLA', 'VULTURE', 'WIND', 'WING', 'ZEPHYR',
  ],
  nature: [
    'ALMOND', 'ALPINE', 'APPLE', 'AUTUMN', 'BAMBOO', 'BARK', 'BERRY', 'BRANCH',
    'CACTUS', 'CLOVER', 'CRATER', 'DAISY', 'DESERT', 'DUNE', 'EMBER', 'FALL',
    'FIELD', 'FLAME', 'FLOWER', 'FOREST', 'FROST', 'GARDEN', 'GEYSER',
    'GLACIER', 'GORGE', 'GRAIN', 'GRANITE', 'GRAPE', 'GRASS', 'GROVE', 'HAZEL',
    'HINTERLAND', 'HONEY', 'ICE', 'ISLAND', 'IVY', 'JUNGLE', 'LAVA', 'LEAF',
    'LEMON', 'LIME', 'LOTUS', 'MAPLE', 'MARSH', 'MEADOW', 'MINT', 'MOSS',
    'MOUNT', 'OASIS', 'OLIVE', 'ORCHARD', 'PALM', 'PEACH', 'PEAK', 'PEBBLE',
    'PINE', 'PRAIRIE', 'PUMPKIN', 'QUARRY', 'RIDGE', 'ROCK', 'ROOT', 'ROSE',
    'SAVANNA', 'SHARD', 'SPRING', 'STEM', 'STONE', 'STRAND', 'SUMMIT',
    'THORN', 'TIMBER', 'TRAIL', 'TREK', 'TUNDRA', 'VALLEY', 'VINE',
    'VOLCANO', 'WILLOW',
  ],
  animal: [
    'ANTENNA', 'BEAR', 'BUFFALO', 'BUG', 'CLAW', 'COBRA', 'CORAL', 'CRANE',
    'CRICKET', 'DOVE', 'DRAGON', 'DUCK', 'EAGLE', 'FALCON', 'FANG', 'FEATHER',
    'FISH', 'FLOCK', 'FOX', 'GRIFFIN', 'HAWK', 'HIVE', 'HOUND', 'HORN',
    'JOCKEY', 'LEOPARD', 'LION', 'LYNX', 'MAMMOTH', 'MOLE', 'MOTH', 'MOUSE',
    'OWL', 'PEARL', 'PHOENIX', 'PLUME', 'PONY', 'RABBIT', 'RAVEN', 'ROBIN',
    'SADDLE', 'SAFARI', 'SALMON', 'SCORPION', 'SEAL', 'SERPENT', 'SHARK',
    'SHELL', 'SPIDER', 'SWAN', 'SWARM', 'TAIL', 'TALON', 'TIGER', 'TOOTH',
    'TUSK', 'UNICORN', 'VENOM', 'VIPER', 'VULTURE', 'WEB', 'WHALE', 'WING',
    'WOLF',
  ],
  royal: [
    'ARCH', 'BANNER', 'CASTLE', 'CHAPEL', 'CHATEAU', 'COLONNADE', 'COLONY',
    'COUNCIL', 'COURT', 'CREST', 'CROWN', 'EMPIRE', 'ESTATE', 'FORT', 'GARNET',
    'GATE', 'GOLD', 'GUARD', 'GUILD', 'HERALD', 'IVORY', 'JEWEL', 'KING',
    'KNIGHT', 'LANCE', 'MANOR', 'MANTLE', 'MEDAL', 'MOAT', 'MONARCH', 'NOBLE',
    'OBELISK', 'PALACE', 'PARLOR', 'PEARL', 'PLAZA', 'PRINCE', 'QUEEN', 'REALM',
    'REIGN', 'RELIC', 'RING', 'ROBE', 'ROOK', 'RUBY', 'RULER', 'SANCTUARY',
    'SAPPHIRE', 'SCEPTER', 'SEAL', 'SENTINEL', 'SHIELD', 'SHRINE', 'SILVER',
    'STATUE', 'SWORD', 'TAPESTRY', 'TEMPLE', 'THRONE', 'TITAN', 'TOMB',
    'TOWER', 'TREASURE', 'TREATY', 'TROPHY', 'VAULT', 'VELVET',
  ],
  combat: [
    'ARCH', 'ARROW', 'BADGE', 'BARREL', 'BLADE', 'BLAZE', 'BOLT', 'BOW',
    'BULLET', 'CAMP', 'CANNON', 'CAPTAIN', 'CHARGE', 'CLAW', 'CLUB', 'DAGGER',
    'DART', 'DECOY', 'DRILL', 'FLANK', 'FLARE', 'FLEET', 'FOIL', 'FORGE',
    'FORT', 'FUSE', 'GAMBIT', 'GUARD', 'HAMMER', 'HELMET', 'HOOK', 'LANCE',
    'LASER', 'MINE', 'NINJA', 'OUTLAW', 'OUTPOST', 'PATROL', 'PISTOL',
    'PIRATE', 'QUARRY', 'QUIVER', 'RADAR', 'RAZOR', 'REBEL', 'RIVAL',
    'SABER', 'SCOUT', 'SENTINEL', 'SHARD', 'SHIELD', 'SHOT', 'SNARE',
    'SPEAR', 'SPIKE', 'SPY', 'SQUADRON', 'STEEL', 'STRIKE', 'SWORD', 'TARGET',
    'TRAP', 'TRENCH', 'TRIDENT', 'TRIGGER', 'TURRET', 'VIKING', 'WARDEN',
    'WHIP',
  ],
  magic: [
    'CANDLE', 'CAULDRON', 'CHARM', 'CLOAK', 'CRYSTAL', 'DRAGON', 'DUSK',
    'ECLIPSE', 'FABLE', 'GHOST', 'GIANT', 'GRIFFIN', 'HEX', 'HOLLOW',
    'HOURGLASS', 'ILLUSION', 'LABYRINTH', 'LANTERN', 'MASK', 'MAZE', 'MIRAGE',
    'MIRROR', 'MONK', 'MOON', 'MYTH', 'NIGHT', 'OMEN', 'ORACLE', 'PARADOX',
    'PHANTOM', 'PHOENIX', 'POISON', 'PORTAL', 'POTION', 'PRISM', 'PROPHET',
    'PUZZLE', 'QUEST', 'RELIC', 'RIDDLE', 'RING', 'RUNE', 'SCROLL', 'SHADOW',
    'SHRINE', 'SIREN', 'SKULL', 'SPECTER', 'SPELL', 'SPHINX', 'SPIRIT',
    'STAR', 'SYMBOL', 'TEMPEST', 'TOMB', 'TORCH', 'TOTEM', 'TWILIGHT',
    'UNICORN', 'VAMPIRE', 'WHISPER', 'WITCH', 'WIZARD', 'ZODIAC',
  ],
  craft: [
    'ANALOG', 'BALANCE', 'BARREL', 'BATTERY', 'BELT', 'BLOCK', 'BOARD',
    'BOLT', 'BOX', 'BRASS', 'BRICK', 'BRIDGE', 'BRUSH', 'BUCKET', 'BUCKLE',
    'BULB', 'BUTTON', 'CABLE', 'CANVAS', 'CARBON', 'CHAIN', 'CHALK', 'CHISEL',
    'CIRCUIT', 'CLAMP', 'CLAY', 'CLOCK', 'COAL', 'COIL', 'COMPASS', 'COPPER',
    'CORD', 'CORK', 'COTTON', 'CRANE', 'CUBE', 'DIAL', 'DOME', 'DRAIN',
    'DRILL', 'ENGINE', 'FABRIC', 'FAN', 'FIBER', 'FILE', 'FILTER', 'FLASK',
    'FOIL', 'FORGE', 'FORK', 'FRAME', 'FUEL', 'FUSE', 'GAUGE', 'GEAR',
    'GLASS', 'GLOVE', 'GOLD', 'GRANITE', 'HAMMER', 'HINGE', 'HOOK', 'IRON',
    'JAR', 'KEY', 'LACE', 'LADDER', 'LAMP', 'LATCH', 'LENS', 'LEVER',
    'LINE', 'LINK', 'LOCK', 'LOOM', 'MAGNET', 'MALLET', 'MARBLE', 'MATCH',
    'MINT', 'MORTAR', 'MOSAIC', 'MUG', 'NAIL', 'NEEDLE', 'NET', 'OIL',
    'PALETTE', 'PAN', 'PAPER', 'PATCH', 'PENDULUM', 'PIN', 'PIPE', 'PISTON',
    'PLATE', 'PLUME', 'POCKET', 'POLE', 'POST', 'POWDER', 'PRESS', 'PRISM',
    'PULLEY', 'QUARTZ', 'RAZOR', 'RIBBON', 'RING', 'ROTOR', 'RULER', 'SCALE',
    'SCREW', 'SEAL', 'SILK', 'SILVER', 'SKETCH', 'SLATE', 'SPARK', 'SPIKE',
    'SPRING', 'STAMP', 'STEAM', 'STEEL', 'STICK', 'STONE', 'STRING', 'SWITCH',
    'TABLE', 'TABLET', 'TAG', 'TAP', 'TAPESTRY', 'THREAD', 'TOOL', 'TORCH',
    'TRACK', 'TRAP', 'TRIGGER', 'TUBE', 'TURBINE', 'WEDGE', 'WHEEL', 'WRENCH',
  ],
  music: [
    'ACOUSTIC', 'BALLAD', 'BAND', 'BANJO', 'BAR', 'BEAT', 'BELL', 'BLUES',
    'BUGLE', 'CELLO', 'CHIME', 'CHORD', 'CHORUS', 'CONCERT', 'DANCE', 'DRUM',
    'DUET', 'ECHO', 'FLUTE', 'GALLERY', 'HARMONY', 'HARP', 'HORN', 'JAZZ',
    'JUGGLER', 'KEY', 'LINE', 'LUTE', 'MARCH', 'MELODY', 'NOTE', 'OCTAVE',
    'OPERA', 'ORGAN', 'PIANO', 'PITCH', 'PLAY', 'PULSE', 'QUARTET', 'RHYTHM',
    'RING', 'ROCK', 'SCALE', 'SCORE', 'SOLO', 'SOUND', 'STAGE', 'STRING',
    'SWING', 'TANGO', 'TEMPO', 'THEATER', 'TRACK', 'TRUMPET', 'TUNE', 'WHISPER',
  ],
  light: [
    'AMBER', 'BEACON', 'BLAZE', 'CANDLE', 'COBALT', 'CRYSTAL', 'DAWN',
    'DIAMOND', 'DUSK', 'ECLIPSE', 'EMBER', 'EMERALD', 'FIRE', 'FLAME',
    'FLARE', 'FLASH', 'FOCUS', 'GARNET', 'GEM', 'GLOW', 'GOLD', 'GREEN',
    'HALO', 'IGNITE', 'INDIGO', 'IVORY', 'JADE', 'LAMP', 'LANTERN', 'LASER',
    'LENS', 'LIGHT', 'LIGHTHOUSE', 'MIRROR', 'MOON', 'NEBULA', 'NIGHT', 'OPAL',
    'ORANGE', 'PEARL', 'PHOTON', 'PRISM', 'PULSE', 'QUARTZ', 'RAY', 'SAPPHIRE',
    'SHADOW', 'SHARD', 'SILVER', 'SOLAR', 'SPARK', 'SPECTRUM', 'STAR', 'SUN',
    'SUNDIAL', 'SUNRISE', 'TORCH', 'TWILIGHT',
  ],
  building: [
    'ARCH', 'BANK', 'BAR', 'BAZAAR', 'BISTRO', 'BRIDGE', 'BUNK', 'CABIN',
    'CAFE', 'CAMP', 'CANAL', 'CASTLE', 'CHAMBER', 'CHAPEL', 'CHATEAU',
    'CHIMNEY', 'COLUMN', 'CORNER', 'COTTAGE', 'COURTYARD', 'DAM', 'DEN',
    'DOCK', 'DOME', 'EMBASSY', 'ESTATE', 'FACTORY', 'FARM', 'FORT',
    'FOUNTAIN', 'GALLERY', 'GATE', 'HARBOR', 'HOSTEL', 'HOTEL', 'IGLOO',
    'LAB', 'LIBRARY', 'LIGHTHOUSE', 'LODGE', 'MANOR', 'MARKET', 'MILL',
    'MINE', 'MONUMENT', 'MUSEUM', 'OUTPOST', 'PAGODA', 'PALACE', 'PARK',
    'PATIO', 'PIER', 'PILLAR', 'PLAZA', 'PORT', 'PRISON', 'PYRAMID',
    'RESORT', 'RUIN', 'SALOON', 'SANCTUARY', 'SCHOOL', 'SHRINE', 'SKYLINE',
    'SPIRE', 'STADIUM', 'STAGE', 'TEMPLE', 'TENT', 'THEATER', 'TOMB',
    'TOWER', 'TUNNEL', 'TURRET', 'VAULT', 'VERANDA', 'VILLA', 'WALL',
    'WHARF', 'YARD',
  ],
  spy: [
    'AGENT', 'AVATAR', 'BADGE', 'BANK', 'BOND', 'CAPE', 'CARD', 'CASE',
    'CHIP', 'CIPHER', 'CLOAK', 'CODE', 'COVER', 'DAGGER', 'DECODE', 'DECOY',
    'DOSSIER', 'ENCRYPT', 'ENVELOPE', 'FILE', 'FINGER', 'GAMBIT', 'GLASS',
    'GLOVE', 'HACKER', 'HOOD', 'ICON', 'INDEX', 'INK', 'KEY', 'LASER',
    'LEDGER', 'LENS', 'LOCK', 'LOCKET', 'MAIL', 'MASK', 'MIRROR', 'MUG',
    'NETWORK', 'NOTE', 'OUTLAW', 'PASS', 'PASSPORT', 'PATCH', 'PATROL',
    'POCKET', 'POISON', 'PORTAL', 'PRINT', 'PROXY', 'RADAR', 'RELAY',
    'RIVAL', 'SAFE', 'SCANNER', 'SCOUT', 'SCREEN', 'SEAL', 'SECRET',
    'SENTINEL', 'SHADOW', 'SIGNAL', 'SILENT', 'SPY', 'STAMP', 'SUIT',
    'SWITCH', 'SYMBOL', 'TAG', 'TARGET', 'TOKEN', 'TRACK', 'TRAP', 'VAULT',
    'VISA', 'VISOR', 'WATCH', 'WHISPER',
  ],
  game: [
    'BALANCE', 'BOARD', 'BOW', 'CARD', 'CAST', 'CHECK', 'CHESS', 'CLUB',
    'COURT', 'CRICKET', 'CROWN', 'CUBE', 'CYCLE', 'DART', 'DECK', 'DIAMOND',
    'DICE', 'DOMINO', 'DRAFT', 'DRAW', 'FAIR', 'FIELD', 'FIGURE', 'FLAG',
    'GAMBIT', 'GAME', 'GOAL', 'HEART', 'JIGSAW', 'JOCKEY', 'JUGGLER', 'KING',
    'KNIGHT', 'LAP', 'LEAGUE', 'LUCK', 'MATCH', 'MAZE', 'MEDAL', 'NET',
    'PASS', 'PATCH', 'PENNANT', 'PIN', 'PITCH', 'PLAY', 'POINT', 'POOL',
    'PRIZE', 'PUZZLE', 'QUEEN', 'QUEST', 'RACKET', 'RIDDLE', 'RING', 'ROUND',
    'ROW', 'SCORE', 'SHOT', 'SPOT', 'SQUARE', 'STRIKE', 'SUIT', 'SWING',
    'TAG', 'TARGET', 'TICK', 'TIE', 'TOKEN', 'TRACK', 'TRAP', 'TRIP',
    'TROPHY', 'TURN', 'YARD',
  ],
  time: [
    'AUTUMN', 'CALENDAR', 'CLOCK', 'CYCLE', 'DATE', 'DAWN', 'DAY', 'DUSK',
    'ECLIPSE', 'EPOCH', 'FALL', 'FOSSIL', 'FUTURE', 'HISTORY', 'HOURGLASS',
    'MARCH', 'MINUTE', 'MOMENT', 'MONTH', 'NIGHT', 'OLD', 'OMEN', 'ORIGIN',
    'PAST', 'PENDULUM', 'RELIC', 'SEASON', 'SPRING', 'SUNDIAL', 'SUNRISE',
    'TICK', 'TIDE', 'TIME', 'TWILIGHT', 'WATCH',
  ],
  money: [
    'BALANCE', 'BANK', 'BAR', 'BILL', 'BOND', 'BUDGET', 'CAPITAL', 'CARD',
    'CHANGE', 'CHECK', 'CHIP', 'COIN', 'COUNTER', 'CREDIT', 'DIAMOND',
    'EMERALD', 'ESTATE', 'GOLD', 'GUILD', 'INGOT', 'JEWEL', 'LEDGER',
    'LOCKET', 'MARKET', 'MINE', 'MINT', 'NOTE', 'OPAL', 'PEARL', 'PIN',
    'POCKET', 'POUND', 'PRIZE', 'QUARTZ', 'RING', 'RUBY', 'SAFE',
    'SAPPHIRE', 'SILVER', 'STAMP', 'STOCK', 'TREASURE', 'VAULT',
  ],
  cyber: [
    'ALGORITHM', 'ANALOG', 'API', 'ARRAY', 'AVATAR', 'BANDWIDTH', 'BINARY',
    'BIT', 'BROWSER', 'BUFFER', 'BUG', 'BYTE', 'CACHE', 'CHIP', 'CIPHER',
    'CLIENT', 'CLONE', 'CLUSTER', 'CODE', 'COMPILER', 'CONSOLE', 'CORE',
    'CURSOR', 'CYBER', 'DAEMON', 'DATA', 'DEBUG', 'DECODE', 'DIGITAL',
    'DOMAIN', 'ENCRYPT', 'FIBER', 'FIREWALL', 'FIRMWARE', 'GATEWAY',
    'GIGABYTE', 'GLITCH', 'GRID', 'HACKER', 'HARDWARE', 'HOST', 'HYPERLINK',
    'INTERFACE', 'KERNEL', 'LATENCY', 'LOGIC', 'MAINFRAME', 'MATRIX',
    'MEMORY', 'MESH', 'MICROCHIP', 'MODEM', 'MODULE', 'MONITOR', 'NETWORK',
    'NEURAL', 'NODE', 'PACKET', 'PATCH', 'PIXEL', 'PORTAL', 'PROTOCOL',
    'PROXY', 'QUANTUM', 'RELAY', 'ROBOT', 'ROUTER', 'SCANNER', 'SCRIPT',
    'SERVER', 'SILICON', 'SOCKET', 'SYNTAX', 'TERMINAL', 'THREAD', 'TOKEN',
    'VIRTUAL', 'WIDGET', 'WIRELESS',
  ],
  space: [
    'ANTENNA', 'ASTEROID', 'ATOM', 'CAPSULE', 'COMET', 'COSMOS', 'CRATER',
    'DRONE', 'ECLIPSE', 'ELECTRON', 'FLUX', 'FUSION', 'GALAXY', 'GRAVITY',
    'HOLOGRAM', 'IMPULSE', 'ISOTOPE', 'LASER', 'LAUNCH', 'METEOR', 'NEBULA',
    'ORBIT', 'PAYLOAD', 'PHOTON', 'PLANET', 'PLASMA', 'PROBE', 'PULSAR',
    'QUANTUM', 'QUASAR', 'RADAR', 'REACTOR', 'ROCKET', 'SATELLITE', 'SATURN',
    'SENSOR', 'SIGNAL', 'SOLAR', 'SONAR', 'SPACE', 'SPECTRUM', 'STAR',
    'TELEMETRY', 'TURBINE', 'VECTOR', 'VORTEX', 'ZENITH',
  ],
  power: [
    'ANALOG', 'ANTENNA', 'BATTERY', 'BOLT', 'CABLE', 'CHARGE', 'CIRCUIT',
    'COIL', 'CORE', 'DIODE', 'DISK', 'ELECTRON', 'ENGINE', 'FIBER',
    'FREQUENCY', 'FUEL', 'FUSION', 'GADGET', 'GRID', 'HARDWARE', 'IMPULSE',
    'LASER', 'LED', 'MAGNET', 'MOTOR', 'PISTON', 'PLASMA', 'PULSE',
    'RADAR', 'REACTOR', 'RELAY', 'ROBOT', 'ROTOR', 'SENSOR', 'SIGNAL',
    'SOCKET', 'SOLAR', 'SPARK', 'STEAM', 'SURGE', 'SWITCH', 'TURBINE',
    'VOLT', 'WIRE',
  ],
  sweet: [
    'ALMOND', 'APPLE', 'APRICOT', 'BAGEL', 'BAKERY', 'BANANA', 'BERRY',
    'BRIOCHE', 'CAKE', 'CARAMEL', 'CHERRY', 'CHESTNUT', 'CHOCOLATE',
    'CHURRO', 'CINNAMON', 'CITRUS', 'COCOA', 'COCONUT', 'CRANBERRY',
    'CREPE', 'CROISSANT', 'CUSTARD', 'DESSERT', 'FIG', 'GELATO', 'GRANOLA',
    'GRAPE', 'GUAVA', 'HAZELNUT', 'HONEY', 'JAM', 'KIWI', 'LEMON', 'LIME',
    'MACARON', 'MANGO', 'MAPLE', 'MARZIPAN', 'MINT', 'MUFFIN', 'NECTAR',
    'ORANGE', 'PANCAKE', 'PAPAYA', 'PASTRY', 'PEACH', 'PEANUT', 'PEAR',
    'PECAN', 'PIE', 'PINEAPPLE', 'PISTACHIO', 'POMEGRANATE', 'PUMPKIN',
    'RASPBERRY', 'SCONE', 'SHERBET', 'SORBET', 'SOUFFLE', 'SYRUP',
    'TANGERINE', 'TART', 'TIRAMISU', 'TOAST', 'TOFFEE', 'TRUFFLE',
    'VANILLA', 'WAFFLE', 'WALNUT', 'ZEST',
  ],
  savory: [
    'AVOCADO', 'BAGUETTE', 'BALSAMIC', 'BANQUET', 'BASIL', 'BISTRO',
    'BROTH', 'BRUNCH', 'BUFFET', 'CARDAMOM', 'CASHEW', 'CAVIAR', 'CHEDDAR',
    'CHILI', 'CLOVE', 'CORIANDER', 'CUISINE', 'CUMIN', 'CURRY', 'DELI',
    'DINER', 'DUMPLING', 'FONDUE', 'GARLIC', 'GINGER', 'GOURMET', 'GROCERY',
    'HARVEST', 'JALAPENO', 'LOAF', 'LOBSTER', 'MENU', 'MOZZARELLA',
    'MUSHROOM', 'NOODLE', 'NUTMEG', 'OLIVE', 'OMELET', 'OREGANO', 'OYSTER',
    'PAELLA', 'PANINI', 'PAPRIKA', 'PARMESAN', 'PASTA', 'PEPPER', 'PESTO',
    'PICNIC', 'PIZZA', 'PRETZEL', 'QUICHE', 'RAMEN', 'RECIPE', 'RISOTTO',
    'ROSEMARY', 'SAFFRON', 'SAGE', 'SALMON', 'SALSA', 'SANDWICH', 'SESAME',
    'SPICE', 'SUSHI', 'TACO', 'TAHINI', 'TAPAS', 'THYME', 'TURMERIC',
    'VINEGAR',
  ],
  drink: [
    'AROMA', 'BAR', 'BARISTA', 'BOTTLE', 'CAFE', 'CAPPUCCINO', 'CHAI',
    'CHAMPAGNE', 'CIDER', 'COCKTAIL', 'COCOA', 'COFFEE', 'CUP', 'ESPRESSO',
    'FLASK', 'JASMINE', 'LATTE', 'LAVENDER', 'MATCHA', 'MOCHA', 'MUG',
    'NECTAR', 'TAVERN', 'TEA', 'VINEYARD', 'WINE',
  ],
  travel: [
    'AIRPORT', 'ALPINE', 'ARCHIPELAGO', 'AVENUE', 'BACKPACK', 'BAZAAR',
    'BEACH', 'BOARDWALK', 'BOULEVARD', 'BOUTIQUE', 'BUNGALOW', 'CABANA',
    'CALDERA', 'CAMPSITE', 'CARAVAN', 'CATHEDRAL', 'CHALET', 'CHARTER',
    'CHATEAU', 'CONCIERGE', 'COURTYARD', 'CRUISE', 'CUSTOMS', 'DEPARTURE',
    'DETOUR', 'EMBASSY', 'EXCURSION', 'EXPEDITION', 'FRONTIER', 'GALLEY',
    'GONDOLA', 'GUIDEBOOK', 'HIGHWAY', 'HINTERLAND', 'HOSTEL', 'HOTEL',
    'ITINERARY', 'JOURNEY', 'KAYAK', 'LANDMARK', 'LAYOVER', 'LUGGAGE',
    'METROPOLIS', 'MONUMENT', 'OASIS', 'PAGODA', 'PALACE', 'PANORAMA',
    'PARADISE', 'PASSPORT', 'PATIO', 'PENINSULA', 'PIER', 'PLAZA', 'PORT',
    'POSTCARD', 'PROMENADE', 'PROVINCE', 'RAILWAY', 'REEF', 'RESORT',
    'RIVIERA', 'ROADTRIP', 'ROUTE', 'RUNWAY', 'SAFARI', 'SEAPORT',
    'SHORELINE', 'SKYLINE', 'SOUVENIR', 'STRAIT', 'SUBWAY', 'SUITCASE',
    'SUMMIT', 'SUNRISE', 'TAXI', 'TEMPLE', 'TERRACE', 'TRAIN', 'TRAM',
    'TREK', 'TROPICS', 'TUNDRA', 'VALLEY', 'VERANDA', 'VILLA', 'VINEYARD',
    'VISA', 'VISTA', 'VOLCANO', 'VOYAGE', 'WATERFALL', 'WAYPOINT', 'WHARF',
  ],
  social: [
    'BABY', 'BIRTHDAY', 'BOSS', 'COUPLE', 'CRUSH', 'DATE', 'DIVORCE', 'DRAMA',
    'EX', 'FAMILY', 'FLIRT', 'FRIEND', 'GHOST', 'GIFT', 'GOSSIP', 'GUILT',
    'HEART', 'HONEY', 'HONEYMOON', 'HUG', 'INFLUENCER', 'KARMA', 'KISS', 'LIAR',
    'LOVE', 'MARRIAGE', 'MATCH', 'NEIGHBOR', 'PARTNER', 'PARTY', 'PETTY', 'PRANK',
    'PROM', 'PROPOSAL', 'REBOUND', 'REGRET', 'REUNION', 'RING', 'ROMANCE', 'ROOMMATE',
    'RUMOR', 'SARCASM', 'SCANDAL', 'SECRET', 'SELFIE', 'SHADY', 'SINGLE', 'SLAY',
    'SMIRK', 'SNITCH', 'SPOILER', 'TINDER', 'TOXIC', 'VIBE', 'WEDDING', 'WINGMAN',
  ],
  office: [
    'ALARM', 'BANK', 'BILL', 'BOSS', 'BUDGET', 'CALENDAR', 'CASH', 'CHECK',
    'COFFEE', 'COLLEGE', 'CONTRACT', 'CREDIT', 'DEADLINE', 'DEGREE', 'DESK', 'DOLLAR',
    'EMAIL', 'EXAM', 'FILE', 'GRADE', 'INTERN', 'JOB', 'LAPTOP', 'LATE',
    'LAWYER', 'LICENSE', 'LOAN', 'LUNCH', 'MAIL', 'MEETING', 'MILLION', 'MONDAY',
    'MONEY', 'NOTE', 'OFFICE', 'PAPER', 'PAYDAY', 'PEN', 'PENCIL', 'PHONE',
    'PROFIT', 'RECEIPT', 'REFUND', 'RENT', 'RESUME', 'SALARY', 'SCHEDULE', 'SCHOOL',
    'STARTUP', 'STOCK', 'STRESS', 'SUIT', 'TAX', 'TEAM', 'TIE', 'WEEKEND',
    'WORK', 'ZOOM',
  ],
  party: [
    'BAND', 'BAR', 'BEAT', 'BEER', 'BIRTHDAY', 'BOOM', 'BOTTLE', 'BRUNCH',
    'CAKE', 'CHAMPAGNE', 'CLUB', 'COCKTAIL', 'COMEDY', 'CONCERT', 'DANCE', 'DISCO',
    'DJ', 'DRINK', 'DRUM', 'FESTIVAL', 'FIESTA', 'FIREWORK', 'FRIDAY', 'FUN',
    'GUITAR', 'HANGOVER', 'HOLIDAY', 'JAZZ', 'JOKE', 'KARAOKE', 'LAUGH', 'LOUNGE',
    'MARGARITA', 'MIC', 'MIDNIGHT', 'MOJITO', 'MUSIC', 'NEON', 'NIGHT', 'PARTY',
    'PIZZA', 'POPCORN', 'PUB', 'PUNCH', 'RAVE', 'ROAST', 'ROCK', 'RUM',
    'SHOT', 'SINGER', 'SONG', 'STAGE', 'TEQUILA', 'TIPSY', 'TOAST', 'UBER',
    'VEGAS', 'VIP', 'VODKA', 'WHISKEY', 'WINE',
  ],
  internet: [
    'AIRDROP', 'ANDROID', 'APP', 'APPLE', 'AVATAR', 'BATTERY', 'BITCOIN', 'BLUETOOTH',
    'BOT', 'BROWSER', 'BUG', 'CAMERA', 'CHARGER', 'CHAT', 'CLICK', 'CLOUD',
    'CODE', 'COOKIE', 'CRASH', 'CRYPTO', 'DARKMODE', 'DEEPFAKE', 'DOWNLOAD', 'DRONE',
    'EARBUDS', 'EMAIL', 'EMOJI', 'FILTER', 'GAMER', 'GLITCH', 'GOOGLE', 'GPS',
    'HACKER', 'HASHTAG', 'HEADSET', 'HOTSPOT', 'INBOX', 'INFLUENCER', 'INTERNET', 'IPHONE',
    'KEYBOARD', 'KINDLE', 'LAPTOP', 'LINK', 'LOGIN', 'MALWARE', 'MEME', 'NETFLIX',
    'OFFLINE', 'ONLINE', 'PASSWORD', 'PAYWALL', 'PHISHING', 'PHONE', 'PLAYLIST', 'PODCAST',
    'POPUP', 'PRIVACY', 'PROFILE', 'PROMPT', 'REBOOT', 'SCREEN', 'SCROLL', 'SEARCH',
    'SELFIE', 'SIRI', 'SPAM', 'SPOTIFY', 'STREAM', 'SWIPE', 'TESLA', 'TEXT',
    'TIKTOK', 'TRENDING', 'TROLL', 'TWEET', 'UPLOAD', 'USB', 'VIRAL', 'VIRUS',
    'VPN', 'WIFI', 'WIKI', 'YOUTUBE', 'ZOOM',
  ],
  cities: [
    'AMSTERDAM', 'ANTARCTICA', 'ATLANTIS', 'BALI', 'BANGKOK', 'BERLIN', 'BOMBAY', 'CAIRO',
    'CANCUN', 'DUBAI', 'EGYPT', 'FRANCE', 'GREECE', 'HAWAII', 'HOLLYWOOD', 'ICELAND',
    'INDIA', 'ISTANBUL', 'ITALY', 'JAPAN', 'KYOTO', 'LONDON', 'MADRID', 'MALDIVES',
    'MEXICO', 'MIAMI', 'NEW YORK', 'PARIS', 'ROME', 'SANTORINI', 'SEOUL', 'SPAIN',
    'SYDNEY', 'THAILAND', 'TOKYO', 'VEGAS', 'VENICE',
  ],
  sport: [
    'BALL', 'BASKET', 'BAT', 'BENCH', 'BOWL', 'BOXING', 'CHAMPION', 'COACH',
    'COURT', 'CRICKET', 'CYCLE', 'DRAFT', 'FIELD', 'FIGHT', 'FLEX', 'FOOTBALL',
    'GAME', 'GOAL', 'GOAT', 'GOLF', 'GYM', 'HIKING', 'HIT', 'HOCKEY',
    'JUMP', 'KAYAK', 'KICK', 'LAP', 'LEAGUE', 'MARATHON', 'MATCH', 'MEDAL',
    'MUSCLE', 'NET', 'OLYMPICS', 'PASS', 'PENALTY', 'PITCH', 'PLAYER', 'POKER',
    'POOL', 'PRIZE', 'RACE', 'RACKET', 'REFEREE', 'RING', 'ROOKIE', 'ROUND',
    'RUN', 'SCORE', 'SHOT', 'SKATE', 'SKI', 'SKIING', 'SLAM', 'SNORKEL',
    'SOCCER', 'SOFTBALL', 'SPRINT', 'STADIUM', 'STRIKE', 'SUMO', 'SURF', 'SURFING',
    'SWEAT', 'SWIM', 'SWING', 'TACKLE', 'TEAM', 'TENNIS', 'THROW', 'TIMEOUT',
    'TRACK', 'TROPHY', 'UMPIRE', 'VARSITY', 'VOLLEY', 'WIN', 'WINNER', 'WORKOUT',
    'WRESTLE', 'YOGA',
  ],
  fame: [
    'ARTIST', 'AWARD', 'CAMERA', 'CELEBRITY', 'COMEDY', 'COMIC', 'CROWN', 'DRAMA',
    'FAME', 'FAN', 'FASHION', 'FILM', 'GENIUS', 'GLOW', 'GOAT', 'GOLD',
    'GOSSIP', 'GRAMMY', 'HERO', 'HOLLYWOOD', 'ICON', 'IDOL', 'INFLUENCER', 'LEGEND',
    'LUXURY', 'MAKEUP', 'MEDIA', 'MILLION', 'MODEL', 'MOVIE', 'MUSIC', 'NETFLIX',
    'OSCAR', 'PAPARAZZI', 'PHOTO', 'POP', 'POSE', 'POSTER', 'RED', 'RICH',
    'ROCK', 'SCANDAL', 'SCENE', 'SCRIPT', 'SELFIE', 'SEQUEL', 'SHOW', 'SINGER',
    'SITCOM', 'SPOT', 'STAGE', 'STAR', 'STUDIO', 'STYLE', 'STUNT', 'SWAG',
    'TALENT', 'THEATER', 'TIKTOK', 'TREND', 'TROPHY', 'TUXEDO', 'TYCOON', 'VILLAIN',
    'VIP', 'VIRAL', 'VOGUE', 'YOUTUBE',
  ],
  pun: [
    'APPLE', 'BACK', 'BALL', 'BAND', 'BANK', 'BAR', 'BARK', 'BAT',
    'BEAT', 'BELL', 'BELT', 'BENCH', 'BILL', 'BLOCK', 'BOARD', 'BOLT',
    'BOND', 'BOW', 'BOX', 'BREAK', 'BRIDGE', 'BUCK', 'BUG', 'CAP',
    'CARD', 'CASE', 'CAST', 'CELL', 'CHANGE', 'CHARGE', 'CHECK', 'CHEST',
    'CHIP', 'CLUB', 'CODE', 'COLD', 'COOL', 'COURT', 'COVER', 'CRACK',
    'CRASH', 'CROSS', 'CRUSH', 'CUT', 'DATE', 'DECK', 'DEGREE', 'DIAMOND',
    'DIP', 'DRAFT', 'DRAW', 'DRIFT', 'DROP', 'DUCK', 'FAIR', 'FALL',
    'FAN', 'FAST', 'FILE', 'FIRE', 'FLASH', 'FLEX', 'FLIP', 'FLUSH',
    'FLY', 'FOLD', 'FORK', 'FRAME', 'GHOST', 'GOAT', 'GREEN', 'HIT',
    'HOOK', 'IRON', 'JACK', 'JAM', 'KEY', 'LIGHT', 'LINE', 'LOCK',
    'LOG', 'MATCH', 'MINT', 'MOLE', 'MOUSE', 'NAIL', 'NET', 'NOTE',
    'NUT', 'PALM', 'PASS', 'PITCH', 'PLAY', 'POINT', 'POOL', 'POST',
    'POUND', 'PRESS', 'PUNCH', 'RING', 'ROAST', 'ROCK', 'ROLL', 'ROUND',
    'ROW', 'RULER', 'SCALE', 'SCREEN', 'SEAL', 'SHADE', 'SHOT', 'SINK',
    'SLIP', 'SNAP', 'SPOT', 'SPRING', 'STAMP', 'STAR', 'STICK', 'STOCK',
    'STRIKE', 'SUIT', 'SWING', 'TABLE', 'TAG', 'TAP', 'TICKET', 'TIE',
    'TIP', 'TOAST', 'TRACK', 'TRIP', 'TRUNK', 'WATCH', 'WAVE', 'WELL',
    'WHIP', 'WING',
  ],
};

const BUILTIN_WORD_TAGS: ReadonlyMap<string, readonly string[]> = (() => {
  const map = new Map<string, string[]>();
  const add = (word: string, tag: string) => {
    let list = map.get(word);
    if (!list) {
      list = [];
      map.set(word, list);
    }
    if (!list.includes(tag)) {
      list.push(tag);
    }
  };

  for (const [word, tags] of MOVIES_WORD_TAGS) {
    for (const tag of tags) add(word, tag);
  }
  for (const [tag, words] of Object.entries(THEME_TAG_LISTS)) {
    for (const word of words) add(word, tag);
  }
  return map;
})();

const EMPTY_TAGS: readonly string[] = [];

export function getWordTags(word: string): readonly string[] {
  return BUILTIN_WORD_TAGS.get(word.toUpperCase()) ?? EMPTY_TAGS;
}

/**
 * Picks 25 words seeded around 5 randomly chosen thematic clusters so cards
 * naturally share overlapping clues, while keeping spatial positions shuffled.
 */
export function dealSynergyWords(
  pool: readonly string[],
  excludeWords: readonly string[] = [],
  count = 25,
  customQuotaWords: readonly string[] = [],
): string[] {
  const excluded = new Set(excludeWords.map((w) => w.toUpperCase()));
  const fresh = pool.filter((w) => !excluded.has(w));
  const picked: string[] = [];
  const used = new Set<string>();

  if (customQuotaWords.length > 0) {
    const customSet = new Set(customQuotaWords.map((w) => w.toUpperCase()));
    const customFresh = secureShuffle(fresh.filter((w) => customSet.has(w)));
    const quota = Math.min(customFresh.length, 10, count);
    for (let i = 0; i < quota; i += 1) {
      const w = customFresh[i]!;
      picked.push(w);
      used.add(w);
    }
  }

  const available = fresh.filter((w) => !used.has(w));

  // Inverted index of semantic tags with >= 4 available words.
  const byTag = new Map<string, string[]>();
  for (const w of available) {
    for (const tag of getWordTags(w)) {
      let bucket = byTag.get(tag);
      if (!bucket) {
        bucket = [];
        byTag.set(tag, bucket);
      }
      bucket.push(w);
    }
  }

  const candidateTags = secureShuffle(
    Array.from(byTag.entries())
      .filter(([, list]) => list.length >= 4)
      .map(([tag]) => tag),
  );

  // Pick 5 anchor tags and draw 3–4 multi-hook words per anchor.
  const anchorTags = candidateTags.slice(0, 5);
  for (const tag of anchorTags) {
    if (picked.length >= count) break;
    const group = (byTag.get(tag) ?? []).filter((w) => !used.has(w));
    const multiHook = secureShuffle(group.filter((w) => getWordTags(w).length >= 2));
    const singleHook = secureShuffle(group.filter((w) => getWordTags(w).length < 2));
    const ordered = [...multiHook, ...singleHook];

    const take = Math.min(3 + secureRandomInt(2), count - picked.length, ordered.length);
    for (let i = 0; i < take; i += 1) {
      const w = ordered[i]!;
      picked.push(w);
      used.add(w);
    }
  }

  // Fill any remaining slots randomly from fresh, then excluded fallback if pool is small.
  if (picked.length < count) {
    const restFresh = secureShuffle(available.filter((w) => !used.has(w)));
    for (const w of restFresh) {
      if (picked.length >= count) break;
      picked.push(w);
      used.add(w);
    }
  }

  if (picked.length < count) {
    const fallback = secureShuffle(pool.filter((w) => !used.has(w)));
    for (const w of fallback) {
      if (picked.length >= count) break;
      picked.push(w);
      used.add(w);
    }
  }

  return secureShuffle(picked.slice(0, count));
}

function scoreTeamBoard(
  indices: readonly number[],
  wordTags: readonly (readonly string[])[],
): { connected: number; points: number } {
  const tagCounts = new Map<string, number>();
  for (const idx of indices) {
    for (const tag of wordTags[idx]!) {
      tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
    }
  }

  let connected = 0;
  for (const idx of indices) {
    if (wordTags[idx]!.some((tag) => (tagCounts.get(tag) ?? 0) >= 2)) {
      connected += 1;
    }
  }

  let points = connected * 4;
  for (const size of tagCounts.values()) {
    if (size === 2) points += 5;
    else if (size === 3) points += 9;
    else if (size === 4) points += 7;
    else if (size >= 6) points -= 8;
  }

  return { connected, points };
}

function scoreCandidateKeycard(
  keycard: readonly CardColor[],
  wordTags: readonly (readonly string[])[],
  redTotal: number,
  blueTotal: number,
): number {
  const redIndices: number[] = [];
  const blueIndices: number[] = [];
  let assassinIdx = 0;

  for (let i = 0; i < keycard.length; i += 1) {
    const color = keycard[i]!;
    if (color === 'red') redIndices.push(i);
    else if (color === 'blue') blueIndices.push(i);
    else if (color === 'assassin') assassinIdx = i;
  }

  const red = scoreTeamBoard(redIndices, wordTags);
  const blue = scoreTeamBoard(blueIndices, wordTags);
  const fairnessPenalty = 12 * Math.abs(red.connected / redTotal - blue.connected / blueTotal);

  const assassinTags = new Set(wordTags[assassinIdx]!);
  let redDanger = 0;
  let blueDanger = 0;
  if (assassinTags.size > 0) {
    for (const idx of redIndices) {
      if (wordTags[idx]!.some((t) => assassinTags.has(t))) redDanger += 1;
    }
    for (const idx of blueIndices) {
      if (wordTags[idx]!.some((t) => assassinTags.has(t))) blueDanger += 1;
    }
  }

  const totalDanger = redDanger + blueDanger;
  let assassinScore = 0;
  if (totalDanger >= 1 && totalDanger <= 3) assassinScore += 6;
  if (redDanger >= 5 || blueDanger >= 5) assassinScore -= 10;

  return red.points + blue.points - fairnessPenalty + assassinScore;
}

/**
 * Evaluates 36 CSPRNG-shuffled keycard candidates and returns the one giving both teams
 * balanced, enjoyable multi-card clue clusters plus exciting Assassin decoy tension.
 */
export function assignSynergyKeycard(
  words: readonly string[],
  startingTeam: Team,
): CardColor[] {
  const secondTeam: Team = startingTeam === 'red' ? 'blue' : 'red';
  const redTotal = startingTeam === 'red' ? 9 : 8;
  const blueTotal = startingTeam === 'blue' ? 9 : 8;

  const baseColors: CardColor[] = [
    ...Array<CardColor>(9).fill(startingTeam),
    ...Array<CardColor>(8).fill(secondTeam),
    ...Array<CardColor>(7).fill('neutral'),
    'assassin',
  ];

  const wordTags = words.map((w) => getWordTags(w));
  const taggedCount = wordTags.filter((tags) => tags.length > 0).length;
  if (taggedCount < 6) {
    return secureShuffle(baseColors);
  }

  let bestKeycard = secureShuffle(baseColors);
  let bestScore = scoreCandidateKeycard(bestKeycard, wordTags, redTotal, blueTotal);

  for (let i = 1; i < 36; i += 1) {
    const candidate = secureShuffle(baseColors);
    const score = scoreCandidateKeycard(candidate, wordTags, redTotal, blueTotal);
    if (score > bestScore) {
      bestScore = score;
      bestKeycard = candidate;
    }
  }

  return bestKeycard;
}
