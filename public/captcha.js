/* Cloudflare Turnstile check shown on every form. The site key comes from the server. */
(()=>{
 let loading;
 const load=()=>loading||=(async()=>{
  const {sitekey}=await (await fetch('/api/config')).json();
  if(!sitekey)throw 0;
  await new Promise((done,fail)=>{const s=document.createElement('script');s.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';s.onload=done;s.onerror=()=>{s.remove();fail()};document.head.append(s)});
  return sitekey;
 })().catch(e=>{loading=null;throw e});
 window.OGCaptcha=()=>{
  const box=document.createElement('div');box.className='captcha';
  let id=null,busy=false;
  return {box,
   // Call once the box is on screen.
   async show(){
    if(id!==null||busy)return;busy=true;
    try{const sitekey=await load();if(box.isConnected)id=turnstile.render(box,{sitekey,size:'flexible'})}catch{}
    busy=false;
   },
   token:()=>(id===null?'':turnstile.getResponse(id)||''),
   // Tokens work once, so get a new one after every send.
   reset(){if(id!==null)turnstile.reset(id)}
  };
 };
})();
