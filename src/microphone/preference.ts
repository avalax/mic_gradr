import { storedPreference } from '../ui/stored-preference';

type Processing = 'off' | 'on';

const isProcessing = (value: unknown): value is Processing => value === 'off' || value === 'on';

// Whether the measurement asks for the processing of conferencing programs; without a choice it
// asks for the signal of the input ("off").
export const processingPreference = storedPreference('processing', isProcessing, 'off');
