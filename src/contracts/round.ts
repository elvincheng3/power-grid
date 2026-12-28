export type RoundPhase =
  | 'order'
  | 'auctions'
  | 'resources'
  | 'construction'
  | 'bureaucracy'
  | 'final-resolution'
  | 'finished';

export interface PendingTransition {
  readonly targetStep: 2 | 3;
  readonly effectiveBoundary: 'bureaucracy' | 'next-phase';
}

export interface RoundState {
  readonly round: number;
  readonly phase: RoundPhase;
  readonly activeStep: 1 | 2 | 3;
  readonly pendingTransitions: readonly PendingTransition[];
  readonly gameEndTriggered: boolean;
}
