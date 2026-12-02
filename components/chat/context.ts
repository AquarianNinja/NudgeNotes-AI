'use client';

import * as React from 'react';

export type ChatDialogKind = 'chat' | 'group' | 'room' | 'invite';

/** Shared by the Team Chat shell and its panes: the viewer id and a way to open the creation dialogs. */
export const ChatShellCtx = React.createContext<{ meId: string; openDialog: (d: ChatDialogKind, opts?: { meetingId?: string }) => void }>({
  meId: '',
  openDialog: () => {},
});

export function useChatShell() {
  return React.useContext(ChatShellCtx);
}
