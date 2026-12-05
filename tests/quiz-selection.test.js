import assert from 'node:assert/strict'
import test from 'node:test'
import { filterQuestionsByType, mathTables, selectedQuizQuestions } from '../src/quiz-selection.js'
import { starterLibraries } from '../src/starter-libraries.js'
import { correctAnswer, grade, valid } from '../src/model.js'
import { questionFolder } from '../src/library-folders.js'

const [math,general]=starterLibraries(100)
const selected=(mathSelection={},questionType='') =>
  selectedQuizQuestions([math,general],{ids:[math.id],mathSelection,questionType})
const unisolate=text=>text.replace(/[\u2066-\u2069]/gu,'')

test('selection retains library order and applies all, one operation, or one table',()=>{
  assert.equal(selected().length,300)
  assert.equal(selected({operation:'multiply'}).length,100)
  const table=selected({operation:'add',number:10})
  assert.equal(table.length,10)
  assert.ok(table.every(q=>questionFolder(q)?.operation==='add' && questionFolder(q).number===10))
  assert.equal(table[9].accepted[0],'20')
  assert.equal(selectedQuizQuestions([math,general],{ids:[general.id,math.id,general.id],mathSelection:{operation:'multiply',number:2}}).length,110)
  assert.equal(selectedQuizQuestions([math,general],{ids:['missing']}).length,0)
})

test('combines independent tables across operations once and keeps canonical order',()=>{
  const mathSelection={tablesByOperation:{subtract:[10,1,10],multiply:[3,1,3],add:[]}}
  const questions=selected(mathSelection)
  assert.deepEqual(mathTables(mathSelection),{multiply:[1,3],add:[],subtract:[1,10]})
  assert.equal(questions.length,140)
  assert.equal(new Set(questions.map(q=>q.id)).size,140)
  assert.deepEqual([...new Set(questions.map(q=>questionFolder(q).operation))],['multiply','add','subtract'])
  const folders=operation=>new Set(questions.map(questionFolder).filter(q=>q.operation===operation).map(q=>q.number))
  assert.deepEqual(folders('multiply'),new Set([1,3]))
  assert.equal(folders('add').size,10)
  assert.deepEqual(folders('subtract'),new Set([1,10]))
  assert.equal(selected(mathSelection,'boolean').length,140)
  assert.equal(selected({tablesByOperation:{}}).length,300)
  assert.equal(selected({operation:'add',number:2,tablesByOperation:{}}).length,300)
})

test('levels filter authored questions and the built-in math tables before formatting',()=>{
  const custom={id:'custom',questions:[
    {...general.questions[0],difficulty:'easy'},
    {...general.questions[1],difficulty:'medium'},
    {...general.questions[2],difficulty:'hard'},
    general.questions[3]
  ]}
  const libraries=[math,custom]
  assert.deepEqual(['easy','medium','hard'].map(level=>selectedQuizQuestions(libraries,{ids:[math.id,custom.id],level}).length),[91,121,91])
  assert.equal(selectedQuizQuestions(libraries,{ids:[math.id,custom.id]}).length,304)
  const questions=selectedQuizQuestions(libraries,{
    ids:[math.id],level:'medium',questionType:'choice',
    mathSelection:{tablesByOperation:{multiply:[3,4,7,8]}}
  })
  assert.equal(questions.length,20)
  assert.ok(questions.every(q=>q.type==='choice'))
  assert.deepEqual([...new Set(questions.map(q=>questionFolder(q).number))],[4,7])
  const first={...math.questions[0],difficulty:'hard'}
  assert.equal(selectedQuizQuestions([{...math,questions:[first]}],{ids:[math.id],level:'hard'})[0],first)
})

