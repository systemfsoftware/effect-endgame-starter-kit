import { Rpc, RpcGroup } from 'effect/rpc'

import { EntryState, GuestbookEntries, GuestbookEntry, ModerationRequest } from './guestbook.schema'
import { ModerationRefusal } from './moderate-guestbook-entry.workflow'
import { SignGuestbook, SignGuestbookRefusal } from './sign-guestbook.workflow'

export const GuestbookRpcs = RpcGroup.make(
  Rpc.make('sign', { payload: SignGuestbook, success: GuestbookEntry, error: SignGuestbookRefusal }),
  Rpc.make('list', { success: GuestbookEntries }),
  Rpc.make('moderate', {
    payload: ModerationRequest,
    success: EntryState,
    error: ModerationRefusal,
  }),
)
