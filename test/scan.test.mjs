import assert from 'node:assert/strict'
import test from 'node:test'
import { canSkipSessionRead, entrySeenAfterFile } from '../lib/index.js'

const REVISION = '1:2:3:4:5'

function makeEntry(overrides = {}) {
  return {
    revision: REVISION,
    lastSeq: 7,
    costs: { CNY: 0, USD: 0 },
    updatedAt: 10_000,
    ...overrides,
  }
}

function makeRecord(overrides = {}) {
  return { live: false, header: { id: 'session-1', cwd: '/tmp' }, ...overrides }
}

function makeSnapshot(overrides = {}) {
  return { revision: REVISION, location: { kind: 'jsonl', path: '/tmp/session.jsonl.zstd' }, ...overrides }
}

test('skips a cold session whose stored revision matches the ledger', () => {
  assert.equal(canSkipSessionRead(makeRecord(), makeEntry(), makeSnapshot()), true)
})

test('always reads a live session even when the stored revision matches', () => {
  assert.equal(canSkipSessionRead(makeRecord({ live: true }), makeEntry(), makeSnapshot()), false)
})

test('reads when the stored revision changed', () => {
  assert.equal(canSkipSessionRead(makeRecord(), makeEntry(), makeSnapshot({ revision: '9:9:9:9:9' })), false)
})

test('reads when the ledger has no revision yet', () => {
  assert.equal(canSkipSessionRead(makeRecord(), makeEntry({ revision: undefined }), makeSnapshot()), false)
})

test('reads when the ledger entry is missing a currency bucket', () => {
  assert.equal(canSkipSessionRead(makeRecord(), makeEntry({ costs: { CNY: 0 } }), makeSnapshot()), false)
})

test('reads when the ledger entry has no valid lastSeq', () => {
  assert.equal(canSkipSessionRead(makeRecord(), makeEntry({ lastSeq: undefined }), makeSnapshot()), false)
  assert.equal(canSkipSessionRead(makeRecord(), makeEntry({ lastSeq: -1 }), makeSnapshot()), false)
})

test('reads when the persistence backend has no snapshot', () => {
  assert.equal(canSkipSessionRead(makeRecord(), makeEntry(), undefined), false)
})

test('only seeds a revision when the file is clearly older than the ledger touch', () => {
  assert.equal(entrySeenAfterFile(makeEntry(), 6_999), true)
  assert.equal(entrySeenAfterFile(makeEntry(), 7_000), false)
  assert.equal(entrySeenAfterFile(makeEntry(), null), false)
  assert.equal(entrySeenAfterFile(makeEntry(), Number.NaN), false)
  assert.equal(entrySeenAfterFile(makeEntry({ updatedAt: 0 }), 1), false)
})
