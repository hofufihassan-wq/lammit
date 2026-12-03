import assert from 'node:assert/strict'
import test from 'node:test'
import {migrateParticipants, uniqueIds} from '../src/workspace-data.js'

test('legacy runs receive stable participant IDs and named duplicates retain independent IDs',()=>{
  const state=migrateParticipants({participants:[{name:'حسن',avatar:'one'},{name:'حسن',avatar:'two'}],
    results:[{name:'حسن',avatar:'one'},{name:'حسن',avatar:'two'}]})
  assert.equal(state.participants.length,2)
  assert.notEqual(state.results[0].participantId,state.results[1].participantId)
  assert.deepEqual(migrateParticipants(state),state)
  assert.equal(uniqueIds([{id:'a'},{id:'a'}]),false)
})
