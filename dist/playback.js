// One logical clock for playback and every visual track. The browser's
// animations stay paused and are sampled at this clock's current position.
export const stepDuration=1550

export function createPlayback(advance){
  let elapsed=0,speed=1,last,frame,once=false
  const tracks=[]
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const board=document.querySelector('.simulator')

  function draw(){
    board.style.setProperty('--progress',once?0:elapsed/stepDuration)
    for(const track of tracks)track.currentTime=elapsed
  }
  function tick(){
    const now=performance.now()
    elapsed=Math.min(stepDuration,elapsed+(now-last)*speed)
    last=now
    draw()
    if(elapsed===stepDuration){
      if(once){pause();return}
      advance()
    }
    if(last!==undefined)frame=requestAnimationFrame(tick)
  }
  function pause(){
    cancelAnimationFrame(frame)
    last=undefined
  }
  function start(singleStep=false){
    if(once){pause();elapsed=0}
    once=singleStep
    draw()
    if(last!==undefined)return
    last=performance.now()
    frame=requestAnimationFrame(tick)
  }
  function setSpeed(value){
    speed=value
  }
  function track(element,keyframes,from=0,to=1,easing='linear'){
    if(!element||reduced.matches)return
    const effect=element.animate(keyframes,{
      delay:from*stepDuration,duration:(to-from)*stepDuration,easing,fill:'both'
    })
    effect.pause()
    effect.currentTime=elapsed
    tracks.push(effect)
  }
  function clear(){
    for(const effect of tracks)effect.cancel()
    tracks.length=0
  }
  reduced.addEventListener('change',()=>{if(reduced.matches)clear()})
  function reset(){
    if(once)pause()
    once=false
    clear()
    elapsed=0
    draw()
  }
  return {start,pause,setSpeed,track,reset}
}
