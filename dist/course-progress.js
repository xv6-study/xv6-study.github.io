import {stages,resolveLesson,route} from './roadmap.js'

// Retain the existing per-topic keys for all old theory, code and lab work.
const root='hust.tty.roadmap.'
function key(s,i){
 const topic=stages[s].items[i].topic
 return topic===undefined?'v3.'+stages[s].id+'.'+i:'v2.'+topic+'.'+[null,0,0,1,2][s]
}
export function courseProgress(){
 let saved=true
 const read=k=>{
  try{return localStorage.getItem(root+k)}catch{saved=false;return null}
 }
 const write=(k,v)=>{
  try{localStorage.setItem(root+k,String(v))}catch{saved=false}
 }
 const checks=stages.map(s=>s.items.map(()=>false))
 const answers=stages[4].items.map(()=>false)
 function restore(){
  let legacy
  try{legacy=JSON.parse(read('v1'))}catch{}
  function checked(k,topic){
   const value=read(k)
   return value===null?legacy?.done?.[topic]===true:value==='1'
  }
  checks.forEach((row,s)=>row.forEach((_,i)=>{
   row[i]=checked(key(s,i),stages[s].items[i].topic)
  }))
  answers.forEach((_,i)=>answers[i]=checked('v2.'+i+'.3',i))
  return legacy?.active
 }
 const legacy=restore()
 const last=read('v3.active')||read('active')||String(legacy??'')
 return {
  checks,answers,active:resolveLesson(...last.split('/')),
  get saved(){return saved},
  remember(s,i){write('v3.active',route(s,i).slice('#lo-trinh/'.length))},
  check(s,i,value){
   checks[s][i]=value
   write(key(s,i),Number(value))
  },
  answer(i,value){
   answers[i]=value
   write('v2.'+i+'.3',Number(value))
  },
  sync(event){
   if(event.key!==null&&(!event.key.startsWith(root)||event.key.endsWith('active')))return false
   restore()
   return true
  }
 }
}
