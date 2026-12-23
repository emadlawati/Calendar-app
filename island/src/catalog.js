// The new house: its rooms, what can be done in each, and what each piece costs
// in bricks. The game draws from this list and src/lib/island.ts checks against
// it, so there is only one. Adding a finish, a piece or a room starts here.

/** What a person can look like. The first of each is the plain choice. */
export const PERSON = {
  skin: { light: ['Light', '#ffe3d3', '#ffab9f'], warm: ['Warm', '#fbd6b9', '#f59c8c'], wheat: ['Wheat', '#efc09a', '#e58a78'], olive: ['Olive', '#dcab80', '#d17c68'], tan: ['Tan', '#c48e66', '#b8655a'], deep: ['Deep', '#946650', '#a5524c'] },
  hair: { short: ['Short'], curly: ['Curly'], bob: ['Bob'], long: ['Long'], bun: ['Bun'], pigtails: ['Pigtails'], hijab: ['Hijab'] },
  shade: { black: ['Black', '#4a414f'], dark: ['Dark brown', '#5d443c'], brown: ['Brown', '#85604a'], chestnut: ['Chestnut', '#a4664a'], honey: ['Honey', '#d6a66b'], grey: ['Grey', '#b4afba'] },
  beard: { none: ['None'], short: ['Short'], full: ['Full'], moustache: ['Moustache'] },
  iris: { dark: ['Dark', '#4a3040'], brown: ['Brown', '#a8693f'], hazel: ['Hazel', '#b9914a'], green: ['Green', '#7fb56c'], blue: ['Blue', '#6cb8f0'] },
  veil: { rose: ['Rose', '#efc3d0'], cream: ['Cream', '#f7e9d7'], lilac: ['Lilac', '#d3c2f0'], sky: ['Sky', '#bcdcf2'], sage: ['Sage', '#bcd6bd'], sand: ['Sand', '#dfc3a0'], black: ['Black', '#4d4759'] },
  cut: { shirt: ['Shirt and trousers'], dress: ['Long dress'] },
  tone: { sky: ['Sky', '#a9d3f3', '#f4fbff'], rose: ['Rose', '#f6b3c8', '#fff0f4'], lilac: ['Lilac', '#cdb8f1', '#f6f0ff'], sage: ['Sage', '#b4d8b8', '#f4fbf0'], sand: ['Sand', '#ecd2a9', '#fff8ea'], navy: ['Navy', '#66779f', '#e6ecf8'], coral: ['Coral', '#f7a48f', '#fff1ea'] },
}
/** How each of them starts, until they choose for themselves. */
export const START = {
  a: { skin: 'wheat', hair: 'short', shade: 'black', beard: 'short', iris: 'dark', veil: 'sand', cut: 'shirt', tone: 'sky' },
  b: { skin: 'warm', hair: 'hijab', shade: 'dark', beard: 'none', iris: 'dark', veil: 'rose', cut: 'dress', tone: 'lilac' },
  kid: { skin: 'warm', hair: 'pigtails', shade: 'dark', beard: 'none', iris: 'dark', veil: 'lilac', cut: 'dress', tone: 'rose' },
}

