import type { Rpc, RpcGroup } from 'effect/rpc'
import { describe, expect, test } from 'tstyche'
import type { DatabaseUnreachable } from '../src/api/check-health.workflow.ts'
import type { HealthRpcs } from '../src/api/site-rpcs.ts'
import type { GuestbookRpcs } from '../src/features/guestbook/guestbook-rpcs.ts'
import type {
  EntryState,
  GuestbookEntries,
  GuestbookEntry,
  ModerationRequest,
} from '../src/features/guestbook/guestbook.schema.ts'
import type { ModerationRefusal } from '../src/features/guestbook/moderate-guestbook-entry.workflow.ts'
import type { SignGuestbook, SignGuestbookRefusal } from '../src/features/guestbook/sign-guestbook.workflow.ts'

type Rpcs = RpcGroup.Rpcs<typeof GuestbookRpcs>
type Procedure<Tag extends Rpcs['_tag']> = Extract<Rpcs, { readonly _tag: Tag }>
type SignProcedure = Procedure<'sign'>
type ListProcedure = Procedure<'list'>
type ModerateProcedure = Procedure<'moderate'>
type HealthProcedure = RpcGroup.Rpcs<typeof HealthRpcs>

describe('the guestbook RPC contracts stay exact at each procedure boundary', () => {
  test('the sign request payload is exactly its command schema', () => {
    expect<Rpc.Payload<SignProcedure>>().type.toBeAssignableFrom<SignGuestbook>()
    expect<SignGuestbook>().type.toBeAssignableFrom<Rpc.Payload<SignProcedure>>()
  })

  test('the moderate request payload is exactly its command schema', () => {
    expect<Rpc.Payload<ModerateProcedure>>().type.toBeAssignableFrom<ModerationRequest>()
    expect<ModerationRequest>().type.toBeAssignableFrom<Rpc.Payload<ModerateProcedure>>()
  })

  test('the sign success is exactly a guestbook entry', () => {
    expect<Rpc.Success<SignProcedure>>().type.toBeAssignableFrom<GuestbookEntry>()
    expect<GuestbookEntry>().type.toBeAssignableFrom<Rpc.Success<SignProcedure>>()
  })

  test('the list success is exactly the guestbook entry collection', () => {
    expect<Rpc.Success<ListProcedure>>().type.toBeAssignableFrom<GuestbookEntries>()
    expect<GuestbookEntries>().type.toBeAssignableFrom<Rpc.Success<ListProcedure>>()
  })

  test('the moderate success is exactly the closed entry state', () => {
    expect<Rpc.Success<ModerateProcedure>>().type.toBeAssignableFrom<EntryState>()
    expect<EntryState>().type.toBeAssignableFrom<Rpc.Success<ModerateProcedure>>()
  })

  test('the sign error union is exactly the declared sign refusals', () => {
    expect<Rpc.Error<SignProcedure>>().type.toBeAssignableFrom<SignGuestbookRefusal>()
    expect<SignGuestbookRefusal>().type.toBeAssignableFrom<Rpc.Error<SignProcedure>>()
  })

  test('the moderate error union is exactly the declared moderation refusals', () => {
    expect<Rpc.Error<ModerateProcedure>>().type.toBeAssignableFrom<ModerationRefusal>()
    expect<ModerationRefusal>().type.toBeAssignableFrom<Rpc.Error<ModerateProcedure>>()
  })

  test('the health error union is exactly the declared database refusal', () => {
    expect<Rpc.Error<HealthProcedure>>().type.toBeAssignableFrom<DatabaseUnreachable>()
    expect<DatabaseUnreachable>().type.toBeAssignableFrom<Rpc.Error<HealthProcedure>>()
  })
})
