/* "Sign in with Discord" boxes. The server decides who is signed in; this only shows it. */
(()=>{
 const boxes=new Set(), waiting=[];
 const node=(tag,props)=>Object.assign(document.createElement(tag),props);
 const auth=window.OGAuth={user:null};
 const draw=box=>{
  box.replaceChildren();
  if(auth.user){
   const leave=node('button',{type:'button',className:'link',textContent:'Sign out'});
   leave.onclick=async()=>{try{await fetch('/api/auth/logout',{method:'POST'});set(null)}catch{}};
   box.append(node('span',{textContent:`Signed in to Discord as ${auth.user.name}`}),leave);
  }else{
   const go=node('button',{type:'button',className:'btn discord',textContent:'Sign in with Discord'});
   go.onclick=()=>{
    // keep anything already typed while we are away at Discord
    const typed={};document.querySelectorAll('.view input,.view select,.view textarea').forEach(e=>{if(e.id&&e.type!=='checkbox'&&e.value)typed[e.id]=e.value});
    try{sessionStorage.setItem('og-typed',JSON.stringify(typed))}catch{}
    const back=location.origin+location.pathname+location.hash;
    location.assign('/api/auth/login?return='+encodeURIComponent(back));
   };
   box.append(go,node('span',{className:'fine',textContent:'We receive your Discord username and ID, nothing else.'}));
  }
 };
 const set=user=>{auth.user=user;boxes.forEach(draw);waiting.forEach(f=>f())};
 auth.box=()=>{const b=node('div',{className:'signin',tabIndex:-1});boxes.add(b);draw(b);return b};
 auth.onchange=f=>waiting.push(f);
 fetch('/api/auth/me').then(r=>r.json()).then(d=>set(d.user)).catch(()=>{});
 addEventListener('DOMContentLoaded',()=>{
  try{const typed=JSON.parse(sessionStorage.getItem('og-typed'))||{};sessionStorage.removeItem('og-typed');
   for(const id in typed){const e=document.getElementById(id);if(e&&!e.value||e?.tagName==='SELECT'){e.value=typed[id];e.dispatchEvent(new Event('input',{bubbles:true}))}}}catch{}
 });
})();
