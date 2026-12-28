import type { NetworkBoard, ConnectionQuote } from '../contracts/network.js';
/** Pending API seam: no game configuration enabled. */
export function quoteConnection(_board: NetworkBoard, _selectedRegions: readonly string[], _ownedCities: readonly string[], _destination: string): ConnectionQuote | null { return null; }
