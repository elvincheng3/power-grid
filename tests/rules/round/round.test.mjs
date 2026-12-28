import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advancePhase,
  createRoundState,
  markGameEndTriggered,
  scheduleStepTransition,
} from '../../../dist/engine/round.js';

// Source: Power Grid: Recharged manual, pp. 4, 7-8.
// Rounds cycle order -> auctions -> resources -> construction -> bureaucracy -> order (round + 1).
// Step 2 waits until bureaucracy, Step 3 applies at the next phase boundary,
// and game end skips bureaucracy straight to final-resolution -> finished.

test('full normal round cycle advances phases and increments round after bureaucracy', () => {
  let state = createRoundState();
  assert.deepEqual(state, {
    round: 1,
    phase: 'order',
    activeStep: 1,
    pendingTransitions: [],
    gameEndTriggered: false,
  });

  state = advancePhase(state);
  assert.equal(state.phase, 'auctions');
  assert.equal(state.round, 1);

  state = advancePhase(state);
  assert.equal(state.phase, 'resources');
  assert.equal(state.round, 1);

  state = advancePhase(state);
  assert.equal(state.phase, 'construction');
  assert.equal(state.round, 1);

  state = advancePhase(state);
  assert.equal(state.phase, 'bureaucracy');
  assert.equal(state.round, 1);

  state = advancePhase(state);
  assert.equal(state.phase, 'order');
  assert.equal(state.round, 2);
});

test('Step 2 transition waits until entering bureaucracy and does not mutate inputs', () => {
  const initial = createRoundState();
  const snapshot = structuredClone(initial);

  const scheduled = scheduleStepTransition(initial, {
    targetStep: 2,
    effectiveBoundary: 'bureaucracy',
  });
  assert.deepEqual(initial, snapshot);
  assert.equal(scheduled.activeStep, 1);
  assert.equal(scheduled.pendingTransitions.length, 1);

  // Duplicates and <= activeStep are ignored
  const duplicate = scheduleStepTransition(scheduled, {
    targetStep: 2,
    effectiveBoundary: 'bureaucracy',
  });
  assert.equal(duplicate.pendingTransitions.length, 1);

  const afterAuctions = advancePhase(scheduled);
  assert.equal(afterAuctions.phase, 'auctions');
  assert.equal(afterAuctions.activeStep, 1);

  const afterResources = advancePhase(afterAuctions);
  assert.equal(afterResources.phase, 'resources');
  assert.equal(afterResources.activeStep, 1);

  const afterConstruction = advancePhase(afterResources);
  assert.equal(afterConstruction.phase, 'construction');
  assert.equal(afterConstruction.activeStep, 1);

  const atBureaucracy = advancePhase(afterConstruction);
  assert.equal(atBureaucracy.phase, 'bureaucracy');
  assert.equal(atBureaucracy.activeStep, 2);
  assert.deepEqual(atBureaucracy.pendingTransitions, []);

  // Ignored because step 2 <= activeStep 2
  const lower = scheduleStepTransition(atBureaucracy, {
    targetStep: 2,
    effectiveBoundary: 'next-phase',
  });
  assert.deepEqual(lower.pendingTransitions, []);
});

test('Step 3 transition waits until the next phase boundary', () => {
  let state = createRoundState();
  state = advancePhase(state); // auctions
  state = scheduleStepTransition(state, {
    targetStep: 3,
    effectiveBoundary: 'next-phase',
  });
  assert.equal(state.activeStep, 1);
  assert.equal(state.phase, 'auctions');

  state = advancePhase(state); // resources
  assert.equal(state.phase, 'resources');
  assert.equal(state.activeStep, 3);
  assert.deepEqual(state.pendingTransitions, []);
});

test('gameEndTriggered does not skip construction, skips bureaucracy, and ends in finished', () => {
  let state = createRoundState();
  state = advancePhase(state); // auctions
  state = advancePhase(state); // resources
  state = advancePhase(state); // construction

  const beforeTrigger = structuredClone(state);
  state = markGameEndTriggered(state);
  assert.equal(beforeTrigger.gameEndTriggered, false);
  assert.equal(state.phase, 'construction');
  assert.equal(state.gameEndTriggered, true);

  state = advancePhase(state);
  assert.equal(state.phase, 'final-resolution');
  assert.equal(state.round, 1);

  state = advancePhase(state);
  assert.equal(state.phase, 'finished');
  assert.equal(state.round, 1);

  // finished remains finished
  state = advancePhase(state);
  assert.equal(state.phase, 'finished');
});
