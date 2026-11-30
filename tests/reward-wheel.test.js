import assert from 'node:assert/strict'
import test from 'node:test'
import { resultWheel, rewardWheel, wheelWinner } from '../src/reward-wheel.js'

test('wheel draws use the configured boundary and exclude 0% prizes',()=>{
  assert.equal(wheelWinner(50,.499999),0)
  assert.equal(wheelWinner(50,.5),1)
  assert.equal(wheelWinner(0,0),1)
  assert.equal(wheelWinner(100,.999999),0)
  assert.equal(rewardWheel('', '', -1).chance,0)
  assert.equal(rewardWheel('', '', 101).chance,100)
  assert.equal(rewardWheel('', '', undefined).chance,50)
})

test('stored wheel configuration wins over later changes and older results preserve their prize text',()=>{
  const settings={rewardText:'الأولى',wheelSecond:'الثانية',wheelChance:25}
  const stored=rewardWheel('هدية','بطاقة',0)
  assert.deepEqual(resultWheel({wheel:stored},settings),stored)
  assert.deepEqual(resultWheel({rewardText:'المكافأة الأصلية'},settings),{
    first:'المكافأة الأصلية',second:'الثانية',chance:25
  })
})
