import {byteText} from './model.js'

// A transfer between two nodes is an event, not necessarily a data byte.
export function animateStep(track,active,{op,results,m,tx},byte){
  const node=document.querySelector('#nodes .on')
  const pulse=el=>track(el,{boxShadow:['0 0 0 0 transparent','0 0 0 3px var(--ac)','0 0 0 0 transparent']},0,.65)
  if(!node){
    if(active==='tx'||active===13)pulse(document.querySelector('#txNode'))
    else if(active==='display'||active===14)pulse(document.querySelector('#displayNode'))
    else pulse(document.querySelector('[data-out="'+active+'"]'))
    return
  }
  const get=selector=>node.querySelector(selector)
  switch(active){
    case 1:
      track(get('.keycap'),{transform:['translateY(0)','translateY(9px)','translateY(0)']},0,.45,'ease-in-out')
      break
    case 2:
      track(get('.rx'),{transform:['translateX(42px)','translateX(0)']},0,.34,'ease-out')
      break
    case 3:
      track(get('.pending'),{stroke:['#9cffff','#ffbe47','#ffbe47'],strokeWidth:[3,6,4]},0,.4)
      break
    case 4:
      track(get('.trap'),{opacity:[0,1,0],transform:['scale(.55)','scale(1.1)']},0,.6)
      break
    case 5:
      track(get('.load'),{strokeDashoffset:[32,0],strokeDasharray:['32 32','32 32']},0,.44)
      break
    case 6: {
      const label=get('.ttyByte')
      label.textContent=!m.canon?'Raw':!op.add?'−'+op.erase:byte===13?'CR→LF':byteText(op.c)
      track(label,{opacity:[0,1],transform:['translateY(9px)','translateY(0)']},0,.35)
      if(tx.length)pulse(document.querySelector('#consNode'))
      break
    }
    case 7:
      if(op.add||op.erase){
        const slots=[...node.querySelectorAll('.device>g>g')]
        if(op.erase)slots.reverse()
        slots.forEach((slot,i)=>track(slot,{translate:['0 0','0 -9px','0 0']},i*.065,.32+i*.065))
      }
      break
    case 8:
      if(results.length)track(get('.consume'),{opacity:[0,1],transform:['translateX(25px)','translateX(0)']},0,.55,'ease-out')
      else track(get('.consume'),{opacity:[1,.28,1]},0,.92)
      break
  }
  if((active===6&&tx.length)||(active===7&&!op.commit)||active===8)return
  const axis=active===4?'top':'left'
  const edge=axis==='left'&&get('.wire').offsetWidth<20?'-3px':'0px'
  track(get('.packet'),[
    {[axis]:edge,opacity:0},{opacity:1,offset:.1},
    {opacity:1,offset:.88},{[axis]:`calc(100% - 7px - ${edge})`,opacity:0}
  ],.36,.94)
}
