import {byteText} from './model.js'

// A transfer between two nodes is an event, not necessarily a data byte.
export function animateStep(track,active,{op,results,m,tx},byte){
  const node=document.querySelector('#nodes .on')
  const pulse=(el,from=0,to=.65)=>track(el,{boxShadow:['0 0 0 0 transparent','0 0 0 3px var(--ac)','0 0 0 0 transparent']},from,to)
  function transfer(wire,axis,from,to,reverse=false){
    const edge=axis==='left'&&wire.offsetWidth<20?'-3px':'0px'
    const end=`calc(100% - 7px - ${edge})`
    track(wire.querySelector('.packet'),[
      {[axis]:reverse?end:edge,opacity:0},{opacity:1,offset:.1},
      {opacity:1,offset:.88},{[axis]:reverse?edge:end,opacity:0}
    ],from,to)
  }
  if(!node){
    if(active==='tx'){
      const wire=document.querySelector('.txLink')
      pulse(document.querySelector('#syncNode'),0,.44)
      transfer(wire,wire.offsetWidth>wire.offsetHeight?'left':'top',.25,.65)
      pulse(document.querySelector('#txNode'),.54,.98)
    }
    else if(active===13)pulse(document.querySelector('#txNode'))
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
      if(tx.length){
        transfer(get('#echoLink'),'top',.18,.68)
        pulse(document.querySelector('#consNode'),.55,.98)
      }
      break
    }
    case 7:
      if(tx.length){
        const tty=document.querySelector('#nodes [data-index="6"]')
        transfer(document.querySelector('#echoLink'),'top',.04,.37,true)
        pulse(tty,.25,.57)
        transfer(tty.parentElement.querySelector('.wire'),'left',.42,.72)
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
  if((active===6&&tx.length)||(active===7&&!op.commit)||active===8)return
  transfer(get('.wire'),active===4?'top':'left',active===7&&tx.length ? .78:.36,.96)
}
