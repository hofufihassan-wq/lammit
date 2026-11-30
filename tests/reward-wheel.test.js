import assert from 'node:assert/strict'
import test from 'node:test'
import { drawWheelPrize, resultWheel, rewardWheel, wheelOptions } from '../src/reward-wheel.js'

test('wheel draws use the configured boundary and exclude 0% prizes',()=>{
  assert.equal(drawWheelPrize(wheelOptions({chance:50}),.499999),0)
  assert.equal(drawWheelPrize(wheelOptions({chance:50}),.5),1)
  assert.equal(drawWheelPrize(wheelOptions({chance:0}),0),1)
  assert.equal(drawWheelPrize(wheelOptions({chance:100}),.999999),0)
  assert.equal(rewardWheel('', '', -1).chance,0)
  assert.equal(rewardWheel('', '', 101).chance,100)
  assert.equal(rewardWheel('', '', undefined).chance,50)
})

test('stored wheel configuration wins over later changes and older results preserve their prize text',()=>{
  const settings={rewardText:'الأولى',wheelSecond:'الثانية',wheelChance:25}
  const stored=rewardWheel('هدية','بطاقة',0)
  assert.deepEqual(resultWheel({wheel:stored},settings),wheelOptions(stored))
  assert.deepEqual(resultWheel({rewardText:'المكافأة الأصلية'},settings),[
    {name:'المكافأة الأصلية',chance:25},{name:'الثانية',chance:75}
  ])
})

test('multiple prizes preserve odds and skip disabled options',()=>{
  const prizes=wheelOptions([{chance:25},{chance:0},{chance:75}])
  assert.equal(drawWheelPrize(prizes,.24),0)
  assert.equal(drawWheelPrize(prizes,.25),2)
})
