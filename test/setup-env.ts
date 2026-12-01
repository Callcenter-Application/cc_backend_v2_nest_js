import { inject } from 'vitest';

// Points the app at the containers started in global-setup.ts before any test imports AppModule.
Object.assign(process.env, inject('env'));
