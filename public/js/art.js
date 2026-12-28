// All pixel art is drawn by hand on the plant grid, where one pixel is two letter dots.
// Art characters: 1 2 3 petal shades (dark, mid, light) of the plant's colour, 4 the flower's eye,
// g stem, l leaf, d dark leaf, and any key of FIXED for colours that never change.
export const FIXED = {
  w: '#fff8ee', e: '#e2d3b8', b: '#8a5a3c', n: '#4e3022', k: '#2b2433',
  y: '#f5cf4a', o: '#e9a15a', O: '#b8703f', p: '#f29bb0', z: '#c9d2e3',
}

// flowers bloom from the middle out, centred on the tip of a stem
export const FLOWERS = {
  rose: ['..3322...', '.3222222.', '322111222', '321233122', '221321122', '221222112', '.2211112.', '.1222221.', '..11111..'],
  lily: ['3...3...3', '.3.2.2.3.', '3.22222.3', '.2212122.', '..21412..', '3.22122.3', '.3.222.3.', '...3.3...'],
  daisy: ['..33..', '.3333.', '334433', '334433', '.3333.', '..33..'],
  bell: ['..2..', '.232.', '.232.', '22322', '21212'],
  bud: ['.3.', '232', '222', '.1.'],
  tulip: ['2.3.2', '22322', '12332', '12222', '.122.'],
  poppy: ['.2332.', '223322', '22kk22', '12kk21', '122221', '.1111.'],
  sunflower: ['...3.3.3...', '..3323233..', '.322222223.', '332bnnnb233', '.22nbnbn22.', '322nnbnn223', '.22nbnbn22.', '332bnnnb233', '.312222213.', '..1121211..', '...1.1.1...'],
  blossom: ['.3.3.', '32423', '.222.', '.2.2.'],
  tiny: ['.3.', '343', '.2.'],
}

// things that stand on a surface grow from the bottom row up
export const STANDING = {
  saguaro: ['....2....', '...323...', '...dlg...', '.d.dlg...', '.dgdlg...', '.dgdlg.d.', '.dddlg.dg', '...dlg.dg', '...dlgddg', '...dlg...', '...dlg...', '...dlg...'],
  barrel: ['..2.2..', '.d323d.', 'dlglgld', 'dlglgld', 'dlglgld', '.dlglg.'],
  toadstool: ['..2222..', '.2w22w2.', '2222w222', '2w222222', '11111111', '..ewwe..', '...we...', '..ewwe..'],
  cap: ['.22.', '2w22', '1111', '.we.', '.we.'],
  sprout: ['.2.', '232', '.g.', 'lgl'],
}

export const CAT = [
  ['.O...O.......', '.oO.Oo.......', 'ooooooo......', 'okkokko.ooo..', 'ooopooooooooo', 'owwwooooOoOoO', '.wwwoooooooOO'],
  ['.O...O.......', '.oO.Oo.......', 'ooooooo......', 'okkokko.ooo.O', 'ooopoooooooOO', 'owwwooooOoOoO', '.wwwoooooooo.'],
]
export const Z = ['zzzz', '..z.', '.z..', 'zzzz']
export const BUTTERFLY = [['22.22', '23k32', '.2k2.', '.1.1.'], ['.....', '.2k2.', '.3k3.', '..k..']]
export const BEE = [['.ww', 'yky'], ['ww.', 'yky']]

// leaves as [dx, dy, colour] from the stem, drawn for a stem that grows up and to the right
export const LEAVES = {
  plain: [[1, 0, 'g'], [1, -1, 'l'], [2, -1, 'g'], [2, -2, 'l'], [3, -2, 'l'], [3, -3, 'l']],
  broad: [[1, 0, 'g'], [1, -1, 'l'], [2, -1, 'l'], [2, 0, 'd'], [3, -1, 'l'], [2, -2, 'l'], [3, -2, 'l'], [4, -2, 'l'], [4, -3, 'l']],
  ivy: [[1, 0, 'g'], [2, 0, 'l'], [2, -1, 'l'], [3, -1, 'l'], [3, 0, 'd'], [2, 1, 'd']],
  fern: [[1, 0, 'l'], [2, -1, 'l'], [3, -1, 'd']],
  twig: [[1, -1, 'g'], [2, -2, 'g'], [3, -2, 'g']],
}

// plants: [kind, weight]. Every kind is grown in garden.js
export const SCENES = {
  meadow: {
    name: 'Meadow', bg: '#15171b', letter: '#f1f1f3', stem: '#4a9460', leaf: '#75c07f', eye: '#f6d77a',
    colors: ['#ee8fb0', '#f2a65a', '#b79cf0', '#f6d77a'], extras: ['butterflies'],
    flowers: ['rose', 'lily', 'daisy', 'bell', 'bud', 'tulip', 'poppy'],
    plants: [['flower', 6], ['bare', 1], ['hang', 2]],
  },
  sakura: {
    name: 'Sakura', bg: '#fbeef1', letter: '#5b3b45', stem: '#6e4b3e', leaf: '#9cc47a', eye: '#f6d77a',
    colors: ['#f7b2c6', '#f08fae', '#fbd3df'], extras: ['petals'],
    flowers: ['blossom', 'tiny'],
    plants: [['branch', 5], ['droop', 2]],
  },
  sunflower: {
    name: 'Sunflower', bg: '#dcecf5', letter: '#2f3a2a', stem: '#3f7d3a', leaf: '#6aab4f', eye: '#5a3a22',
    colors: ['#f5c518', '#f39c1e', '#f7d85a'], extras: ['bees'],
    flowers: ['daisy', 'bud'],
    plants: [['sunflower', 4], ['flower', 2]],
  },
  desert: {
    name: 'Desert', bg: '#f3dfbf', letter: '#8a4630', stem: '#4f8f4a', leaf: '#7cba68', eye: '#f6d77a',
    colors: ['#f06c8f', '#f7a04a', '#e45a5a'], extras: ['cat'],
    flowers: ['daisy', 'tiny'],
    plants: [['cactus', 5], ['flower', 1]],
  },
  forest: {
    name: 'Night forest', bg: '#111827', letter: '#ece6d6', stem: '#3d7a52', leaf: '#62a873', eye: '#f6d77a',
    colors: ['#e0503f', '#ec9040', '#b98ae0'], extras: ['fireflies'],
    flowers: ['bud', 'tiny'],
    plants: [['fern', 3], ['mushroom', 4], ['hang', 1]],
  },
  ivy: {
    name: 'Rainy ivy', bg: '#25303a', letter: '#dfe6e3', stem: '#2f6b45', leaf: '#58a066', eye: '#f6d77a',
    colors: ['#f2f0ea', '#c9b8f2', '#9fd0f0'], extras: ['rain'],
    flowers: ['tiny', 'bud', 'bell'],
    plants: [['ivy', 5], ['trail', 3]],
  },
}

export const EXTRAS = { butterflies: 'Butterflies', bees: 'Bees', fireflies: 'Fireflies', petals: 'Petals', rain: 'Rain', cat: 'Sleeping cat' }

// size: the font size, in letter dots, that puts the font's own pixels on the dot grid
export const FONTS = {
  jersey: { name: 'Jersey', family: 'Jersey 15', size: 27 },
  silkscreen: { name: 'Silkscreen', family: 'Silkscreen', size: 24 },
  pixelify: { name: 'Pixelify', family: 'Pixelify Sans', size: 22 },
  jacquard: { name: 'Jacquard', family: 'Jacquard 12', size: 26 },
}
