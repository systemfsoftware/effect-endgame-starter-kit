import * as Result from 'effect/Result'
import * as Schema from 'effect/Schema'
import { describe, expect, test } from 'tstyche'
import {
  EntryId,
  EntryState,
  GuestMessage,
  GuestName,
  StoredEntryState,
} from '../src/features/guestbook/guestbook.schema.ts'

describe('the guestbook schemas keep decoded values distinct from their stored forms', () => {
  test('a guest name rejects a raw string', () => {
    expect<GuestName>().type.not.toBeAssignableFrom<string>()
  })

  test('decoding a guest name produces its branded value', () => {
    expect<GuestName>().type.toBeAssignableFrom(Result.getOrThrow(Schema.decodeResult(GuestName)('Ada')))
  })

  test('a guest message rejects a raw string', () => {
    expect<GuestMessage>().type.not.toBeAssignableFrom<string>()
  })

  test('decoding a guest message produces its branded value', () => {
    expect<GuestMessage>().type.toBeAssignableFrom(Result.getOrThrow(Schema.decodeResult(GuestMessage)('Hello there')))
  })

  test('an entry id rejects a raw number', () => {
    expect<EntryId>().type.not.toBeAssignableFrom<number>()
  })

  test('an entry state rejects a raw string', () => {
    expect<EntryState>().type.not.toBeAssignableFrom<string>()
  })

  test('a stored entry state encodes from a string', () => {
    expect<Schema.Codec.Encoded<typeof StoredEntryState>>().type.toBeAssignableFrom<string>()
    expect<string>().type.toBeAssignableFrom<Schema.Codec.Encoded<typeof StoredEntryState>>()
  })

  test('a stored entry state decodes to the closed entry state union', () => {
    expect<EntryState>().type.toBeAssignableFrom<Schema.Schema.Type<typeof StoredEntryState>>()
    expect<Schema.Schema.Type<typeof StoredEntryState>>().type.toBeAssignableFrom<EntryState>()
  })
})
