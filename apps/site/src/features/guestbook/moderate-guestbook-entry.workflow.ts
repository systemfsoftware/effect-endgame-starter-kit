import { Workflow } from '@systemfsoftware/effect-cell-types'
import { createMachine } from '@systemfsoftware/xstate'
import * as Match from 'effect/Match'
import * as Result from 'effect/Result'
import * as S from 'effect/Schema'

import {
  EntryNotFound,
  EntryState,
  LifecycleEvent,
  StoredEntryState,
  StoredStateInvalid,
  TransitionConflict,
} from './guestbook.schema.ts'

const ModerateGuestbookEntryTypeId: unique symbol = Symbol.for('site/ModerateGuestbookEntry')

export class ModerateGuestbookEntry
  extends S.Class<ModerateGuestbookEntry, { readonly brand: unique symbol }>('ModerateGuestbookEntry')({
    state: StoredEntryState,
    event: LifecycleEvent,
  })
{
  static readonly [Workflow.InstrumentationBrand]: Record<never, never> = {}
}

export class EntryMoved extends S.TaggedClass<EntryMoved, { readonly brand: unique symbol }>()('EntryMoved', {
  from: EntryState,
  to: EntryState,
  actions: S.Int,
}) {
  readonly [ModerateGuestbookEntryTypeId] = ModerateGuestbookEntryTypeId
}

export class IllegalTransition
  extends S.TaggedError<IllegalTransition, { readonly brand: unique symbol }>()('IllegalTransition', {
    state: EntryState,
    event: LifecycleEvent,
  })
{
  override get message(): string {
    return `An entry that is ${this.state} can't take ${this.event}.`
  }
}

export const ModerationRefusal = S.Union([IllegalTransition, StoredStateInvalid, TransitionConflict, EntryNotFound])
export type ModerationRefusal = S.Schema.Type<typeof ModerationRefusal>

const lifecycle = createMachine({
  initial: 'Visible',
  states: {
    Visible: { on: { Flag: { target: 'Flagged' } } },
    Flagged: { on: { Vouch: { target: 'Visible' }, Flag: { target: 'Hidden' } } },
    Hidden: {},
  },
}).provide({})

export const moderateGuestbookEntry = Workflow.make({
  command: ModerateGuestbookEntry,
  decision: EntryMoved,
  error: IllegalTransition,
  decide: (command) => {
    const snapshot = lifecycle.resolveState({ value: command.state })
    const [next, actions] = lifecycle.transition(snapshot, { type: command.event })
    return Match.value(next === snapshot).pipe(
      Match.when(true, () => Result.fail(new IllegalTransition({ state: command.state, event: command.event }))),
      Match.when(
        false,
        () => Result.succeed(new EntryMoved({ from: command.state, to: next.value, actions: actions.length })),
      ),
      Match.exhaustive,
    )
  },
})
