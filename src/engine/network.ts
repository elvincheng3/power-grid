import type { NetworkBoard, ConnectionQuote } from '../contracts/network.js';

const MAX_SAFE_BIGINT = BigInt(Number.MAX_SAFE_INTEGER);

interface HeapEntry {
  readonly node: string;
  readonly dist: bigint;
}

class MinHeap {
  private readonly items: HeapEntry[] = [];

  get size(): number {
    return this.items.length;
  }

  push(entry: HeapEntry): void {
    this.items.push(entry);
    this.siftUp(this.items.length - 1);
  }

  pop(): HeapEntry | undefined {
    const items = this.items;
    if (items.length === 0) return undefined;
    const top = items[0]!;
    const last = items.pop()!;
    if (items.length > 0) {
      items[0] = last;
      this.siftDown(0);
    }
    return top;
  }

  private siftUp(index: number): void {
    const items = this.items;
    let current = index;
    while (current > 0) {
      const parent = (current - 1) >> 1;
      if (items[current]!.dist >= items[parent]!.dist) break;
      const tmp = items[current]!;
      items[current] = items[parent]!;
      items[parent] = tmp;
      current = parent;
    }
  }

  private siftDown(index: number): void {
    const items = this.items;
    let current = index;
    const length = items.length;
    while (true) {
      const left = current * 2 + 1;
      const right = left + 1;
      let smallest = current;
      if (left < length && items[left]!.dist < items[smallest]!.dist) {
        smallest = left;
      }
      if (right < length && items[right]!.dist < items[smallest]!.dist) {
        smallest = right;
      }
      if (smallest === current) break;
      const tmp = items[current]!;
      items[current] = items[smallest]!;
      items[smallest] = tmp;
      current = smallest;
    }
  }
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}

function addUndirectedEdge(
  adjacency: Map<string, Map<string, bigint>>,
  from: string,
  to: string,
  cost: bigint,
): void {
  let fromNeighbors = adjacency.get(from);
  if (fromNeighbors === undefined) {
    fromNeighbors = new Map<string, bigint>();
    adjacency.set(from, fromNeighbors);
  }
  const existing = fromNeighbors.get(to);
  if (existing === undefined || cost < existing) {
    fromNeighbors.set(to, cost);
  }
}

/**
 * Computes the cheapest undirected connection quote from any city in
 * `ownedCities` to `destination` using only cities and edges inside
 * `selectedRegions`. Returns `null` if `destination` is outside
 * `selectedRegions` or unreachable within the enabled subgraph.
 */