/** Finishes: a pattern and its colours. renovate.js draws the patterns. */
export const FINISH = {
  // Floors
  oak: ['Oak planks', 'planks', '#dfb98f', '#cfa679'], walnut: ['Walnut planks', 'planks', '#a67c5d', '#93694c'],
  herringbone: ['Oak herringbone', 'herring', '#e0bb91', '#c99c70'], ashherring: ['Grey herringbone', 'herring', '#cdc6bf', '#aea69f'],
  terrazzo: ['Terrazzo', 'terrazzo', '#f4ede4', '#d99a86', '#8fae9b', '#c9a45f'], marble: ['White marble', 'marble', '#f6f3f0', '#cfc9ca'],
  emerald: ['Green marble', 'marble', '#5f8f7c', '#a9cdbb'], slate: ['Slate', 'large', '#8d929e', '#7a7f8b'], stone: ['Desert stone', 'large', '#e3d0b1', '#cfb993'],
  checksage: ['Sage checks', 'check', '#f8f3e8', '#a9c1a3'], checkink: ['Classic checks', 'check', '#f8f5f2', '#5f5a6b'], checkrose: ['Rose checks', 'check', '#fff6f1', '#eeb0bd'],
  hex: ['White hexagons', 'hex', '#fbf8f4', '#cfc6c2'], star: ['Blue star tiles', 'star', '#f4eee2', '#4f88a8', '#dcae5f'], stargreen: ['Green star tiles', 'star', '#f7f0e0', '#5d9a86', '#d98f6a'],
  // Wall tiles
  subway: ['White metro', 'metro', '#fdfbf8', '#d8d2cd'], subwaygreen: ['Green metro', 'metro', '#7faa90', '#c9dccd'], subwayblush: ['Blush metro', 'metro', '#f3bfc6', '#fbe6e6'],
  zellige: ['Sea zellige', 'zellige', '#5fa9ac', '#d9ecea'], zelligesand: ['Sand zellige', 'zellige', '#e2c7a0', '#f6ead6'], zelligeblue: ['Blue zellige', 'zellige', '#5c84b5', '#dbe6f2'],
  sticks: ['Tall sand tiles', 'sticks', '#ead9c1', '#fbf4ea'], stickssage: ['Tall sage tiles', 'sticks', '#a7bea0', '#e6eee0'], scales: ['Fish scales', 'scales', '#8ec3cf', '#eef8f9'],
  // Paint
  cream: ['Cream', 'paint', '#fdf1df'], white: ['Soft white', 'paint', '#fbf8f4'], blush: ['Blush', 'paint', '#f7d0d6'], sky: ['Sky', 'paint', '#cbe2f1'], sage: ['Sage', 'paint', '#c8d8bd'],
  lilac: ['Lilac', 'paint', '#dacff0'], clay: ['Clay', 'paint', '#dfa98f'], navy: ['Midnight', 'paint', '#50648f'], forest: ['Forest', 'paint', '#6b8f7b'], butter: ['Butter', 'paint', '#fbe3a2'], greige: ['Warm grey', 'paint', '#d9d0c7'],
  // Wood, metal, cloth
  pale: ['Pale oak', 'paint', '#e4c39c'], wood: ['Walnut', 'paint', '#9b7052'], black: ['Charcoal', 'paint', '#57536a'], rose: ['Rose', 'paint', '#e58ea5'], mustard: ['Mustard', 'paint', '#e5b65a'],
  gold: ['Brushed gold', 'metal', '#e3b45c'], chrome: ['Chrome', 'metal', '#c9d2db'], ink: ['Matt black', 'metal', '#4d495c'], copper: ['Copper', 'metal', '#d58d68'],
}
/** Choices that are a shape rather than a finish. */
const STYLE = {
  globes: 'Glass globes', cones: 'Metal cones', rattan: 'Rattan shades', lantern: 'Omani lantern',
  round: 'Round mirror', arch: 'Arched mirror', wide: 'Wide mirror',
  freestanding: 'Free-standing bath', walkin: 'Walk-in shower', both: 'Bath and shower',
  shelves: 'Book wall', pegboard: 'Peg board', cabinets: 'Closed cabinets',
  gaming: 'Gaming setup', printer: '3D printing bench', reading: 'Reading nook', weights: 'Weights corner',
  panels: 'Wooden slats', moulding: 'Classic panels', curtain: 'Curtain wall', arches: 'Painted arch',
  clouds: 'Clouds', rainbow: 'Rainbow', stars: 'Starry night', dunes: 'Desert dunes',
  cot: 'Little cot', housebed: 'House bed', canopy: 'Canopy bed',
  tent: 'Play tent', kitchenette: 'Play kitchen', rocker: 'Rocking horse',
  fireplace: 'Fireplace', bookwall: 'Books and TV', majlis: 'Majlis corner',
}
const PAINT = ['white', 'cream', 'blush', 'sage', 'sky', 'clay', 'greige', 'navy'], METAL = ['gold', 'chrome', 'ink', 'copper']
const part = (id, name, cost, options, look) => ({ id, name, cost, options, look }) // look: where the camera goes, [x, y, z, distance]
const floor = o => part('floor', 'Floor', 2, o, [0, 0, .6, 12]), walls = (o = PAINT, name = 'Walls') => part('wall', name, 2, o, [0, 1.3, -1.6, 11.5])

