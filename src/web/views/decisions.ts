export interface DecisionActionInput {
  readonly type:
    | 'NominatePlant'
    | 'Bid'
    | 'PassBid'
    | 'OptOutOfAuctions'
    | 'ResolvePlantOwnership'
    | 'BuyResources'
    | 'RearrangeFuel'
    | 'BuildHouses'
    | 'SubmitProduction';
  readonly label: string;
  readonly description: string;
  readonly minAmount?: number;
  readonly maxAmount?: number;
  readonly allowedPlantIds?: readonly number[];
}

export interface DecisionDraftHandlers {
  readonly onSubmit: (type: DecisionActionInput['type'], payload: Record<string, unknown>) => void;
}

const PASS_SCOPE_WARNING: Partial<Record<DecisionActionInput['type'], string>> = {
  PassBid: 'Leaves bidding for the current plant only. You may still bid on later auctions.',
  OptOutOfAuctions: 'Opts you out of the entire auction phase for this round. You cannot buy a plant this round.',
};

export function describeActionScope(action: DecisionActionInput): string {
  return PASS_SCOPE_WARNING[action.type] ?? action.description;
}

export function renderDecisionControls(
  container: HTMLElement,
  actions: readonly DecisionActionInput[],
  handlers: DecisionDraftHandlers,
  inlineError: string | null = null,
): void {
  container.innerHTML = '';

  if (inlineError) {
    const err = document.createElement('div');
    err.className = 'item-box';
    err.setAttribute('role', 'alert');
    err.textContent = inlineError;
    container.appendChild(err);
  }

  for (const action of actions) {
    const card = document.createElement('div');
    card.className = 'item-box stack';
    card.setAttribute('data-action-type', action.type);

    const title = document.createElement('strong');
    title.textContent = action.label;
    card.appendChild(title);

    const desc = document.createElement('span');
    desc.className = 'muted';
    desc.textContent = describeActionScope(action);
    card.appendChild(desc);

    let amountInput: HTMLInputElement | null = null;
    if (action.type === 'Bid' || action.type === 'NominatePlant') {
      const amountLabel = document.createElement('label');
      amountLabel.className = 'muted';
      amountLabel.textContent = `${action.label} amount`;
      amountInput = document.createElement('input');
      amountInput.type = 'number';
      amountInput.step = '1';
      amountInput.inputMode = 'numeric';
      amountInput.required = true;
      amountInput.min = String(action.minAmount ?? 1);
      if (action.maxAmount !== undefined) amountInput.max = String(action.maxAmount);
      amountInput.value = String(action.minAmount ?? 1);
      amountLabel.appendChild(amountInput);
      card.appendChild(amountLabel);
    }

    let plantSelect: HTMLSelectElement | null = null;
    if (action.allowedPlantIds && action.allowedPlantIds.length > 0) {
      const plantLabel = document.createElement('label');
      plantLabel.className = 'muted';
      plantLabel.textContent = `${action.label} plant`;
      plantSelect = document.createElement('select');
      for (const plantId of action.allowedPlantIds) {
        const option = document.createElement('option');
        option.value = String(plantId);
        option.textContent = `Plant #${plantId}`;
        plantSelect.appendChild(option);
      }
      plantLabel.appendChild(plantSelect);
      card.appendChild(plantLabel);
    }

    const submitBtn = document.createElement('button');
    submitBtn.type = 'button';
    submitBtn.className = 'action-button';
    submitBtn.textContent = action.type === 'OptOutOfAuctions'
      ? 'Confirm opt-out of auctions'
      : action.type === 'PassBid'
        ? 'Confirm pass on this auction'
        : `Submit ${action.label}`;

    submitBtn.addEventListener('click', () => {
      const payload: Record<string, unknown> = {};
      if (amountInput) {
        if (!amountInput.reportValidity()) return;
        const parsed = Number(amountInput.value);
        if (!Number.isSafeInteger(parsed)) {
          amountInput.setCustomValidity('Enter a whole number.');
          amountInput.reportValidity();
          return;
        }
        amountInput.setCustomValidity('');
        payload.amount = parsed;
      }
      if (plantSelect) payload.plantId = Number(plantSelect.value);
      handlers.onSubmit(action.type, payload);
    });
    card.appendChild(submitBtn);

    container.appendChild(card);
  }
}
