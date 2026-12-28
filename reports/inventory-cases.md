# INV-CAPACITY acceptance cases

Status: specified and red-confirmed against the bootstrap stub. The pending
tests are not part of the enabled stable suite and do not establish integrated
game correctness.

## Source and expectation

Source: *Power Grid: Recharged* English manual, printed page 3, “The Power
Plants,” item 3 and its examples. A plant may store only resource types it
needs and no more than twice the number of its resource symbols. For a hybrid,
the total coal and oil together is limited to twice consumption. The manual's
example plant 05 with consumption 2 stores up to four coal and/or oil in any
combination. An ecological plant needs no resources and cannot store any.

`canStoreFuel` returns false for negative or fractional fuel quantities or
consumption as API validation. Those invalid-input expectations are not
tabletop rulings.

## Finite local domain

The pending suite fully enumerates the synthetic local domain where each fuel
quantity is in `{0,1,2,3,4,5}` for (1) a coal plant with consumption 2 and (2)
a coal/oil hybrid with consumption 2. That is 1,296 cases per plant, 2,592
total. Expected results come from direct manual arithmetic: reject positive
unsupported fuel types and accept a compatible total no greater than 4. This
is a bounded local capacity domain, not complete gameplay or all component
data.

Run the targeted test with:

```sh
node --test tests/pending/inventory/capacity.test.mjs
```

## Red evidence

The targeted command ran against the coordinator's `canStoreFuel` stub, which
returns true. All 16 test groups failed on expected false cases, including
over-capacity, incompatible resource types, eco storage, invalid quantities,
and the exhaustive local domains. Output is preserved in
`reports/inventory-red.txt`. The failures are behavioral; module loading
succeeded.
