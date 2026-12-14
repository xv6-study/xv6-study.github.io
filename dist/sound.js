// Frequency sweep (Hz), duration (seconds), peak gain. No samples or network.
const tones={
  key:[375,190,.028,.035],
  irq:[920,740,.048,.023],
  read:[520,780,.088,.032]
}
const preference='hust.tty.sound'

export function stepCue(step,reached,results){
  if(step<=reached)return
  if(step===3)return 'irq'
  if(step===8&&results.some(bytes=>bytes.length))return 'read'
}

export function createSounds({
  open=()=>new (window.AudioContext||window.webkitAudioContext)(),
  storage=()=>localStorage,
  unavailable=()=>{}
}={}){
  let enabled=false,context,nextTime=0
  try{enabled=storage().getItem(preference)==='on'}catch{}

  function setEnabled(on){
    enabled=on
    try{storage().setItem(preference,on?'on':'off')}catch{}
    if(!on&&context){
      try{context.close().catch(()=>{})}catch{}
      context=undefined
      nextTime=0
    }
  }
  function fail(){
    setEnabled(false)
    unavailable()
  }
  function play(cue){
    if(!cue||!enabled||context?.state!=='running')return
    const start=context.currentTime
    if(start<nextTime)return // Drop bursts, never queue or layer tones.
    const [from,to,duration,peak]=tones[cue]
    const end=start+duration
    try{
      const wave=context.createOscillator(),volume=context.createGain()
      wave.frequency.setValueAtTime(from,start)
      wave.frequency.exponentialRampToValueAtTime(to,end)
      volume.gain.setValueAtTime(0,start)
      volume.gain.linearRampToValueAtTime(peak,start+.003)
      volume.gain.exponentialRampToValueAtTime(.0001,end)
      wave.connect(volume)
      volume.connect(context.destination)
      wave.onended=()=>{wave.disconnect();volume.disconnect()}
      wave.start(start)
      wave.stop(end)
      nextTime=start+Math.max(.065,duration)
    }catch{fail()}
  }
  // Only a direct user action may create/resume audio. Don't replay a stale
  // key if permission was delayed, or after switching the sound off.
  async function gesture(cue){
    if(!enabled)return
    let active
    try{
      active=context??=open()
      if(active.state!=='running'){
        const started=performance.now()
        await active.resume()
        if(active!==context||performance.now()-started>120)return
      }
      play(cue)
    }catch{if(active===context)fail()}
  }
  function toggle(){
    setEnabled(!enabled)
    if(enabled)gesture()
  }
  return {get enabled(){return enabled},toggle,gesture,play}
}
