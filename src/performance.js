import { summary } from './model.js'
import { librarySections, questionSection, sectionTrail } from './sections.js'

export function sectionPerformance(results,libraries) {
  const byId=new Map(libraries.map(library=>[library.id,library]))
  const groups=new Map()
  for (const result of results) {
    if (result.rows.some(row=>row.state==='pending')) continue
    for (const [index,q] of result.questions.entries()) {
      const state=result.rows[index]?.state
      if (!['correct','wrong'].includes(state)) continue
      const library=byId.get(q.libraryId || (result.libraries.length===1 ? result.libraries[0] : ''))
      const section=library ? questionSection(library,q) : ''
      const key=library ? JSON.stringify([library.id,section]) : result.title
      if (!groups.has(key)) {
        const path=library && section ? sectionTrail(librarySections(library),section).map(item=>item.name) : []
        groups.set(key,{label:library ? [library.name,...path].join(' / ') : result.title,correct:0,total:0})
      }
      const group=groups.get(key)
      group.total++
      if (state==='correct') group.correct++
    }
  }
  return [...groups.values()].map(group=>({...group,percent:Math.round(100*group.correct/group.total)}))
    .sort((a,b)=>a.percent-b.percent || b.total-a.total)
}

export function participantPerformance(results) {
  const completed=results.map(result=>({result,score:summary(result)})).filter(({score})=>!score.pending)
  const count=completed.length
  const answered=completed.reduce((sum,{score})=>sum+score.correct+score.wrong,0)
  return {
    highest:count ? Math.max(...completed.map(({score})=>score.percent)) : null,
    average:count ? Math.round(completed.reduce((sum,{score})=>sum+score.percent,0)/count) : null,
    secondsPerAnswer:answered ? Math.round(10*completed.reduce((sum,{result})=>sum+result.elapsed,0)/answered)/10 : null,
    rewards:completed.filter(({result})=>result.wheelWinner!=null).length
  }
}
