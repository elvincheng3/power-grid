/** Visual SVG coordinates for the 42 Germany cities (decoupled from rules data). */
export interface CityCoord {
  readonly id: string;
  readonly name: string;
  readonly region: 'green' | 'brown' | 'red' | 'blue' | 'yellow' | 'purple';
  readonly x: number;
  readonly y: number;
}

export const REGION_COLORS: Record<CityCoord['region'], { fill: string; stroke: string }> = {
  green: { fill: '#dcfce7', stroke: '#15803d' },
  brown: { fill: '#ede5df', stroke: '#6d4c3d' },
  red: { fill: '#fee2e2', stroke: '#b91c1c' },
  blue: { fill: '#dbeafe', stroke: '#1d4ed8' },
  yellow: { fill: '#fef9c3', stroke: '#ca8a04' },
  purple: { fill: '#f3e8ff', stroke: '#7e22ce' },
};

export const GERMANY_CITY_COORDS: readonly CityCoord[] = [
  // Green (North)
  { id: 'flensburg', name: 'Flensburg', region: 'green', x: 300, y: 55 },
  { id: 'kiel', name: 'Kiel', region: 'green', x: 360, y: 105 },
  { id: 'lubeck', name: 'Lübeck', region: 'green', x: 430, y: 135 },
  { id: 'cuxhaven', name: 'Cuxhaven', region: 'green', x: 245, y: 145 },
  { id: 'wilhelmshaven', name: 'Wilhelmshaven', region: 'green', x: 185, y: 185 },
  { id: 'hamburg', name: 'Hamburg', region: 'green', x: 350, y: 180 },
  { id: 'bremen', name: 'Bremen', region: 'green', x: 255, y: 225 },
  // Brown (Northeast)
  { id: 'rostock', name: 'Rostock', region: 'brown', x: 545, y: 105 },
  { id: 'schwerin', name: 'Schwerin', region: 'brown', x: 490, y: 185 },
  { id: 'torgelow', name: 'Torgelow', region: 'brown', x: 675, y: 155 },
  { id: 'magdeburg', name: 'Magdeburg', region: 'brown', x: 495, y: 295 },
  { id: 'berlin', name: 'Berlin', region: 'brown', x: 635, y: 265 },
  { id: 'frankfurt-o', name: 'Frankfurt (O)', region: 'brown', x: 725, y: 285 },
  { id: 'hannover', name: 'Hannover', region: 'brown', x: 355, y: 285 },
  // Red (West)
  { id: 'osnabruck', name: 'Osnabrück', region: 'red', x: 195, y: 290 },
  { id: 'munster', name: 'Münster', region: 'red', x: 160, y: 345 },
  { id: 'duisburg', name: 'Duisburg', region: 'red', x: 95, y: 390 },
  { id: 'essen', name: 'Essen', region: 'red', x: 145, y: 395 },
  { id: 'dortmund', name: 'Dortmund', region: 'red', x: 205, y: 395 },
  { id: 'dusseldorf', name: 'Düsseldorf', region: 'red', x: 115, y: 440 },
  { id: 'kassel', name: 'Kassel', region: 'red', x: 335, y: 400 },
  // Blue (Southwest)
  { id: 'aachen', name: 'Aachen', region: 'blue', x: 65, y: 485 },
  { id: 'koln', name: 'Köln', region: 'blue', x: 140, y: 485 },
  { id: 'trier', name: 'Trier', region: 'blue', x: 105, y: 575 },
  { id: 'wiesbaden', name: 'Wiesbaden', region: 'blue', x: 215, y: 525 },
  { id: 'frankfurt-m', name: 'Frankfurt (M)', region: 'blue', x: 270, y: 525 },
  { id: 'saarbrucken', name: 'Saarbrücken', region: 'blue', x: 145, y: 635 },
  { id: 'mannheim', name: 'Mannheim', region: 'blue', x: 245, y: 605 },
  // Yellow (East/Central)
  { id: 'halle', name: 'Halle', region: 'yellow', x: 525, y: 375 },
  { id: 'leipzig', name: 'Leipzig', region: 'yellow', x: 585, y: 395 },
  { id: 'dresden', name: 'Dresden', region: 'yellow', x: 695, y: 415 },
  { id: 'erfurt', name: 'Erfurt', region: 'yellow', x: 455, y: 430 },
  { id: 'fulda', name: 'Fulda', region: 'yellow', x: 355, y: 495 },
  { id: 'wurzburg', name: 'Würzburg', region: 'yellow', x: 370, y: 570 },
  { id: 'nurnberg', name: 'Nürnberg', region: 'yellow', x: 470, y: 585 },
  // Purple (South)
  { id: 'freiburg', name: 'Freiburg', region: 'purple', x: 190, y: 725 },
  { id: 'konstanz', name: 'Konstanz', region: 'purple', x: 285, y: 755 },
  { id: 'stuttgart', name: 'Stuttgart', region: 'purple', x: 295, y: 665 },
  { id: 'augsburg', name: 'Augsburg', region: 'purple', x: 420, y: 705 },
  { id: 'munchen', name: 'München', region: 'purple', x: 505, y: 725 },
  { id: 'regensburg', name: 'Regensburg', region: 'purple', x: 545, y: 625 },
  { id: 'passau', name: 'Passau', region: 'purple', x: 625, y: 685 },
];
