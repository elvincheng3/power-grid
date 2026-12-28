import type { PendingTransition, RoundPhase, RoundState } from '../contracts/round.js';

export function createRoundState(): RoundState {
  return {
    round: 1,
    phase: 'order',
    activeStep: 1,
    pendingTransitions: [],
    gameEndTriggered: false,
  };
}

export function scheduleStepTransition(
  state: RoundState,
  transition: PendingTransition,
): RoundState {
  if (transition.targetStep <= state.activeStep) {
    return state;
  }

  const isDuplicate = state.pendingTransitions.some(
    (existing) =>
      existing.targetStep === transition.targetStep &&
      existing.effectiveBoundary === transition.effectiveBoundary,
  );
  if (isDuplicate) {
    return state;
  }

  return {
    ...state,
    pendingTransitions: [...state.pendingTransitions, { ...transition }],
  };
}

export function markGameEndTriggered(state: RoundState): RoundState {
  if (state.gameEndTriggered) {
    return state;
  }

  return {
    ...state,
    gameEndTriggered: true,
  };
}

function nextPhaseFor(state: RoundState): { readonly phase: RoundPhase; readonly round: number } {
  switch (state.phase) {
    case 'order':
      return { phase: 'auctions', round: state.round };
    case 'auctions':
      return { phase: 'resources', round: state.round };
    case 'resources':
      return { phase: 'construction', round: state.round };
    case 'construction':
      return state.gameEndTriggered
        ? { phase: 'final-resolution', round: state.round }
        : { phase: 'bureaucracy', round: state.round };
    case 'bureaucracy':
      return { phase: 'order', round: state.round + 1 };
    case 'final-resolution':
      return { phase: 'finished', round: state.round };
    case 'finished':
      return { phase: 'finished', round: state.round };
  }
}

export function advancePhase(state: RoundState): RoundState {
  if (state.phase === 'finished') {
    return state;
  }

  const { phase: nextPhase, round: nextRound } = nextPhaseFor(state);
  let activeStep: 1 | 2 | 3 = state.activeStep;
  const remainingTransitions: PendingTransition[] = [];

  for (const transition of state.pendingTransitions) {
    const shouldApply =
      transition.effectiveBoundary === 'next-phase' ||
      (transition.effectiveBoundary === 'bureaucracy' && nextPhase === 'bureaucracy');

    if (shouldApply) {
      if (transition.targetStep > activeStep) {
        activeStep = transition.targetStep;
      }
    } else {
      remainingTransitions.push(transition);
    }
  }

  return {
    round: nextRound,
    phase: nextPhase,
    activeStep,
    pendingTransitions: remainingTransitions,
    gameEndTriggered: state.gameEndTriggered,
  };
}
