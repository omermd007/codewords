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

/**
 * Curated Classic Deck (~390 words) — every single card is either a classic
 * double-meaning wordplay hook (GOAT, GHOST, CRUSH, MATCH, SHOT, ROAST, RING,
 * CHIP, FLEX, TOAST, WING, CLUB, DRAFT, CHARGE, BANK, BAT) OR a universally
 * relatable everyday/cultural noun. Zero archaic or obscure dictionary filler.
 */
const CLASSIC_WORDS: readonly string[] = [
  // Double-meaning wordplay & pun powerhouses
  'APPLE', 'AGENT', 'ALARM', 'ANCHOR', 'ANGEL', 'ANTARCTICA', 'ARM', 'ARROW',
  'ARTIST', 'ASTRONAUT', 'ATLANTIS', 'AVOCADO', 'BABY', 'BACK', 'BACON', 'BADGE',
  'BAGEL', 'BAKER', 'BALANCE', 'BALI', 'BALL', 'BALLOON', 'BANANA', 'BAND',
  'BANK', 'BAR', 'BARK', 'BASE', 'BASKET', 'BAT', 'BATTERY', 'BEACH',
  'BEAN', 'BEAR', 'BEAT', 'BED', 'BEE', 'BEER', 'BELL', 'BELT',
  'BENCH', 'BERRY', 'BILL', 'BIRD', 'BIRTHDAY', 'BITE', 'BLACK', 'BLADE',
  'BLANKET', 'BLOCK', 'BLOOD', 'BLUES', 'BOARD', 'BOAT', 'BOBA', 'BOLT',
  'BOMB', 'BOND', 'BONE', 'BOOK', 'BOOM', 'BOOT', 'BOSS', 'BOTTLE',
  'BOW', 'BOWL', 'BOX', 'BOXING', 'BRAIN', 'BRANCH', 'BREAD', 'BREAK',
  'BRIDGE', 'BROWNIE', 'BRUNCH', 'BRUSH', 'BUBBLE', 'BUCK', 'BUCKET', 'BUFFALO',
  'BUG', 'BULB', 'BULLET', 'BURGER', 'BUS', 'BUTTER', 'BUTTON', 'CABIN',
  'CABLE', 'CACTUS', 'CAFE', 'CAGE', 'CAKE', 'CALENDAR', 'CAMERA', 'CAMP',
  'CANDLE', 'CANDY', 'CANNON', 'CANVAS', 'CAP', 'CAPE', 'CAPITAL', 'CAPTAIN',
  'CAR', 'CARD', 'CARROT', 'CASE', 'CASH', 'CASINO', 'CAST', 'CASTLE',
  'CAT', 'CAVE', 'CELEBRITY', 'CELL', 'CENTER', 'CHAI', 'CHAIN', 'CHAIR',
  'CHALK', 'CHAMPION', 'CHANGE', 'CHANNEL', 'CHARGE', 'CHARM', 'CHECK', 'CHEESE',
  'CHEF', 'CHERRY', 'CHESS', 'CHEST', 'CHICKEN', 'CHILI', 'CHIP', 'CHOCOLATE',
  'CHURCH', 'CIRCLE', 'CIRCUS', 'CITY', 'CLAW', 'CLAY', 'CLICK', 'CLIFF',
  'CLOAK', 'CLOCK', 'CLOUD', 'CLOWN', 'CLUB', 'COACH', 'COAL', 'COAST',
  'COBRA', 'COCKTAIL', 'COCONUT', 'CODE', 'COFFEE', 'COIN', 'COLD', 'COLLAR',
  'COLLEGE', 'COMEDY', 'COMET', 'COMIC', 'COMPASS', 'CONCERT', 'COOKIE', 'COOL',
  'COPPER', 'COPY', 'CORAL', 'CORD', 'CORN', 'CORNER', 'COUCH', 'COUPLE',
  'COURT', 'COVER', 'COWBOY', 'CRAB', 'CRACK', 'CRANE', 'CRASH', 'CREAM',
  'CREDIT', 'CRICKET', 'CRIME', 'CROSS', 'CROWN', 'CRUISE', 'CRUSH', 'CRYSTAL',
  'CUBE', 'CUP', 'CUPCAKE', 'CURRY', 'CURTAIN', 'CURVE', 'CYCLE', 'DANCE',
  'DATE', 'DAWN', 'DEADLINE', 'DECK', 'DEGREE', 'DESERT', 'DESK', 'DETECTIVE',
  'DEVIL', 'DIAMOND', 'DICE', 'DIET', 'DINNER', 'DINOSAUR', 'DIP', 'DISCO',
  'DISH', 'DIVORCE', 'DJ', 'DOCK', 'DOCTOR', 'DOG', 'DOLL', 'DOLLAR',
  'DOLPHIN', 'DOMINO', 'DONUT', 'DOOR', 'DOUBLE', 'DOVE', 'DRAFT', 'DRAGON',
  'DRAMA', 'DRAW', 'DREAM', 'DRESS', 'DRIFT', 'DRILL', 'DRINK', 'DRIVE',
  'DRONE', 'DROP', 'DRUM', 'DUBAI', 'DUCK', 'DUET', 'DUNE', 'DUST',
  'EAGLE', 'EARTH', 'ECHO', 'EDGE', 'EGG', 'EGYPT', 'ELBOW', 'ELEPHANT',
  'EMAIL', 'EMERALD', 'EMOJI', 'EMPIRE', 'ENGINE', 'ESCAPE', 'EX', 'EXAM',
  'EYE', 'FACE', 'FAIR', 'FAIRY', 'FALL', 'FAME', 'FAMILY', 'FAN',
  'FANG', 'FARM', 'FASHION', 'FAST', 'FEATHER', 'FENCE', 'FERRY', 'FESTIVAL',
  'FEVER', 'FIELD', 'FIGHT', 'FILE', 'FILM', 'FILTER', 'FINGER', 'FIRE',
  'FIREWORK', 'FISH', 'FLAG', 'FLAME', 'FLAMINGO', 'FLASH', 'FLEX', 'FLIGHT',
  'FLIP', 'FLOAT', 'FLOOD', 'FLOOR', 'FLOWER', 'FLUSH', 'FLUTE', 'FLY',
  'FOAM', 'FOCUS', 'FOG', 'FOLD', 'FOOD', 'FOOT', 'FOOTBALL', 'FORCE',
  'FOREST', 'FORK', 'FORTUNE', 'FOSSIL', 'FOUNTAIN', 'FOX', 'FRAME', 'FRANCE',
  'FREEZE', 'FRESH', 'FRIDAY', 'FRIDGE', 'FRIEND', 'FRIES', 'FROG', 'FROST',
  'FRUIT', 'FUEL', 'FUSE', 'FUTURE', 'GALAXY', 'GAME', 'GARAGE', 'GARDEN',
  'GARLIC', 'GAS', 'GATE', 'GEAR', 'GELATO', 'GEM', 'GENIE', 'GENIUS',
  'GHOST', 'GIANT', 'GIFT', 'GIRAFFE', 'GLACIER', 'GLASS', 'GLOVE', 'GLOW',
  'GLUE', 'GOAL', 'GOAT', 'GOLD', 'GOLF', 'GOSSIP', 'GRACE', 'GRADE',
  'GRAMMY', 'GRAPE', 'GRASS', 'GRAVITY', 'GREECE', 'GREEN', 'GRILL', 'GROUND',
  'GUARD', 'GUILT', 'GUITAR', 'GUM', 'GYM', 'HAIR', 'HALLOWEEN', 'HAMMER',
  'HAND', 'HANGOVER', 'HARBOR', 'HAT', 'HAWAII', 'HAWK', 'HEAD', 'HEART',
  'HEAT', 'HEAVEN', 'HELMET', 'HERO', 'HIGHWAY', 'HIP', 'HIT', 'HIVE',
  'HOCKEY', 'HOLD', 'HOLE', 'HOLIDAY', 'HOLLYWOOD', 'HOME', 'HONEY', 'HONEYMOON',
  'HOOD', 'HOOK', 'HOPE', 'HORIZON', 'HORN', 'HOROSCOPE', 'HORSE', 'HOSPITAL',
  'HOST', 'HOTDOG', 'HOTEL', 'HOUR', 'HOUSE', 'HUG', 'HUMOR', 'HUNT',
  'ICE', 'ICEBERG', 'ICON', 'IDEA', 'IDOL', 'IGLOO', 'INDIA', 'INFLUENCER',
  'INK', 'INTERN', 'INTERNET', 'IRON', 'ISLAND', 'ITALY', 'IVORY', 'JACK',
  'JACKET', 'JADE', 'JAIL', 'JAM', 'JAPAN', 'JAR', 'JAW', 'JAZZ',
  'JEANS', 'JET', 'JETLAG', 'JEWEL', 'JIGSAW', 'JOB', 'JOKE', 'JOURNAL',
  'JUDGE', 'JUICE', 'JUMP', 'JUNGLE', 'JUNK', 'KARAOKE', 'KARMA', 'KAYAK',
  'KETCHUP', 'KEY', 'KEYBOARD', 'KICK', 'KING', 'KISS', 'KITCHEN', 'KITE',
  'KIWI', 'KNEE', 'KNIFE', 'KNIGHT', 'KNOT', 'KOALA', 'LAB', 'LADDER',
  'LAKE', 'LAMP', 'LAP', 'LAPTOP', 'LASER', 'LATE', 'LATTE', 'LAUGH',
  'LAUNDRY', 'LAVA', 'LAW', 'LAWYER', 'LAZY', 'LEAD', 'LEAF', 'LEAGUE',
  'LEAK', 'LEATHER', 'LEG', 'LEGEND', 'LEMON', 'LENS', 'LEOPARD', 'LETTER',
  'LEVEL', 'LIAR', 'LIBRARY', 'LICENSE', 'LIFE', 'LIFT', 'LIGHT', 'LIGHTNING',
  'LIME', 'LINE', 'LINK', 'LION', 'LIP', 'LIST', 'LIZARD', 'LOAN',
  'LOBBY', 'LOBSTER', 'LOCK', 'LOG', 'LOGIC', 'LONDON', 'LOOP', 'LOTTERY',
  'LOUNGE', 'LOVE', 'LUCK', 'LUGGAGE', 'LUNCH', 'LUXURY', 'LYRIC', 'MACHINE',
  'MAGIC', 'MAGNET', 'MAIL', 'MAKEUP', 'MALL', 'MANGO', 'MAP', 'MAPLE',
  'MARATHON', 'MARBLE', 'MARCH', 'MARK', 'MARKET', 'MARRIAGE', 'MARS', 'MASK',
  'MASTER', 'MATCH', 'MATH', 'MAZE', 'MEAL', 'MEDAL', 'MEDIA', 'MELODY',
  'MEME', 'MEMORY', 'MENU', 'MERCURY', 'MERMAID', 'MESS', 'METAL', 'METEOR',
  'METRO', 'MEXICO', 'MIC', 'MIDNIGHT', 'MILE', 'MILK', 'MILLION', 'MIND',
  'MINE', 'MINT', 'MINUTE', 'MIRACLE', 'MIRROR', 'MISS', 'MIST', 'MODEL',
  'MOLE', 'MONDAY', 'MONEY', 'MONK', 'MONKEY', 'MONSTER', 'MOOD', 'MOON',
  'MORNING', 'MOTEL', 'MOTH', 'MOTOR', 'MOUNT', 'MOUSE', 'MOUTH', 'MOVIE',
  'MUD', 'MUFFIN', 'MUG', 'MUMMY', 'MURDER', 'MUSCLE', 'MUSEUM', 'MUSHROOM',
  'MUSIC', 'MYSTERY', 'MYTH', 'NAIL', 'NAP', 'NATURE', 'NAVY', 'NECK',
  'NEEDLE', 'NEIGHBOR', 'NEON', 'NERVE', 'NEST', 'NET', 'NETFLIX', 'NETWORK',
  'NEW YORK', 'NEWS', 'NIGHT', 'NINJA', 'NOISE', 'NOODLE', 'NOON', 'NORTH',
  'NOSE', 'NOTE', 'NOVEL', 'NUMBER', 'NURSE', 'NUT', 'OASIS', 'OCEAN',
  'OCTOPUS', 'OFFICE', 'OIL', 'OLIVE', 'OLYMPICS', 'ONION', 'OPAL', 'OPERA',
  'ORANGE', 'ORBIT', 'ORCHARD', 'ORDER', 'ORGAN', 'OSCAR', 'OTTER', 'OUTFIT',
  'OUTLAW', 'OVEN', 'OWL', 'OXYGEN', 'OYSTER', 'PACK', 'PACKAGE', 'PADDLE',
  'PAGE', 'PAINT', 'PAJAMAS', 'PALACE', 'PALM', 'PAN', 'PANCAKE', 'PANDA',
  'PANIC', 'PANTS', 'PAPER', 'PARADE', 'PARADISE', 'PARIS', 'PARK', 'PARROT',
  'PARTNER', 'PARTY', 'PASS', 'PASSPORT', 'PASTA', 'PATCH', 'PATH', 'PATIENT',
  'PATIO', 'PATTERN', 'PAUSE', 'PAYDAY', 'PEACE', 'PEACH', 'PEACOCK', 'PEAK',
  'PEANUT', 'PEAR', 'PEARL', 'PEDAL', 'PEEL', 'PEN', 'PENALTY', 'PENCIL',
  'PENGUIN', 'PENNY', 'PEPPER', 'PERFUME', 'PET', 'PETTY', 'PHANTOM', 'PHONE',
  'PHOTO', 'PIANO', 'PICKLE', 'PICNIC', 'PIE', 'PIER', 'PIG', 'PIGEON',
  'PILL', 'PILLAR', 'PILLOW', 'PILOT', 'PIN', 'PINE', 'PINEAPPLE', 'PINK',
  'PIPE', 'PIRATE', 'PISTOL', 'PITCH', 'PIZZA', 'PLANE', 'PLANET', 'PLANT',
  'PLASTIC', 'PLATE', 'PLAY', 'PLAYER', 'PLAZA', 'PLOT', 'PLUG', 'PLUM',
  'POCKET', 'PODCAST', 'POEM', 'POET', 'POINT', 'POISON', 'POKER', 'POLAR',
  'POLE', 'POLICE', 'POLISH', 'POND', 'PONY', 'POOL', 'POP', 'POPCORN',
  'PORCH', 'PORT', 'PORTAL', 'PORTRAIT', 'POSE', 'POST', 'POSTCARD', 'POSTER',
  'POT', 'POTATO', 'POTION', 'POUND', 'POWDER', 'POWER', 'PRANK', 'PRAYER',
  'PRESENT', 'PRESS', 'PRETZEL', 'PRICE', 'PRIDE', 'PRINCE', 'PRINCESS', 'PRINT',
  'PRISON', 'PRIVACY', 'PRIZE', 'PRO', 'PROFILE', 'PROFIT', 'PROM', 'PROMISE',
  'PROOF', 'PROPOSAL', 'PUB', 'PUDDING', 'PUDDLE', 'PUG', 'PULSE', 'PUMP',
  'PUMPKIN', 'PUN', 'PUNCH', 'PUNK', 'PUPIL', 'PUPPET', 'PUPPY', 'PURPLE',
  'PURSE', 'PUZZLE', 'PYRAMID', 'QUARTER', 'QUARTZ', 'QUEEN', 'QUEST', 'QUEUE',
  'QUIZ', 'QUOTE', 'RABBIT', 'RACE', 'RACKET', 'RADAR', 'RADIO', 'RAFT',
  'RAGE', 'RAIN', 'RAINBOW', 'RALLY', 'RAMEN', 'RANCH', 'RANK', 'RANSOM',
  'RAP', 'RAT', 'RAVE', 'RAVEN', 'RAY', 'RAZOR', 'REBOUND', 'RECEIPT',
  'RECIPE', 'RECORD', 'RED', 'REEF', 'REEL', 'REFEREE', 'REFILL', 'REFUND',
  'REGRET', 'REMAKE', 'REMOTE', 'RENT', 'REPLAY', 'RESCUE', 'RESORT', 'RESUME',
  'RETRO', 'REUNION', 'REVENGE', 'REVIEW', 'REWIND', 'RHYME', 'RHYTHM', 'RIBBON',
  'RICE', 'RICH', 'RIDDLE', 'RIDE', 'RING', 'RINK', 'RIOT', 'RISK',
  'RIVAL', 'RIVER', 'ROAD', 'ROADTRIP', 'ROAR', 'ROAST', 'ROBE', 'ROBIN',
  'ROBOT', 'ROCK', 'ROCKET', 'RODEO', 'ROGUE', 'ROLE', 'ROLL', 'ROMANCE',
  'ROME', 'ROOF', 'ROOK', 'ROOKIE', 'ROOMMATE', 'ROOSTER', 'ROOT', 'ROPE',
  'ROSE', 'ROUND', 'ROUTE', 'ROW', 'ROYAL', 'RUBBER', 'RUBY', 'RUG',
  'RUIN', 'RULE', 'RULER', 'RUM', 'RUMOR', 'RUN', 'RUNWAY', 'RUSH',
  'RUST', 'SADDLE', 'SAFARI', 'SAFE', 'SAIL', 'SAILOR', 'SAINT', 'SALAD',
  'SALARY', 'SALE', 'SALMON', 'SALON', 'SALSA', 'SALT', 'SAND', 'SANDAL',
  'SANDWICH', 'SANTA', 'SAPPHIRE', 'SARCASM', 'SATURN', 'SAUCE', 'SAUNA', 'SAUSAGE',
  'SAVAGE', 'SCALE', 'SCAM', 'SCAN', 'SCANDAL', 'SCAR', 'SCARF', 'SCENE',
  'SCENT', 'SCHEDULE', 'SCHEME', 'SCHOOL', 'SCIENCE', 'SCISSORS', 'SCOOP', 'SCOOTER',
  'SCORE', 'SCORPION', 'SCOUT', 'SCRATCH', 'SCREAM', 'SCREEN', 'SCREW', 'SCRIPT',
  'SCROLL', 'SCUBA', 'SEA', 'SEAL', 'SEARCH', 'SEASON', 'SEAT', 'SECOND',
  'SECRET', 'SEED', 'SELFIE', 'SENATE', 'SENSE', 'SENSOR', 'SEQUEL', 'SERIES',
  'SERVER', 'SESSION', 'SEVEN', 'SHADE', 'SHADOW', 'SHADY', 'SHAKE', 'SHAME',
  'SHAMPOO', 'SHAPE', 'SHARE', 'SHARK', 'SHARP', 'SHAVE', 'SHEEP', 'SHEET',
  'SHELF', 'SHELL', 'SHELTER', 'SHERIFF', 'SHIELD', 'SHIFT', 'SHINE', 'SHIP',
  'SHIRT', 'SHOCK', 'SHOE', 'SHOOT', 'SHOP', 'SHORE', 'SHORTCUT', 'SHORTS',
  'SHOT', 'SHOULDER', 'SHOUT', 'SHOVEL', 'SHOW', 'SHOWER', 'SHRIMP', 'SHUFFLE',
  'SHUTTER', 'SHUTTLE', 'SIBLING', 'SIDEKICK', 'SIDEWALK', 'SIGHT', 'SIGN', 'SIGNAL',
  'SILENCE', 'SILICON', 'SILK', 'SILVER', 'SINGER', 'SINGLE', 'SINK', 'SIREN',
  'SISTER', 'SITCOM', 'SKATE', 'SKELETON', 'SKETCH', 'SKI', 'SKILL', 'SKIN',
  'SKIP', 'SKIRT', 'SKULL', 'SKUNK', 'SKY', 'SKYLINE', 'SLAM', 'SLANG',
  'SLAP', 'SLATE', 'SLAY', 'SLED', 'SLEEP', 'SLEEVE', 'SLICE', 'SLICK',
  'SLIDE', 'SLIME', 'SLIP', 'SLIPPER', 'SLOT', 'SLOTH', 'SLOW', 'SMASH',
  'SMELL', 'SMILE', 'SMIRK', 'SMOG', 'SMOKE', 'SMOOTH', 'SNACK', 'SNAIL',
  'SNAKE', 'SNAP', 'SNITCH', 'SNOB', 'SNOOZE', 'SNORE', 'SNORKEL', 'SNOW',
  'SNOWMAN', 'SOAP', 'SOCCER', 'SOCIAL', 'SOCK', 'SOCKET', 'SODA', 'SOFA',
  'SOFTBALL', 'SOIL', 'SOLAR', 'SOLDIER', 'SOLO', 'SONG', 'SOUL', 'SOUND',
  'SOUP', 'SOUR', 'SOUTH', 'SOUVENIR', 'SOY', 'SPA', 'SPACE', 'SPADE',
  'SPAM', 'SPARK', 'SPARKLE', 'SPARROW', 'SPEAKER', 'SPEAR', 'SPEED', 'SPELL',
  'SPHERE', 'SPHINX', 'SPICE', 'SPICY', 'SPIDER', 'SPIKE', 'SPIN', 'SPINACH',
  'SPINE', 'SPIRAL', 'SPIRIT', 'SPLASH', 'SPLIT', 'SPOILER', 'SPONGE', 'SPONSOR',
  'SPOOKY', 'SPOON', 'SPORT', 'SPOT', 'SPRAY', 'SPRING', 'SPRINT', 'SPROUT',
  'SPY', 'SQUAD', 'SQUARE', 'SQUASH', 'SQUID', 'SQUIRREL', 'STADIUM', 'STAFF',
  'STAGE', 'STAIN', 'STAIR', 'STAKE', 'STALK', 'STALL', 'STAMP', 'STAND',
  'STAPLE', 'STAR', 'STARFISH', 'STARTUP', 'STATE', 'STATIC', 'STATION', 'STATUE',
  'STATUS', 'STEAK', 'STEAL', 'STEALTH', 'STEAM', 'STEEL', 'STEM', 'STEP',
  'STEREO', 'STEW', 'STICK', 'STICKER', 'STING', 'STITCH', 'STOCK', 'STOMACH',
  'STONE', 'STOOL', 'STOP', 'STORE', 'STORM', 'STORY', 'STOVE', 'STRAIGHT',
  'STRAND', 'STRANGER', 'STRAP', 'STRAW', 'STREAK', 'STREAM', 'STREET', 'STRESS',
  'STRETCH', 'STRIKE', 'STRING', 'STRIP', 'STRIPE', 'STROKE', 'STROLL', 'STRONG',
  'STUDIO', 'STUDY', 'STUNT', 'STYLE', 'SUB', 'SUBWAY', 'SUCCESS', 'SUGAR',
  'SUIT', 'SUITCASE', 'SUITE', 'SUMMER', 'SUMMIT', 'SUMO', 'SUN', 'SUNBURN',
  'SUNDAE', 'SUNDAY', 'SUNRISE', 'SUNSET', 'SUNSHINE', 'SUPER', 'SURF', 'SURGE',
  'SURGEON', 'SURPRISE', 'SURVIVAL', 'SUSHI', 'SUSPECT', 'SWAG', 'SWAMP', 'SWAN',
  'SWAP', 'SWARM', 'SWEAT', 'SWEATER', 'SWEET', 'SWIM', 'SWING', 'SWIPE',
  'SWIRL', 'SWISS', 'SWITCH', 'SWORD', 'SYMBOL', 'SYMPHONY', 'SYNC', 'SYRUP',
  'SYSTEM', 'TAB', 'TABLE', 'TABLET', 'TABOO', 'TACKLE', 'TACO', 'TAG',
  'TAIL', 'TAILGATE', 'TAILOR', 'TAKEOUT', 'TALENT', 'TALE', 'TALK', 'TANGO',
  'TANK', 'TANTRUM', 'TAP', 'TAPE', 'TARGET', 'TAROT', 'TART', 'TASK',
  'TASTE', 'TATTOO', 'TAVERN', 'TAX', 'TAXI', 'TEA', 'TEACHER', 'TEAM',
  'TEAR', 'TEASE', 'TECH', 'TEDDY', 'TEEN', 'TEETH', 'TEMPER', 'TEMPLE',
  'TEMPO', 'TENNIS', 'TENSE', 'TENT', 'TEQUILA', 'TERM', 'TERMINAL', 'TERRACE',
  'TERROR', 'TESLA', 'TEST', 'TEXT', 'THAI', 'THEATER', 'THEFT', 'THEME',
  'THEORY', 'THERAPY', 'THERMOS', 'THIEF', 'THIN', 'THINK', 'THIRST', 'THORN',
  'THOUGHT', 'THREAD', 'THREAT', 'THRILL', 'THROAT', 'THRONE', 'THROW', 'THUMB',
  'THUNDER', 'THURSDAY', 'TIARA', 'TICK', 'TICKET', 'TICKLE', 'TIDE', 'TIE',
  'TIGER', 'TIGHT', 'TILE', 'TILT', 'TIMBER', 'TIME', 'TIMEOUT', 'TIMER',
  'TINDER', 'TINY', 'TIP', 'TIPSY', 'TIRAMISU', 'TIRE', 'TISSUE', 'TITAN',
  'TITLE', 'TOAD', 'TOAST', 'TOASTER', 'TODAY', 'TOE', 'TOFFEE', 'TOFU',
  'TOILET', 'TOKEN', 'TOKYO', 'TOLL', 'TOMATO', 'TOMB', 'TONE', 'TONGUE',
  'TONIC', 'TOOL', 'TOOTH', 'TOP', 'TOPIC', 'TORCH', 'TORNADO', 'TORPEDO',
  'TORTOISE', 'TOSS', 'TOTAL', 'TOTEM', 'TOUCH', 'TOUGH', 'TOUR', 'TOURIST',
  'TOW', 'TOWEL', 'TOWER', 'TOWN', 'TOXIC', 'TOY', 'TRACE', 'TRACK',
  'TRACTOR', 'TRADE', 'TRAFFIC', 'TRAGEDY', 'TRAIL', 'TRAILER', 'TRAIN', 'TRAITOR',
  'TRAM', 'TRANCE', 'TRANSFER', 'TRAP', 'TRAPEZE', 'TRASH', 'TRAUMA', 'TRAVEL',
  'TRAY', 'TREASURE', 'TREAT', 'TREATY', 'TREE', 'TREK', 'TRENCH', 'TREND',
  'TRIAL', 'TRIANGLE', 'TRIBE', 'TRIBUTE', 'TRICK', 'TRICYCLE', 'TRIDENT', 'TRIGGER',
  'TRILOGY', 'TRIM', 'TRIO', 'TRIP', 'TRIPLE', 'TRIPOD', 'TRIUMPH', 'TRIVIA',
  'TROLL', 'TROLLEY', 'TROOP', 'TROPHY', 'TROPICAL', 'TROUBLE', 'TROUT', 'TRUCE',
  'TRUCK', 'TRUE', 'TRUFFLE', 'TRUMPET', 'TRUNK', 'TRUST', 'TRUTH', 'TSUNAMI',
  'TUB', 'TUBA', 'TUBE', 'TUESDAY', 'TUG', 'TUITION', 'TULIP', 'TUMBLE',
  'TUMMY', 'TUNA', 'TUNDRA', 'TUNE', 'TUNNEL', 'TURBAN', 'TURBINE', 'TURBO',
  'TURF', 'TURKEY', 'TURMERIC', 'TURN', 'TURNIP', 'TURTLE', 'TUSK', 'TUTOR',
  'TUXEDO', 'TWEET', 'TWILIGHT', 'TWIN', 'TWINKLE', 'TWIST', 'TWISTER', 'TYCOON',
  'TYPE', 'TYPHOON', 'TYPO', 'TYRANT', 'UBER', 'UKULELE', 'ULTIMATE', 'UMBRELLA',
  'UMPIRE', 'UNCLE', 'UNDERDOG', 'UNICORN', 'UNIFORM', 'UNION', 'UNIQUE', 'UNIT',
  'UNIVERSE', 'UNLOCK', 'UPDATE', 'UPGRADE', 'UPLOAD', 'UPSET', 'UPTOWN', 'URBAN',
  'URGENT', 'USER', 'UTOPIA', 'VACATION', 'VACCINE', 'VACUUM', 'VALET', 'VALLEY',
  'VALUE', 'VALVE', 'VAMPIRE', 'VAN', 'VANDAL', 'VANILLA', 'VANITY', 'VAPOR',
  'VARSITY', 'VASE', 'VAULT', 'VEGAN', 'VEGAS', 'VEGGIE', 'VEHICLE', 'VEIL',
  'VEIN', 'VELCRO', 'VELOCITY', 'VELVET', 'VENDETTA', 'VENDOR', 'VENOM', 'VENT',
  'VENTURE', 'VENUE', 'VENUS', 'VERDICT', 'VERSE', 'VERSION', 'VERTIGO', 'VEST',
  'VET', 'VETERAN', 'VETO', 'VIBE', 'VICE', 'VICTIM', 'VICTORY', 'VIDEO',
  'VIEW', 'VIGOR', 'VIKING', 'VILLA', 'VILLAGE', 'VILLAIN', 'VINE', 'VINEGAR',
  'VINEYARD', 'VINTAGE', 'VINYL', 'VIOLA', 'VIOLIN', 'VIP', 'VIPER', 'VIRAL',
  'VIRTUAL', 'VIRTUE', 'VIRUS', 'VISA', 'VISION', 'VISIT', 'VISOR', 'VISTA',
  'VISUAL', 'VITAL', 'VITAMIN', 'VIVID', 'VOCAL', 'VODKA', 'VOGUE', 'VOICE',
  'VOID', 'VOLCANO', 'VOLLEY', 'VOLT', 'VOLUME', 'VOODOO', 'VORTEX', 'VOTE',
  'VOUCHER', 'VOW', 'VOWEL', 'VOYAGE', 'VULTURE', 'WAFFLE', 'WAGE', 'WAGER',
  'WAGON', 'WAIST', 'WAIT', 'WAITER', 'WAKE', 'WALK', 'WALL', 'WALLET',
  'WALNUT', 'WALRUS', 'WALTZ', 'WAND', 'WANDER', 'WANT', 'WAR', 'WARD',
  'WARDROBE', 'WARM', 'WARNING', 'WARP', 'WARRANT', 'WARRIOR', 'WASH', 'WASP',
  'WASTE', 'WATCH', 'WATER', 'WATERFALL', 'WAVE', 'WAX', 'WAY', 'WEALTH',
  'WEAPON', 'WEAR', 'WEATHER', 'WEB', 'WEBCAM', 'WEBSITE', 'WEDDING', 'WEDGE',
  'WEED', 'WEEKEND', 'WEIGHT', 'WEIRD', 'WELCOME', 'WELD', 'WELL', 'WEREWOLF',
  'WEST', 'WET', 'WHALE', 'WHARF', 'WHEAT', 'WHEEL', 'WHIP', 'WHISKEY',
  'WHISPER', 'WHISTLE', 'WHITE', 'WHOLE', 'WICK', 'WICKED', 'WICKET', 'WIDE',
  'WIDGET', 'WIDOW', 'WIFE', 'WIG', 'WIGGLE', 'WIFI', 'WIKI', 'WILD',
  'WILDFIRE', 'WILL', 'WILLOW', 'WIMP', 'WIN', 'WIND', 'WINDMILL', 'WINDOW',
  'WINE', 'WING', 'WINGMAN', 'WINK', 'WINNER', 'WINTER', 'WIPE', 'WIRE',
  'WIRELESS', 'WISDOM', 'WISE', 'WISH', 'WIT', 'WITCH', 'WITNESS', 'WIZARD',
  'WOBBLE', 'WOK', 'WOLF', 'WOMAN', 'WOMBAT', 'WONDER', 'WOOD', 'WOOL',
  'WORD', 'WORK', 'WORKOUT', 'WORLD', 'WORM', 'WORRY', 'WORSHIP', 'WORTH',
  'WOUND', 'WOW', 'WRAP', 'WREATH', 'WRECK', 'WRENCH', 'WRESTLE', 'WRINKLE',
  'WRIST', 'WRITE', 'WRONG', 'XRAY', 'YACHT', 'YAK', 'YAM', 'YARD',
  'YARN', 'YAWN', 'YEAR', 'YEAST', 'YELL', 'YELLOW', 'YETI', 'YIELD',
  'YIN', 'YOGA', 'YOGURT', 'YOLK', 'YOUNG', 'YOUTH', 'YOYO', 'ZEBRA',
  'ZEN', 'ZERO', 'ZEST', 'ZIGZAG', 'ZINC', 'ZING', 'ZIP', 'ZIPPER',
  'ZODIAC', 'ZOMBIE', 'ZONE', 'ZOO', 'ZOOM', 'ZUCCHINI',
];

