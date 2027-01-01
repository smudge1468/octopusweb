/* Small creatures drifting behind the octopus. Decoration only. */
(()=>{
 const stage=document.querySelector('.stage');if(!stage)return;
 const fish='<path d="M2 12C10 2 26 2 34 12 26 22 10 22 2 12ZM32 12l12-9v18Z"/><circle class="dot" cx="10" cy="10" r="2.2"/>';
 const jelly='<path d="M4 22C4-4 40-4 40 22q-6 5-9 0-4 5-9 0-5 5-9 0-3 5-9 0Z"/><path class="line" d="M10 25q-5 8 0 15t0 14M19 25q5 9 0 16t0 13M27 25q-5 8 0 15t0 14M35 25q5 9 0 16t0 11"/>';
 const star='<path d="M22 2l6 13 14 2-10 10 3 15-13-7-13 7 3-15L2 17l14-2Z"/>';
 const crab='<path class="line" d="M12 27L3 32M14 31L8 39M40 27l9 5M38 31l6 8M14 20Q4 18 5 9M38 20q10-2 9-11"/><ellipse cx="26" cy="26" rx="15" ry="10"/><circle cx="5" cy="7" r="5"/><circle cx="47" cy="7" r="5"/><circle class="dot" cx="21" cy="23" r="2.4"/><circle class="dot" cx="31" cy="23" r="2.4"/>';
 const bubble='<circle class="line" cx="7" cy="7" r="5"/>';
 // [shape, viewBox, left %, top %, width px, kind, colour]
 const LIST=[
  [fish,'0 0 46 24',8,14,34,'swim','#9fd8ff'],[fish,'0 0 46 24',13,18,24,'swim','#9fd8ff'],[fish,'0 0 46 24',5,21,20,'swim','#9fd8ff'],
  [fish,'0 0 46 24',68,82,30,'swim','#ffd36e'],[jelly,'0 0 44 56',91,16,34,'bob','#ff9fd0'],[jelly,'0 0 44 56',47,13,22,'bob','#c9b6ff'],
  [star,'0 0 44 44',3,91,24,'rest','#ffd36e'],[crab,'0 0 52 42',42,92,34,'walk','#ff8f8f'],
  [bubble,'0 0 14 14',30,88,12,'rise','#fff'],[bubble,'0 0 14 14',76,90,9,'rise','#fff'],[bubble,'0 0 14 14',57,94,15,'rise','#fff']
 ];
 const sea=document.createElement('div');sea.className='sea';sea.setAttribute('aria-hidden','true');
 sea.innerHTML=LIST.map(([d,v,x,y,w,kind,c])=>`<svg class="${kind}" viewBox="${v}" data-low="${y>75}" style="left:${x}%;top:${y}%;width:${w}px;color:${c}">${d}</svg>`).join('');
 stage.prepend(sea);
 if(!window.gsap||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const q=c=>sea.querySelectorAll('.'+c), forever={repeat:-1,yoyo:true,ease:'sine.inOut'};
 q('swim').forEach((e,i)=>gsap.to(e,{x:70+i*9,y:i%2?10:-10,duration:7+i,...forever,onRepeat(){gsap.set(e,{scaleX:this.iteration()%2?1:-1})},onStart(){gsap.set(e,{scaleX:-1})}}));
 q('swim').forEach(e=>gsap.set(e,{scaleX:-1}));
 q('bob').forEach((e,i)=>gsap.to(e,{y:28,duration:3.5+i,...forever}));
 q('walk').forEach(e=>gsap.to(e,{x:60,duration:6,...forever}));
 q('rise').forEach((e,i)=>gsap.fromTo(e,{y:40,autoAlpha:.8},{y:-260,autoAlpha:0,duration:6+i*1.7,delay:i*1.3,repeat:-1,ease:'none'}));
})();
