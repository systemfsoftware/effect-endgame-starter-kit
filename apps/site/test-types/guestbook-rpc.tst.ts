import type { Rpc, RpcGroup } from 'effect/rpc'
import { describe, expect, test } from 'tstyche'
import { GuestbookRpcs } from '../src/features/guestbook/guestbook-rpcs'
import type {
  EntryNotFound,
  EntryState,
  GuestbookEntries,
  GuestbookEntry,
  ModerationRequest,
  StoredStateInvalid,
  TransitionConflict,
} from '../src/features/guestbook/guestbook.schema'
import type { IllegalTransition } from '../src/features/guestbook/moderate-guestbook-entry.workflow'
import type {
  MessageMissing,
  MessageTooLong,
  NameMissing,
  NameTooLong,
  SignGuestbook,
  SignGuestbookRefusal,
} from '../src/features/guestbook/sign-guestbook.workflow'

type Rpcs = RpcGroup.Rpcs<typeof GuestbookRpcs>
type Procedure<Tag extends Rpcs['_tag']> = Extract<Rpcs, { readonly _tag: Tag }>
type SignProcedure = Procedure<'sign'>
type ListProcedure = Procedure<'list'>
type ModerateProcedure = Procedure<'moderate'>

describe('the guestbook RPC contracts stay closed at each procedure boundary', () => {
  test('the sign request payload is its command schema, never a widened value', () => {
    expect<Rpc.Payload<SignProcedure>>().type.toBeAssignableFrom<SignGuestbook>()
    expect<Rpc.Payload<SignProcedure>>().type.not.toBeAssignableFrom<string>()
  })

  test('the moderate request payload is its command schema, never a widened value', () => {
    expect<Rpc.Payload<ModerateProcedure>>().type.toBeAssignableFrom<ModerationRequest>()
    expect<Rpc.Payload<ModerateProcedure>>().type.not.toBeAssignableFrom<string>()
  })

  test('the sign success is a guestbook entry, never a raw value', () => {
    expect<Rpc.Success<SignProcedure>>().type.toBeAssignableFrom<GuestbookEntry>()
    expect<Rpc.Success<SignProcedure>>().type.not.toBeAssignableFrom<string>()
  })

  test('the list success is the guestbook entry collection, never a raw value', () => {
    expect<Rpc.Success<ListProcedure>>().type.toBeAssignableFrom<GuestbookEntries>()
    expect<Rpc.Success<ListProcedure>>().type.not.toBeAssignableFrom<string>()
  })

  test('the moderate success is the closed entry state', () => {
    expect<Rpc.Success<ModerateProcedure>>().type.toBeAssignableFrom<EntryState>()
    expect<Rpc.Success<ModerateProcedure>>().type.not.toBeAssignableFrom<string>()
  })

  test('the sign error union contains every declared sign refusal', () => {
    expect<Rpc.Error<SignProcedure>>().type.toBeAssignableFrom<SignGuestbookRefusal>()
    expect<Rpc.Error<SignProcedure>>().type.toBeAssignableFrom<NameMissing>()
    expect<Rpc.Error<SignProcedure>>().type.toBeAssignableFrom<NameTooLong>()
    expect<Rpc.Error<SignProcedure>>().type.toBeAssignableFrom<MessageMissing>()
    expect<Rpc.Error<SignProcedure>>().type.toBeAssignableFrom<MessageTooLong>()
    expect<Rpc.Error<SignProcedure>>().type.not.toBeAssignableFrom<string>()
  })

  test('the moderate error union contains every declared moderation refusal', () => {
    expect<Rpc.Error<ModerateProcedure>>().type.toBeAssignableFrom<IllegalTransition>()
    expect<Rpc.Error<ModerateProcedure>>().type.toBeAssignableFrom<StoredStateInvalid>()
    expect<Rpc.Error<ModerateProcedure>>().type.toBeAssignableFrom<TransitionConflict>()
    expect<Rpc.Error<ModerateProcedure>>().type.toBeAssignableFrom<EntryNotFound>()
    expect<Rpc.Error<ModerateProcedure>>().type.not.toBeAssignableFrom<string>()
  })
})
