/* The octopus. Eight arms drawn from a spine curve, so they can sway and reach. */
(()=>{
const NS='http://www.w3.org/2000/svg';
const node=(tag,attrs,parent)=>{const e=document.createElementNS(NS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);parent.append(e);return e};
const lerp=(a,b,t)=>a+(b-a)*t;
const bez=(p,t)=>{const u=1-t;return[0,1].map(i=>u*u*u*p[0][i]+3*u*u*t*p[1][i]+3*u*t*t*p[2][i]+t*t*t*p[3][i])};
const N=34;
// Resting pose: leaves the head at angle a, then curls more tightly towards the tip.
function rest(x,y,a,len,curl,time,phase){
 const pts=[[x,y]];
 for(let i=1;i<=N;i++){
  const s=i/N,h=a+curl*s*s*s+Math.sin(time*1.3+phase-s*4)*.28*s;
  x+=Math.cos(h)*len/N;y+=Math.sin(h)*len/N;pts.push([x,y]);
 }
 return pts;
}
window.OGOctopus=(svg)=>{
 const back=node('g',{},svg),head=node('g',{class:'head'},svg);
 // angle, length, curl, root offset (in head radii)
 const SPEC=[[2.95,3.9,-3.6,-.8],[2.55,4.2,3.2,-.6],[2.1,3.6,-3.9,-.35],[1.75,3.1,3.8,-.12],[1.35,3.2,-3.8,.12],[1.0,3.7,3.9,.35],[.55,4.3,-3.2,.6],[.15,3.9,3.6,.8]];
 const arms=SPEC.map(([a,len,curl,off],i)=>({a,len,curl,off,phase:i*1.7,
  path:node('path',{class:'arm'},back),dots:Array.from({length:9},()=>node('circle',{class:'sucker'},back))}));
 const dome=node('path',{class:'arm',d:'M-100 38C-122-40-86-135 0-135S122-40 100 38C82 78 40 66 0 70S-82 78-100 38Z'},head);
 const eyes=[-40,40].map(x=>{const g=node('g',{},head);node('ellipse',{class:'eye',cx:x,cy:2,rx:25,ry:29},g);return{g,x,p:node('circle',{class:'pupil',cx:x,cy:6,r:12},g)}});
 const state={x:0,y:0,r:60,reach:0,arm:7,target:[0,0],look:[0,0],blink:1};
 function draw(time){
  const {x,y,r,reach,target}=state;
  head.setAttribute('transform',`translate(${x} ${y+Math.sin(time*1.1)*r*.04}) scale(${r/100})`);
  eyes.forEach(e=>{const dx=state.look[0]-(x+e.x*r/100),dy=state.look[1]-y,d=Math.hypot(dx,dy)||1,m=Math.min(11,d/20);
   e.p.setAttribute('cx',e.x+dx/d*m);e.p.setAttribute('cy',4+dy/d*m);
   e.g.setAttribute('transform',`translate(0 ${2*(1-state.blink)}) scale(1 ${state.blink})`)});
  arms.forEach((arm,i)=>{
   const rx=x+arm.off*r,ry=y+r*.38;
   let pts=rest(rx,ry,arm.a,arm.len*r,arm.curl,time,arm.phase);
   if(i===state.arm&&reach>0){
    const [tx,ty]=target,c=state.below
     ?[[rx,ry],[rx+r*2.4,ry+r*.8],[tx-r*1.6,ty-r*2.4],[tx,ty]]
     :[[rx,ry],[rx+r*2.2,ry+r*1.4],[tx+r*1.4,ty+r*1.6],[tx,ty]];
    pts=pts.map((p,n)=>{const q=bez(c,n/N),s=n/N,w=Math.sin(time*2+s*7)*r*.08*Math.sin(s*Math.PI);return[lerp(p[0],q[0]+w,reach),lerp(p[1],q[1],reach)]});
   }
   const L=[],R=[];let dot=0;
   pts.forEach((p,n)=>{
    const a=pts[Math.max(0,n-1)],b=pts[Math.min(N,n+1)],dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||1,s=n/N;
    const w=r*.3*Math.pow(1-s,.85)+r*.025,nx=-dy/d,ny=dx/d,side=arm.curl>0?1:-1;
    L.push([p[0]+nx*w,p[1]+ny*w]);R.push([p[0]-nx*w,p[1]-ny*w]);
    if(n>5&&n%3===0&&dot<9){const c=arm.dots[dot++];c.setAttribute('cx',p[0]+nx*w*.45*side);c.setAttribute('cy',p[1]+ny*w*.45*side);c.setAttribute('r',w*.3)}
   });
   const tip=pts[N];
   arm.path.setAttribute('d','M'+L.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join('L')+'Q'+tip[0]+' '+tip[1]+' '+R[N].join(' ')+'L'+R.reverse().map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join('L')+'Z');
  });
 }
 return{state,draw};
};
})();