export const ROOMS = [
  { id: 'kitchen', name: 'Kitchen', parts: [
    floor(['terrazzo', 'checksage', 'herringbone', 'marble', 'stone', 'star', 'oak']), walls(),
    part('tile', 'Splashback', 2, ['zellige', 'subway', 'sticks', 'zelligesand', 'subwaygreen', 'stargreen', 'marble'], [-.6, 1.3, -2.4, 7.5]),
    part('cabinet', 'Cabinets', 2, ['sage', 'white', 'navy', 'pale', 'blush', 'forest', 'black'], [-.6, 1, -2.2, 9]),
    part('counter', 'Counter', 1, ['marble', 'terrazzo', 'pale', 'emerald', 'slate'], [-.2, .9, -.9, 8]),
    part('metal', 'Taps and handles', 1, METAL, [-.6, 1, -2.2, 6.5]), part('light', 'Lights', 1, ['globes', 'rattan', 'cones', 'lantern'], [.2, 1.7, 0, 8.5]),
  ] },
  { id: 'bathroom', name: 'Bathroom', parts: [
    floor(['hex', 'checkink', 'terrazzo', 'marble', 'slate', 'star', 'checkrose']), walls(['subway', 'zellige', 'stickssage', 'marble', 'scales', 'zelligesand', 'subwayblush', 'emerald'], 'Wall tiles'),
    part('upper', 'Upper walls', 1, PAINT, [0, 2.2, -2, 9.5]), part('bath', 'Bath or shower', 2, ['freestanding', 'walkin', 'both'], [1.7, .8, -1.5, 8]),
    part('vanity', 'Basin cabinet', 2, ['pale', 'wood', 'white', 'sage', 'navy', 'blush'], [-1.7, .8, -2, 7]), part('mirror', 'Mirror', 1, ['arch', 'round', 'wide'], [-1.7, 1.7, -2.4, 6.5]),
    part('metal', 'Taps and rails', 1, METAL, [-.6, 1.1, -2, 8]),
  ] },
  { id: 'office', name: 'Office', parts: [
    floor(['oak', 'herringbone', 'walnut', 'ashherring', 'slate']), walls(),
    part('desk', 'Desk', 2, ['pale', 'wood', 'white', 'black'], [-1.2, .8, -1.8, 7.5]), part('storage', 'Storage wall', 2, ['shelves', 'pegboard', 'cabinets'], [-1.2, 1.7, -2.5, 8]),
    part('corner', 'Hobby corner', 2, ['gaming', 'printer', 'reading', 'weights'], [2.1, .9, -1.4, 7.5]), part('rug', 'Rug', 1, ['sage', 'blush', 'navy', 'butter', 'clay', 'greige'], [0, 0, .5, 9]),
    part('light', 'Lights', 1, ['cones', 'globes', 'rattan', 'lantern'], [-.4, 1.7, 0, 8.5]),
  ] },
  { id: 'bedroom', name: 'Bedroom', parts: [
    floor(['oak', 'herringbone', 'walnut', 'ashherring', 'marble']), walls(), part('feature', 'Wall behind the bed', 2, ['panels', 'moulding', 'arches', 'curtain'], [0, 1.6, -2.5, 8.5]),
    part('bed', 'Bed frame', 2, ['pale', 'wood', 'white', 'blush', 'sage', 'navy'], [0, .7, -1.3, 8.5]), part('bedding', 'Bedding', 1, ['white', 'blush', 'sky', 'sage', 'lilac', 'mustard'], [0, .7, -1, 8]),
    part('rug', 'Rug', 1, ['cream', 'blush', 'sage', 'navy', 'clay', 'greige'], [0, 0, .4, 9]), part('light', 'Lights', 1, ['rattan', 'globes', 'lantern', 'cones'], [0, 1.7, -1, 8.5]),
  ] },
  { id: 'nursery', name: "Yusr's room", parts: [
    floor(['oak', 'checkrose', 'checksage', 'ashherring', 'herringbone']), walls(['blush', 'cream', 'sky', 'sage', 'lilac', 'butter', 'white']), part('mural', 'Wall painting', 2, ['clouds', 'rainbow', 'stars', 'dunes'], [0, 1.7, -2.5, 8]),
    part('bed', 'Bed', 2, ['cot', 'housebed', 'canopy'], [-1.9, .8, -1.6, 7.5]), part('play', 'Play corner', 2, ['tent', 'kitchenette', 'rocker'], [2, .8, -1.5, 7.5]),
    part('rug', 'Rug', 1, ['cream', 'rose', 'sky', 'sage', 'butter', 'lilac'], [0, 0, .5, 9]), part('light', 'Lights', 1, ['globes', 'rattan', 'cones', 'lantern'], [0, 1.7, -.4, 8.5]),
  ] },
  { id: 'living', name: 'Living room', parts: [
    floor(['herringbone', 'oak', 'marble', 'walnut', 'terrazzo', 'stone']), walls(), part('feature', 'Main wall', 2, ['majlis', 'fireplace', 'bookwall'], [0, 1.3, -2.4, 8.5]),
    part('sofa', 'Sofa', 2, ['cream', 'rose', 'sage', 'navy', 'mustard', 'greige'], [-2.2, .7, .1, 8]), part('table', 'Coffee table', 1, ['pale', 'wood', 'marble', 'emerald', 'black'], [0, .4, .3, 7]),
    part('rug', 'Rug', 1, ['cream', 'clay', 'sage', 'navy', 'blush', 'greige'], [0, 0, .4, 9]), part('light', 'Lights', 1, ['lantern', 'globes', 'rattan', 'cones'], [0, 1.7, 0, 8.5]),
  ] },
]
export const optionName = id => FINISH[id]?.[0] || STYLE[id] || id
export const roomOf = id => ROOMS.find(r => r.id === id)
export const partOf = (room, id) => roomOf(room)?.parts.find(p => p.id === id)
export const doneIn = (rooms, id) => roomOf(id).parts.filter(p => rooms?.[id]?.[p.id]).length
export const isFinished = (rooms, id) => doneIn(rooms, id) === roomOf(id).parts.length
/** Every finished quest, whoever did it, puts this many in the shared pile. */
export const BRICKS = 1
/** Enough to start straight away. Also the column's default. */
export const FIRST_BRICKS = 6

