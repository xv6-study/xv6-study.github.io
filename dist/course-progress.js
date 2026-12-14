import {guides,parts} from './course-data.js'

// Never overwrite another tab's work when saving a different part of a lesson.
const root='hust.tty.roadmap.'
const key=(i,k)=>root+'v2.'+i+'.'+k
export function courseProgress(){
 let saved=true
 const read=k=>{
  try{return localStorage.getItem(k)}catch{saved=false;return null}
 }
 const write=(k,v)=>{
  try{localStorage.setItem(k,String(v))}catch{saved=false}
 }
 let legacy={}
 try{legacy=JSON.parse(read(root+'v1'))||{}}catch{}
 const checks=guides.map((_,i)=>parts.map((_,k)=>{
  const v=read(key(i,k))
  return v===null?legacy.done?.[i]===true:v==='1'
 }))
 const last=Number(read(root+'active')??legacy.active)
 return {
  checks,
  get saved(){return saved},
  active:Number.isInteger(last)&&guides[last]?last:0,
  remember(i){write(root+'active',i)},
  check(i,k,value){
   checks[i][k]=value
   write(key(i,k),Number(value))
  },
  sync(event){
   if(event.key!==null&&!event.key.startsWith(root+'v2.'))return false
   checks.forEach((row,i)=>row.forEach((_,k)=>{
    if(event.key===null||event.key===key(i,k))row[k]=read(key(i,k))==='1'
   }))
   return true
  }
 }
}