export function quoteConnection(
  board: NetworkBoard,
  selectedRegions: readonly string[],
  ownedCities: readonly string[],
  destination: string,
): ConnectionQuote | null {
  if (!board || !Array.isArray(board.cities) || !Array.isArray(board.edges)) {
    throw new RangeError('Board must contain cities and edges arrays.');
  }
  if (!Array.isArray(selectedRegions)) {
    throw new RangeError('selectedRegions must be an array.');
  }
  if (!Array.isArray(ownedCities)) {
    throw new RangeError('ownedCities must be an array.');
  }

  const cityRegion = new Map<string, string>();
  const knownRegions = new Set<string>();
  for (const city of board.cities) {
    if (!city || !isNonEmptyString(city.id) || !isNonEmptyString(city.region)) {
      throw new RangeError('Each board city must have non-empty string id and region.');
    }
    if (cityRegion.has(city.id)) {
      throw new RangeError(`Duplicate city id: ${city.id}`);
    }
    cityRegion.set(city.id, city.region);
    knownRegions.add(city.region);
  }

  const selectedRegionSet = new Set<string>();
  for (const region of selectedRegions) {
    if (!isNonEmptyString(region)) {
      throw new RangeError('Each selected region must be a non-empty string.');
    }
    if (!knownRegions.has(region)) {
      throw new RangeError(`Unknown selected region: ${region}`);
    }
    if (selectedRegionSet.has(region)) {
      throw new RangeError(`Duplicate selected region: ${region}`);
    }
    selectedRegionSet.add(region);
  }

  const adjacency = new Map<string, Map<string, bigint>>();
  for (const edge of board.edges) {
    if (!edge || !isNonEmptyString(edge.from) || !isNonEmptyString(edge.to)) {
      throw new RangeError('Each board edge must have non-empty string endpoints.');
    }
    const fromRegion = cityRegion.get(edge.from);
    const toRegion = cityRegion.get(edge.to);
    if (fromRegion === undefined || toRegion === undefined) {
      throw new RangeError(`Edge references unknown city: ${edge.from} -> ${edge.to}`);
    }
    if (!Number.isSafeInteger(edge.cost) || edge.cost < 0) {
      throw new RangeError(`Edge cost must be a nonnegative safe integer: ${String(edge.cost)}`);
    }
    if (edge.from === edge.to) {
      continue;
    }
    if (selectedRegionSet.has(fromRegion) && selectedRegionSet.has(toRegion)) {
      const weight = BigInt(edge.cost);
      addUndirectedEdge(adjacency, edge.from, edge.to, weight);
      addUndirectedEdge(adjacency, edge.to, edge.from, weight);
    }
  }

  if (!isNonEmptyString(destination)) {
    throw new RangeError('Destination must be a non-empty string.');
  }
  const destinationRegion = cityRegion.get(destination);
  if (destinationRegion === undefined) {
    throw new RangeError(`Unknown destination city: ${destination}`);
  }

  const ownedSet = new Set<string>();
  for (const owned of ownedCities) {
    if (!isNonEmptyString(owned)) {
      throw new RangeError('Each owned city must be a non-empty string.');
    }
    const ownedRegion = cityRegion.get(owned);
    if (ownedRegion === undefined) {
      throw new RangeError(`Unknown owned city: ${owned}`);
    }
    if (ownedSet.has(owned)) {
      throw new RangeError(`Duplicate owned city: ${owned}`);
    }
    if (!selectedRegionSet.has(ownedRegion)) {
      throw new RangeError(`Owned city is outside selected regions: ${owned}`);
    }
    ownedSet.add(owned);
  }

  if (ownedSet.has(destination)) {
    throw new RangeError(`Destination is already owned: ${destination}`);
  }

  if (!selectedRegionSet.has(destinationRegion)) {
    return null;
  }

  if (ownedSet.size === 0) {
    return { cost: 0, path: [destination] };
  }

  const dist = new Map<string, bigint>();
  const prev = new Map<string, string | null>();
  const heap = new MinHeap();

  for (const origin of ownedSet) {
    dist.set(origin, 0n);
    prev.set(origin, null);
    heap.push({ node: origin, dist: 0n });
  }

  while (heap.size > 0) {
    const current = heap.pop()!;
    const knownDist = dist.get(current.node);
    if (knownDist === undefined || current.dist !== knownDist) {
      continue;
    }
    if (current.node === destination) {
      break;
    }
    const neighbors = adjacency.get(current.node);
    if (neighbors === undefined) {
      continue;
    }
    for (const [neighbor, weight] of neighbors) {
      const candidateDist = current.dist + weight;
      const existingDist = dist.get(neighbor);
      if (existingDist === undefined || candidateDist < existingDist) {
        dist.set(neighbor, candidateDist);
        prev.set(neighbor, current.node);
        heap.push({ node: neighbor, dist: candidateDist });
      }
    }
  }

  const bestCost = dist.get(destination);
  if (bestCost === undefined) {
    return null;
  }
  if (bestCost > MAX_SAFE_BIGINT) {
    throw new RangeError('Cheapest connection cost exceeds Number.MAX_SAFE_INTEGER.');
  }

  const path: string[] = [];
  let cursor: string | null = destination;
  while (cursor !== null) {
    path.push(cursor);
    cursor = prev.get(cursor) ?? null;
  }
  path.reverse();

  return { cost: Number(bestCost), path };
}
