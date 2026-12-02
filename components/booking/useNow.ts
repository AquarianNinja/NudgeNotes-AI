'use client';

import * as React from 'react';

/** Current time rounded to the minute, as a render-pure external store (0 during server render). */
const subscribe = (cb: () => void) => {
  const t = setInterval(cb, 30_000);
  return () => clearInterval(t);
};
const snapshot = () => Math.floor(Date.now() / 60_000) * 60_000;

export function useNow() {
  return React.useSyncExternalStore(subscribe, snapshot, () => 0);
}
