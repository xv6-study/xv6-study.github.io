import {byteText} from './model.js'
import {esc} from './steps.js'

// Keep the read and edit boundaries visible even when the middle is omitted.
// A full ring has only 128 physical slots, with e and r at the same address.
export function visibleSlots(s,prior,step,count){
  const start=step===8?prior.r:s.r
  const last=Math.min(start+127,Math.max(s.e,step===7?prior.e:s.e))
  const range=(first,n)=>Array.from({length:n},(_,i)=>(first+i)%128)
  if(last-start<count)return range(start,count)
  const head=Math.floor(count/3),tail=count-head-1
  const slots=[...range(start,head),null,...range(last-tail+1,tail)]
  // A short read can leave committed bytes in a full ring.
  if(!slots.includes(s.r%128))return [start%128,null,s.r%128,null,...range(last-count+5,count-4)]
  return slots
}

export function bufferHTML(s,prior,step,count=128){
  const indices=count===128?Array.from({length:128},(_,i)=>i):visibleSlots(s,prior,step,count)
  const inSpan=(index,a,b)=>(index-a%128+128)%128<b-a
  return indices.map(index=>{
    if(index===null)return '<span class="slotGap" title="Mở rộng để xem các ô ở giữa">…</span>'
    const used=inSpan(index,s.r,s.e)
    const value=used?byteText(s.buf[index]):'·'
    const state=used?(inSpan(index,s.r,s.w)?'ready':'edited'):''
    let change=''
    if(step===7){
      if(inSpan(index,s.e,prior.e))change='erase'
      else if(inSpan(index,prior.w,s.w))change='commit'
      else if(inSpan(index,prior.e,s.e))change='write'
    }else if(step===8&&inSpan(index,prior.r,s.r))change='read'
    const markers=['r','w','e'].filter(k=>s[k]%128===index)
    const title=['buf['+index+']',used?value:'Trống',...markers.map(k=>k+' = '+s[k])].join(' · ')
    return `<div class="slot" data-slot="${index}" data-change="${change}" title="${esc(title)}">
      <small>${index}</small><span class="cell ${state} ${value.length>2?'long':''}">${esc(value)}</span>
      <span class="markers">${markers.map(k=>'<b class="'+k+'">'+k+'</b>').join('')}</span></div>`
  }).join('')
}
