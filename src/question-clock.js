export function resumeQuestionClock(run,now=Date.now()) {
  if (!run?.seconds || run.questionDeadline) return
  const id=run.questions[run.pos].id
  const remaining=run.questionTime[id] ?? run.seconds*1000
  run.questionDeadline=now+remaining
}
export function pauseQuestionClock(run,now=Date.now()) {
  if (!run?.questionDeadline) return
  run.questionTime[run.questions[run.pos].id]=Math.max(0,run.questionDeadline-now)
  run.questionDeadline=0
}
export function advanceQuestionClock(run,index,now=Date.now()) {
  pauseQuestionClock(run,now)
  run.pos=index
  resumeQuestionClock(run,now)
}
export function expireQuestion(run,now=Date.now()) {
  if (!run?.questionDeadline || now<run.questionDeadline) return null
  const current=run.questions[run.pos].id
  run.locked[current]=true
  run.expired[current]=true
  pauseQuestionClock(run,now)
  const next=run.questions.findIndex((q,i)=>i>run.pos && !run.expired[q.id])
  if (next>=0) return next
  const earlier=run.options?.back ? run.questions.findIndex((q,i)=>
    i<run.pos && !run.expired[q.id] && !run.answers?.[q.id]?.trim()) : -1
  return earlier>=0 ? earlier : 'finish'
}
