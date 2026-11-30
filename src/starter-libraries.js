import { generalQuestions } from './starter-general-questions.js'

const mathId = 'starter-math'
const generalId = 'starter-general'
const values = Array.from({length:10}, (_, index) => index + 1)
const ltr = expression => `\u2066${expression}\u2069`

const operations = [
  {
    id:'multiply',
    symbol:'×',
    calculate:(a,b) => a * b,
    explain:(a,b,result) => `الضرب يعني تكرار الجمع. إذا كان لدينا ${a} من المجموعات وفي كل مجموعة ${b}، يكون المجموع ${result}.`
  },
  {
    id:'add',
    symbol:'+',
    calculate:(a,b) => a + b,
    explain:(a,b,result) => `نبدأ بالعدد ${a} ونزيده بمقدار ${b}، فنصل إلى ${result}.`
  },
  {
    id:'subtract',
    symbol:'−',
    calculate:(a,b) => a - b,
    explain:(a,b,result) => `نبدأ بالعدد ${a} ونرجع ${b} خطوة على خط الأعداد، فنصل إلى ${ltr(result)}.`
  }
]

function mathQuestions() {
  return operations.flatMap(op => values.flatMap(a => values.map(b => {
    const result = op.calculate(a,b)
    const accepted = result < 0 ? [String(result),String(result).replace('-','−')] : [String(result)]
    return {
      id:`${mathId}-${op.id}-${a}-${b}`,
      type:'text',
      text:`ما ناتج ${ltr(`${a} ${op.symbol} ${b}`)}؟`,
      image:'',
      points:1,
      options:[],
      correct:'',
      accepted,
      manual:false,
      flexible:true,
      explanation:op.explain(a,b,result),
      note:''
    }
  })))
}

function knowledgeQuestions() {
  return generalQuestions.map(([text,correctAnswer,...distractors],i) => {
    const id = `${generalId}-${i+1}`
    const choices = [...distractors]
    const correctIndex = [...text].reduce((sum,char) => sum+char.charCodeAt(0),0) % 4
    choices.splice(correctIndex,0,correctAnswer)
    const options = choices.map((text,j) => ({id:`${id}-option-${j+1}`,text,image:''}))
    return {id,type:'choice',text,image:'',points:1,options,correct:options[correctIndex].id,
      accepted:[],manual:false,flexible:true,explanation:'',note:''}
  })
}

export function starterLibraries(updated = Date.now()) {
  return [
    {id:mathId,name:'الرياضيات',description:'جداول الضرب والجمع والطرح من 1 إلى 10.',
      color:'#8b7cf6',icon:'calculator',image:'',updated,questions:mathQuestions()},
    {id:generalId,name:'معلومات عامة',description:'أسئلة يومية في العلوم والجغرافيا واللغة وغيرها.',
      color:'#1ca69c',icon:'globe',image:'',updated,questions:knowledgeQuestions()}
  ]
}
