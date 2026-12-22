import {byteText} from './model.js'

// A transfer between two nodes is an event, not necessarily a data byte.
export function animateStep(track,active,{op,results,m,tx,wokeReader},byte){
  const node=document.querySelector('#nodes .on')
  const pulse=(el,from=0,to=.65)=>track(el,{boxShadow:['0 0 0 0 transparent','0 0 0 3px var(--ac)','0 0 0 0 transparent']},from,to)
  function transfer(wire,axis,from,to){
    const end='calc(100% - 7px)'
    track(wire.querySelector('.packet'),[
      {[axis]:'0px',opacity:0},{opacity:1,offset:.1},
      {opacity:1,offset:.88},{[axis]:end,opacity:0}
    ],from,to)
  }
  if(active==='tx'||active===13){
    track(document.querySelector('#txChip .tx'),{transform:['translateX(-42px)','translateX(0)']},active==='tx'?.55:0,.95,'ease-out')
  }
  if(!node){
    if(active==='tx'){
      const wire=document.querySelector('.echoInput .txLink')
      pulse(document.querySelector('#syncNode'),0,.44)
      transfer(document.querySelector('.callLink'),'top',0,.25)
      transfer(wire,'top',.25,.65)
      pulse(document.querySelector('#txNode'),.54,.98)
    }
    else if(active===13){
      transfer(document.querySelector('.appInput .txLink'),'top',0,.45)
      pulse(document.querySelector('#txNode'))
    }
    else if(active==='display'||active===14){
      transfer(document.querySelector('.displayLink'),'top',0,.55)
      pulse(document.querySelector('#displayNode'),.45,.96)
    }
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
    case 'trap':
      track(get('.dispatch'),{strokeDashoffset:[64,0],strokeDasharray:['64 64','64 64']},0,.4)
      break
    case 5:
      track(get('.load'),{strokeDashoffset:[32,0],strokeDasharray:['32 32','32 32']},0,.44)
      break
    case 6: {
      const label=get('.ttyByte')
      label.textContent=!m.canon?'Raw':!op.add?'−'+op.erase:byte===13?'CR→LF':byteText(op.c)
      track(label,{opacity:[0,1],transform:['translateY(9px)','translateY(0)']},0,.35)
      if(tx.length){
        transfer(document.querySelector('#echoLink'),'left',.18,.68)
        pulse(document.querySelector('#consNode'),.55,.98)
      }
      break
    }
    case 7:
      if(tx.length){
        const tty=document.querySelector('#nodes [data-index="6"]')
        // Show the return of control by pulsing callers, without reversing the data arrows.
        pulse(document.querySelector('#syncNode'),0,.18)
        pulse(document.querySelector('#consNode'),.18,.36)
        pulse(tty,.47,.65)
        transfer(tty.parentElement.querySelector('.wire'),'top',.55,.76)
      }
      if(op.add||op.erase){
        const slots=[...node.querySelectorAll('.device>g>g')]
        if(op.erase)slots.reverse()
        const delay=tx.length ? .64:0
        slots.forEach((slot,i)=>{
          const start=delay+i*(tx.length ? .032:.065)
          track(slot,{translate:['0 0','0 -9px','0 0']},start,start+(tx.length ? .22:.32))
        })
      }
      break
    case 8:
      if(results.length)track(get('.consume'),{opacity:[0,1],transform:['translateX(25px)','translateX(0)']},0,.55,'ease-out')
      else track(get('.consume'),{opacity:[1,.28,1]},0,.92)
      break
  }
  if((active===6&&tx.length)||(active===7&&!wokeReader)||active===8)return
  transfer(get('.wire'),'top',active===7&&tx.length ? .78:.36,.96)
}