/* The farm. Animals grow with the days somebody feeds them; a day missed costs nothing. */
export const ANIMALS = {
  hen: { name: 'Hen', baby: 'Chick', price: 15, gives: 'egg', coats: ['white', 'brown', 'golden'] },
  duck: { name: 'Duck', baby: 'Duckling', price: 15, gives: 'egg', coats: ['yellow', 'white', 'mallard'] },
  rabbit: { name: 'Rabbit', baby: 'Baby rabbit', price: 20, gives: null, coats: ['white', 'grey', 'caramel'] },
  goat: { name: 'Goat', baby: 'Kid goat', price: 30, gives: 'milk', coats: ['white', 'brown', 'black'] },
  sheep: { name: 'Sheep', baby: 'Lamb', price: 30, gives: 'wool', coats: ['cream', 'grey', 'cocoa'] },
  cow: { name: 'Cow', baby: 'Calf', price: 45, gives: 'milk', coats: ['patches', 'brown', 'cream'] },
  donkey: { name: 'Donkey', baby: 'Foal', price: 45, gives: null, ride: true, coats: ['grey', 'brown', 'white'] },
  camel: { name: 'Camel', baby: 'Baby camel', price: 60, gives: 'milk', ride: true, coats: ['sand', 'cream', 'cocoa'] },
}
export const YIELD = { egg: 'Eggs', milk: 'Milk', wool: 'Wool' }
export const FOODS = {
  pancakes: { name: 'Pancakes', a: 'some pancakes', needs: { egg: 1, milk: 1 } },
  omelette: { name: 'Cheese omelette', a: 'a cheese omelette', needs: { egg: 2, milk: 1 } },
  strawcake: { name: 'Strawberry cake', a: 'some strawberry cake', needs: { egg: 2, milk: 1 } },
  basque: { name: 'San Sebastian', a: 'some San Sebastian cheesecake', needs: { egg: 2, milk: 2 } },
}
/** Made once from wool, and there for good. */
export const KEEPSAKES = {
  blanket: { name: 'Cosy wool blanket', text: 'For the sofa at home', needs: { wool: 3 } },
  yarn: { name: 'Ball of yarn', text: 'For the cat, by the sofa', needs: { wool: 2 } },
}
export const MAX_ANIMALS = 12
/** Days of care: 0 baby, 1 young, 2 grown. */
export const GROWN = 5
export const stageOf = days => days >= GROWN ? 2 : days >= 2 ? 1 : 0

/* The little one's playground. Bought once by either of them, and hers for good. */
export const TOYS = {
  swing: { name: 'Swing', price: 25, text: 'Tap again to push her higher' },
  slide: { name: 'Slide', price: 30, text: 'Up the ladder, and down she goes' },
  kitchen: { name: 'Play kitchen', price: 30, text: 'She cooks, you taste' },
  climb: { name: 'Climbing wall', price: 40, text: 'All the way up to the bell' },
  sandpit: { name: 'Sandpit', price: 20, text: 'Castles, mostly' },
  trampoline: { name: 'Trampoline', price: 35, text: 'Boing' },
  ballpit: { name: 'Ball pit', price: 30, text: 'A hundred balls and one small cat' },
}