const TECH_WORDS: readonly string[] = [
  'AIRDROP', 'ALGORITHM', 'ANDROID', 'ANTENNA', 'APP', 'APPLE', 'ASTEROID', 'ATOM',
  'AVATAR', 'BACKUP', 'BATTERY', 'BINARY', 'BITCOIN', 'BLUETOOTH', 'BOT', 'BROWSER',
  'BUG', 'BYTE', 'CABLE', 'CACHE', 'CAMERA', 'CAPSULE', 'CHARGER', 'CHAT',
  'CHIP', 'CIPHER', 'CLICK', 'CLONE', 'CLOUD', 'CODE', 'COMET', 'CONSOLE',
  'COOKIE', 'CORE', 'COSMOS', 'CRASH', 'CRYPTO', 'CURSOR', 'CYBER', 'DARKMODE',
  'DATA', 'DEBUG', 'DEEPFAKE', 'DESKTOP', 'DIGITAL', 'DISK', 'DOMAIN', 'DOWNLOAD',
  'DRONE', 'EARBUDS', 'ECLIPSE', 'EMAIL', 'EMOJI', 'ENCRYPT', 'FIBER', 'FILTER',
  'FIREWALL', 'FLASH', 'FOLDER', 'FONT', 'GADGET', 'GALAXY', 'GAMER', 'GLITCH',
  'GOOGLE', 'GPS', 'GRAVITY', 'GRID', 'HACKER', 'HARDWARE', 'HASHTAG', 'HEADSET',
  'HOLOGRAM', 'HOTSPOT', 'ICON', 'INBOX', 'INTERNET', 'IPHONE', 'JAVA', 'JOYSTICK',
  'KEYBOARD', 'KINDLE', 'LAPTOP', 'LASER', 'LAUNCH', 'LED', 'LINK', 'LOGIN',
  'LOOP', 'MAGNET', 'MALWARE', 'MARS', 'MATRIX', 'MEME', 'MEMORY', 'METEOR',
  'MIC', 'MICROCHIP', 'MODEM', 'MONITOR', 'MOUSE', 'NEBULA', 'NETWORK', 'NEURAL',
  'OFFLINE', 'ONLINE', 'ORBIT', 'PASSWORD', 'PATCH', 'PAYWALL', 'PHISHING', 'PHONE',
  'PIXEL', 'PLANET', 'PLASMA', 'PLAYLIST', 'PLUG', 'PODCAST', 'POPUP', 'PORTAL',
  'PRINTER', 'PRIVACY', 'PROFILE', 'PROMPT', 'PROXY', 'PYTHON', 'QUANTUM', 'RADAR',
  'REACTOR', 'REBOOT', 'REMOTE', 'ROBOT', 'ROCKET', 'ROUTER', 'SATELLITE', 'SATURN',
  'SCANNER', 'SCREEN', 'SCRIPT', 'SCROLL', 'SEARCH', 'SELFIE', 'SENSOR', 'SERVER',
  'SIGNAL', 'SILICON', 'SIM', 'SIRI', 'SMART', 'SOCKET', 'SOFTWARE', 'SOLAR',
  'SONAR', 'SPAM', 'SPEAKER', 'SPOTIFY', 'STARTUP', 'STORAGE', 'STREAM', 'SWIPE',
  'SYNC', 'TABLET', 'TAG', 'TESLA', 'TEXT', 'THREAD', 'TIKTOK', 'TOKEN',
  'TOUCH', 'TRENDING', 'TROLL', 'TWEET', 'UPDATE', 'UPGRADE', 'UPLOAD', 'USB',
  'USER', 'VIBRATE', 'VIDEO', 'VIRAL', 'VIRTUAL', 'VIRUS', 'VOICE', 'VOLT',
  'VPN', 'WEBCAM', 'WEBSITE', 'WIDGET', 'WIFI', 'WIKI', 'WIRELESS', 'YOUTUBE',
  'ZOOM',
];

