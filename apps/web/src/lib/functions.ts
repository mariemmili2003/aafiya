import { connectFunctionsEmulator, getFunctions } from 'firebase/functions';

import { app, functionsRegion, useEmulators } from './firebase';

/** For callable functions (httpsCallable). HTTP routes use apiFetch in api.ts. */
export const functions = getFunctions(app, functionsRegion);
if (useEmulators) connectFunctionsEmulator(functions, '127.0.0.1', 5001);
