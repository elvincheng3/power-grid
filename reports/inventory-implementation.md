# INV-CAPACITY handoff

Status: implemented and focused tests green; integration remains with the coordinator.

## Source and contract

The cases author froze `tests/pending/inventory/capacity.test.mjs` and reported the bootstrap stub's behavioral red run in `reports/inventory-red.txt` (16 groups failed with module loading successful). The rules reviewer approved INV-CAP-001 against the Recharged manual, printed p. 3, “The Power Plants,” item 3 and examples. That source says each plant stores only resource types it uses and no more than twice its consumption; coal/oil hybrids share total capacity; ecological plants do not store resources.

## Change

`src/engine/inventory.ts` now implements `canStoreFuel`. It checks each quantity and consumption as a nonnegative safe integer, rejects unsupported or duplicate plant resource types, rejects positive quantities of unsupported fuels, and sums allowed fuels against `2 * consumption`. BigInt arithmetic keeps the capacity comparison exact when valid safe integer inputs approach the Number limit. Empty resource-type plants accept only zero consumption and an all-zero allocation.

## Validation

Before changing the stub, I ran `npm run build` followed by both the pending acceptance tests and the independent challenge tests. The true-return stub produced a behavioral red result: all 26 cases failed, with assertion output showing the stub accepted over-capacity and incompatible fuel. This was not a module or setup failure.

After implementation, I ran:

```sh
npm run build
node --test tests/pending/inventory/capacity.test.mjs tests/challenges/inventory/capacity.test.mjs
```

Result: 26/26 passed. This includes two synthetic local domains of 1,296 assignments each and independent reviewer challenges for each single-resource type, hybrid capacity, and ecological rejection. These finite local domains are not full-game enumeration. No integration suite or full-game configuration is claimed.

## Handoff

The coordinator should review and integrate this module, then enable the frozen tests in the stable suite when the packet is integrated. No git operations were performed by this worker.