/* Cooked over the coals at our table. Nothing to buy and nothing to run out of. */
export const GRILL = {
  mashakeek: { name: 'Mashakeek', a: 'some mashakeek', secs: 4 }, steak: { name: 'Steak', a: 'a steak', secs: 5 },
  burger: { name: 'Burger and fries', a: 'a burger and fries', secs: 5 },
}
/** Laid on the table when there is something to celebrate, or out of the pit at Eid. */
export const FEAST = {
  shuwa: { name: 'Shuwa', a: 'some shuwa' }, dates: { name: 'Dates', a: 'some dates' }, qahwa: { name: 'Qahwa', a: 'a finjan of qahwa', drink: true },
  halwa: { name: 'Omani halwa', a: 'some Omani halwa' }, partycake: { name: 'Birthday cake', a: 'a slice of birthday cake' },
}
export const LAID = { ramadan: ['dates', 'qahwa'], fitr: ['halwa', 'dates', 'qahwa'], adha: ['halwa', 'dates', 'qahwa'], mawlid: ['halwa', 'qahwa'], national: ['halwa', 'qahwa'], birthday: ['partycake'], anniversary: ['strawcake'] }
/** Hours the pit stays closed. Whenever they come back after that, it is ready. */
export const PIT_HOURS = 8

/* The album: only what they have found is ever shown. */
export const SHELLS = {
  scallop: ['Pink scallop', '#ffb3cc'], cowrie: ['Spotted cowrie', '#e9c79a'], moonshell: ['Moon shell', '#dfe4f2'], spiral: ['Tall spiral', '#f3c98a'], sand: ['Sand dollar', '#f4ead8'],
  blue: ['Little blue mussel', '#7f9fd0'], star: ['Tiny starfish', '#ff9a7a'], pearl: ['Shell with a pearl', '#f6eef7'], fan: ['Lilac fan', '#c9b0ec'], abalone: ['Green abalone', '#8fd0be'],
}
export const SOUVENIRS = {
  minibus: { name: 'Little red bus', text: 'From the stop by the clock' }, phonebox: { name: 'Tiny phone box', text: 'It does not ring' }, bigben: { name: 'Clock tower', text: 'Right twice a day' },
  teatin: { name: 'Tea tin', text: 'Smells of a rainy morning' }, snowglobe: { name: 'Snow globe', text: 'Shake gently' }, guardbear: { name: 'Bear on guard', text: 'Very serious' },
}

/* The hobby room. */
export const PRINTS = { cat: 'Cat', moon: 'Moon', heart: 'Heart', camel: 'Camel', fort: 'Fort tower', palm: 'Palm', rocket: 'Rocket', cup: 'Coffee cup', vase: 'Twisted vase', star: 'Star' }
export const FILAMENT = { rose: '#ee7f9f', sky: '#8cc9ee', mint: '#8fd8c0', gold: '#f2c14e', lilac: '#c4a3ec', white: '#fffaf2', coral: '#ff9a7a', navy: '#5b6f9f' }
export const MAX_PRINTS = 16, HOME_SHELF = 6, MAX_BOOKS = 200, FRAMES = 4

/* Little habits. Private to each person: the other one only ever sees the plants. */
export const HABITS = { prayer: 'Prayer', quran: 'Quran', water: 'Water', exercise: 'Exercise', reading: 'Reading' }
/** Days of care each stage starts at. There is no way down. */
export const GROWS = [0, 1, 3, 7, 14, 30, 60]
export const plantStage = days => GROWS.filter(n => days >= n).length - 1

/** For a birthday, prepared by the other one. */
export const CAKES = { strawberry: 'Strawberries and cream', basque: 'San Sebastian', chocolate: 'Chocolate' }
export const PARTY_COLORS = { rose: ['#f58bb0', '#ffd3e2', '#ffd05c'], sky: ['#8cc9ee', '#ffffff', '#ffd05c'], lilac: ['#c4a3ec', '#ffd3e2', '#ffffff'], garden: ['#8fd8c0', '#fff0a8', '#ff9a7a'] }
export const SURPRISE_DAYS = 30

/** Built, but put away for now: it was too much at once (Imad, 23 December 2026).
 * Take an id out of this list and the place, with all that belongs to it, is back. */
export const PUT_AWAY = ['table', 'grove', 'den']
export const isOpen = place => !PUT_AWAY.includes(place)
