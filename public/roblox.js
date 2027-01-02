/* Shows the account behind a typed Roblox username: avatar, names and ID. */
(()=>{
 const cache=new Map(), node=(tag,props,...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e};
 window.OGRoblox=(input,after)=>{
  const card=node('div',{className:'rbx'});card.setAttribute('aria-live','polite');after.after(card);
  let timer,latest='';
  const say=text=>card.replaceChildren(node('p',{textContent:text}));
  const show=user=>{
   if(!user)return say('No Roblox account has that username. Check the spelling.');
   const pic=user.avatar?node('img',{src:user.avatar,alt:`Avatar of ${user.name}`,width:64,height:64}):node('span',{className:'nopic'});
   card.replaceChildren(pic,node('div',{},
    node('strong',{textContent:user.displayName}),node('span',{textContent:'@'+user.name}),
    node('span',{textContent:'User ID '+user.id}),
    node('a',{href:`https://www.roblox.com/users/${encodeURIComponent(user.id)}/profile`,target:'_blank',rel:'noopener',textContent:'View profile'})));
  };
  const check=async()=>{
   const name=input.value.trim();latest=name;
   if(!/^[A-Za-z0-9_]{3,20}$/.test(name))return card.replaceChildren();
   const key=name.toLowerCase();
   if(cache.has(key))return show(cache.get(key));
   say('Looking for that account…');
   try{
    const r=await fetch('/api/roblox?username='+encodeURIComponent(name));
    if(latest!==name)return;
    if(!r.ok||!r.headers.get('content-type')?.includes('json'))throw 0;
    const {user}=await r.json();
    if(latest!==name)return;
    cache.set(key,user);show(user);
   }catch{if(latest===name)say('We could not check that name just now. You can still send the form.')}
  };
  input.addEventListener('input',()=>{clearTimeout(timer);card.replaceChildren();timer=setTimeout(check,700)});
  input.form?.addEventListener('reset',()=>{latest='';clearTimeout(timer);card.replaceChildren()});
  if(input.value)check();
 };
})();