const TRAVEL_WORDS: readonly string[] = [
  'AIRBNB', 'AIRPORT', 'ALMOND', 'ALPINE', 'AMSTERDAM', 'APPLE', 'AVOCADO', 'BACKPACK',
  'BACON', 'BAGEL', 'BAGUETTE', 'BAKERY', 'BALI', 'BANANA', 'BANGKOK', 'BANQUET',
  'BARISTA', 'BASIL', 'BAZAAR', 'BEACH', 'BEER', 'BERLIN', 'BERRY', 'BIRYANI',
  'BISTRO', 'BOARDWALK', 'BOBA', 'BOMBAY', 'BREAD', 'BREAKFAST', 'BRIOCHE', 'BROWNIE',
  'BRUNCH', 'BUFFET', 'BURGER', 'BURRITO', 'CABANA', 'CABIN', 'CAFE', 'CAIRO',
  'CAKE', 'CAMPFIRE', 'CAMPING', 'CANCUN', 'CANDY', 'CANYON', 'CAPPUCCINO', 'CARAMEL',
  'CASHEW', 'CASTLE', 'CAVIAR', 'CHAI', 'CHALET', 'CHAMPAGNE', 'CHEDDAR', 'CHEESE',
  'CHEF', 'CHERRY', 'CHICKEN', 'CHILI', 'CHOCOLATE', 'CHURRO', 'CINNAMON', 'COCKTAIL',
  'COCOA', 'COCONUT', 'COFFEE', 'CONCIERGE', 'COOKIE', 'CORN', 'CREPE', 'CROISSANT',
  'CRUISE', 'CUPCAKE', 'CURRY', 'CUSTOMS', 'DELI', 'DESERT', 'DESSERT', 'DETOUR',
  'DINER', 'DINNER', 'DONUT', 'DUBAI', 'DUMPLING', 'EGYPT', 'ESPRESSO', 'FERRY',
  'FIESTA', 'FIG', 'FLIGHT', 'FONDUE', 'FRANCE', 'FRIES', 'FRUIT', 'GARLIC',
  'GATE', 'GELATO', 'GINGER', 'GLACIER', 'GONDOLA', 'GOURMET', 'GRANOLA', 'GRAPE',
  'GREECE', 'GRILL', 'GUACAMOLE', 'GUAVA', 'GYRO', 'HAMMOCK', 'HARBOR', 'HAWAII',
  'HAZELNUT', 'HIGHWAY', 'HIKING', 'HONEY', 'HONEYMOON', 'HOSTEL', 'HOTEL', 'HOTDOG',
  'ICEBERG', 'ICELAND', 'INDIA', 'ISLAND', 'ISTANBUL', 'ITALY', 'JALAPENO', 'JAM',
  'JAPAN', 'JASMINE', 'JETLAG', 'JOURNEY', 'JUICE', 'JUNGLE', 'KAYAK', 'KEBAB',
  'KETCHUP', 'KIWI', 'KYOTO', 'LAGOON', 'LANDMARK', 'LATTE', 'LAYOVER', 'LEMON',
  'LIME', 'LOBSTER', 'LONDON', 'LOUNGE', 'LUGGAGE', 'LUNCH', 'MACARON', 'MADRID',
  'MALDIVES', 'MANGO', 'MAP', 'MAPLE', 'MARGARITA', 'MARKET', 'MATCHA', 'MENU',
  'MEXICO', 'MIAMI', 'MILKSHAKE', 'MINT', 'MOCHA', 'MOJITO', 'MONUMENT', 'MOTEL',
  'MOUNTAIN', 'MUFFIN', 'MUSHROOM', 'NAAN', 'NACHOS', 'NECTAR', 'NEW YORK', 'NOODLE',
  'OASIS', 'OCEAN', 'OLIVE', 'OMELET', 'ONION', 'ORANGE', 'ORCHARD', 'OYSTER',
  'PAELLA', 'PALACE', 'PALM', 'PANCAKE', 'PANINI', 'PAPAYA', 'PARADISE', 'PARIS',
  'PARMESAN', 'PASSPORT', 'PASTA', 'PASTRY', 'PATIO', 'PEACH', 'PEANUT', 'PEAR',
  'PECAN', 'PEPPER', 'PESTO', 'PHO', 'PICNIC', 'PIE', 'PIER', 'PINEAPPLE',
  'PISTACHIO', 'PIZZA', 'PLAZA', 'POPCORN', 'PORT', 'POSTCARD', 'POTATO', 'PRETZEL',
  'PUDDING', 'PUMPKIN', 'PYRAMID', 'QUICHE', 'RAILWAY', 'RAMEN', 'RASPBERRY', 'RECIPE',
  'REEF', 'RESORT', 'RISOTTO', 'RIVIERA', 'ROADTRIP', 'ROME', 'ROOFTOP', 'ROUTE',
  'RUNWAY', 'SAFARI', 'SAFFRON', 'SALAD', 'SALMON', 'SALSA', 'SAMOSA', 'SAND',
  'SANDWICH', 'SANTORINI', 'SAUCE', 'SAUSAGE', 'SAVANNA', 'SCONE', 'SEAFOOD', 'SEOUL',
  'SESAME', 'SHERBET', 'SHORELINE', 'SHRIMP', 'SKIING', 'SKYLINE', 'SMOOTHIE', 'SNACK',
  'SNORKEL', 'SORBET', 'SOUFFLE', 'SOUP', 'SOUVENIR', 'SPA', 'SPAIN', 'SPICE',
  'STEAK', 'SUBWAY', 'SUGAR', 'SUITCASE', 'SUMMIT', 'SUNBURN', 'SUNDAE', 'SUNRISE',
  'SUNSET', 'SURFING', 'SUSHI', 'SWISS', 'SYDNEY', 'SYRUP', 'TACO', 'TAKEOUT',
  'TAPAS', 'TART', 'TAXI', 'TEA', 'TEMPLE', 'TEQUILA', 'TERRACE', 'THAILAND',
  'TICKET', 'TIRAMISU', 'TOAST', 'TOFFEE', 'TOFU', 'TOKYO', 'TOMATO', 'TOURIST',
  'TRAIN', 'TRAM', 'TREK', 'TROPICAL', 'TRUFFLE', 'TUNA', 'TURKEY', 'TURMERIC',
  'UBER', 'VACATION', 'VALLEY', 'VANILLA', 'VEGAS', 'VENICE', 'VILLA', 'VINEGAR',
  'VINEYARD', 'VISA', 'VOLCANO', 'VOYAGE', 'WAFFLE', 'WALNUT', 'WATERFALL', 'WINE',
  'YACHT', 'YOGURT',
];

export const WORD_PACKS: Record<BuiltInPackId, PackInfo> = {
  classic: {
    id: 'classic',
    name: 'Classic & Witty',
    tagline: 'Double-meaning pun hooks & relatable everyday cards',
    words: CLASSIC_WORDS,
  },
  tech: {
    id: 'tech',
    name: 'Tech & Modern',
    tagline: 'Apps, internet culture, gadgets & sci-fi signals',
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
    tagline: 'World dishes, dream destinations & roadtrips',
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
