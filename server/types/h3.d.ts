import type { AuthSessionData } from './session';

declare module 'h3' {
  interface H3EventContext {
    session?: AuthSessionData;
    requestId: string;
    requestStart: number;
  }
}

export {};