test('explicit other-question selection keeps unfiled math separate from operations',()=>{
  const extra={...math.questions[0],id:'math-extra',text:'قدّر الناتج',accepted:['10']}
  const augmented={...math,questions:[...math.questions,extra]}
  const questions=selectedQuizQuestions([augmented],{ids:[math.id],mathSelection:{tablesByOperation:{other:[],add:[7]}}})
  assert.equal(questions.length,11)
  assert.equal(questions.at(-1),extra)
  assert.equal(questions.slice(0,-1).every(q=>questionFolder(q).operation==='add' && questionFolder(q).number===7),true)
})

test('math choices have exactly one correct answer and three unique stable distractors',()=>{
  const questions=selected({},'choice')
  assert.equal(questions.length,300)
  assert.deepEqual(questions,selected({},'choice'))
  for (const [i,q] of questions.entries()) {
    assert.equal(q.type,'choice')
    assert.equal(q.options.length,4)
    assert.equal(new Set(q.options.map(option=>option.text)).size,4)
    assert.equal(correctAnswer(q),math.questions[i].accepted[0])
    assert.equal(valid(q),true)
  }
  assert.equal(math.questions.every(q=>q.type==='text' && q.options.length===0),true)
})

test('math true/false contains complete equations, 5 true and 5 false per table, and grades correctly',()=>{
  for (const operation of ['multiply','add','subtract']) {
    for (let number=1;number<=10;number++) {
      const originals=selected({operation,number})
      const converted=selected({operation,number},'boolean')
      const truths=converted.map((q,i)=>{
        assert.equal(q.type,'boolean')
        assert.equal(valid(q),true)
        const match=/ (\d+) ([×+−]) (\d+) = (−?\d+)$/u.exec(unisolate(q.text))
        assert.ok(match)
        const expected = Number(originals[i].accepted[0])
        const isTrue = Number(match[4].replace('−','-'))===expected
        assert.equal(correctAnswer(q),isTrue?'صح':'خطأ')
        assert.equal(grade({questions:[q],answers:{[q.id]:q.correct},started:1},1).rows[0].state,'correct')
        return isTrue
      })
      assert.equal(truths.filter(Boolean).length,5)
    }
  }
})

test('general-knowledge true/false statements balance verified proposals without changing the source',()=>{
  const questions=filterQuestionsByType(general.questions,'boolean',general.id)
  assert.equal(questions.length,100)
  assert.equal(questions.filter(q=>correctAnswer(q)==='صح').length,50)
  for (const [i,q] of questions.entries()) {
    const original=general.questions[i]
    const candidate=q.text.split('الإجابة المقترحة: ')[1]
    assert.ok(original.options.some(option=>option.text===candidate))
    assert.equal(correctAnswer(q),candidate===correctAnswer(original)?'صح':'خطأ')
    assert.equal(valid(q),true)
  }
  const typed=filterQuestionsByType(general.questions,'text',general.id)
  assert.ok(typed.length>0)
  assert.ok(typed.every(q=>q.type==='text' && /^\d+$/.test(q.accepted[0])))
})

test('unknown or edited sources keep exact type and archived questions are never converted without their library',()=>{
  const original=math.questions[0]
  const changed={...original,accepted:['100']}
  const manual={...original,manual:true}
  assert.deepEqual(filterQuestionsByType([original],'choice'),[])
  assert.deepEqual(filterQuestionsByType([changed,manual],'choice',math.id),[])
  assert.deepEqual(filterQuestionsByType([changed,manual],'text',math.id),[changed,manual])
  const generalOriginal=general.questions[0]
  const changedAnswer={...generalOriginal,correct:generalOriginal.options.find(o=>o.id!==generalOriginal.correct).id}
  assert.deepEqual(filterQuestionsByType([changedAnswer],'boolean',general.id),[])
  const custom={...math,id:'custom',questions:[original]}
  assert.deepEqual(selectedQuizQuestions([custom],{ids:['custom'],options:{questionType:'boolean'}}),[])
  assert.deepEqual(selectedQuizQuestions([custom],{ids:['custom'],options:{questionType:'text'}}),[original])
})
