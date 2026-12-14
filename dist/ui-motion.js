// Use the same scroll insets as the floating navigation, including safe areas.
export const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
export function viewport(){
 const style=getComputedStyle(document.documentElement)
 return {top:parseFloat(style.scrollPaddingTop)||0,bottom:innerHeight-(parseFloat(style.scrollPaddingBottom)||0)}
}
export function reveal(element,amount=250,inset=0){
 const {top,bottom}=viewport()
 const box=element.getBoundingClientRect()
 const start=top+inset+8
 if(box.top<start||box.top+Math.min(box.height,amount)>bottom){
  window.scrollBy({top:box.top-start,behavior:reduced()?'instant':'smooth'})
 }
}
export function enter(element){
 if(reduced())return
 element.animate([{opacity:.55,translate:'0 5px'},{opacity:1,translate:'0 0'}],{duration:180,easing:'ease-out'})
}

// Measure both layouts so a short scene can replace a tall one without a jump.
export function resizePanel(panel,update){
 if(reduced())return update()
 const before=panel.getBoundingClientRect().height
 for(const motion of panel.getAnimations())if(motion.id==='resize-panel')motion.cancel()
 update()
 const after=panel.getBoundingClientRect().height
 if(Math.abs(before-after)<1)return
 panel.animate({height:[before+'px',after+'px'],overflow:['clip','clip']},
  {id:'resize-panel',duration:200,easing:'ease-out'})
}
