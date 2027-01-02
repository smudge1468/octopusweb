/* Company pages and interest forms. Webhooks are secrets on the host and never appear here. */
const ENDPOINT='/api/register'; // server function; the webhooks are secrets on the host, never in this page
const DISCORD='https://discord.gg/SaXdsSTsmp';
const SIGNIN='Sign in with Discord first.';
const CHECK='Complete the security check, then send again.';
const PAGES=[
 {id:'news',name:'The Financial Times',colour:'#a3143c',img:'street',alt:'Westbridge high street at night',intro:'Providing unbiased news to Westbridge.',
  heading:'Get involved',list:['Join the news team','Ask a question'],field:'How can we help?'},
 {id:'employment',name:'Employment Advice',colour:'#00695a',intro:'Help for individuals who want to get hired and do well once they are.',
  heading:'What we do',list:['Employment advice','CV writing','Grammar coaching','Other skills'],field:'What do you need?'},
 {id:'consulting',name:'Business Consulting',colour:'#57279c',img:'hall',alt:'A large white Westbridge building in the snow',intro:'Support for owners and management, from registering a business to running it.',
  heading:'What we do',list:['Business registration','Recruitment services','Other staffing and disciplinary services','Continued support and advice for owners and management','Legal documents, such as constitutions and employment contracts','Advice on the Employment Act and other relevant legislation','Becoming an Octopus Group subsidiary, for further support and structure'],field:'What do you need?'},
 {id:'shares',name:'Shares',colour:'#8a5300',intro:'Interested in buying shares? Put your name down and we will contact you.',
  heading:'Before you register',list:['This is a register of interest, not a purchase','Nothing is charged','We will contact you on Discord'],shares:true}
];
const el=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e};
const out=(label,cls)=>el('a',{href:DISCORD,target:'_blank',rel:'noopener',className:cls,textContent:label});
const field=(id,label,c)=>{c.id=id;return el('label',{htmlFor:id},label,c)};
const arrow=()=>{const n='http://www.w3.org/2000/svg',s=document.createElementNS(n,'svg'),p=document.createElementNS(n,'path');s.setAttribute('class','icon');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');p.setAttribute('d','M3 12h17M13 5l7 7-7 7');s.append(p);return s};
PAGES.forEach(c=>{
 const form=el('form',{},el('h2',{textContent:'Register your interest'}));
 const inp=(k,l,x={})=>form.append(field(c.id+'-'+k,l,el('input',{name:k,maxLength:60,required:true,...x})));
 const signin=OGAuth.box();form.append(signin);
 inp('roblox','Roblox username');OGRoblox(form.querySelector('[name=roblox]'),form.querySelector('[name=roblox]').closest('label'));
 if(c.shares)inp('amount','How many shares are you interested in?',{type:'number',min:1,max:100000,step:1});
 else form.append(field(c.id+'-service',c.field,el('select',{name:'service'},...c.list.map(x=>el('option',{textContent:x})))));
 form.append(field(c.id+'-notes','Anything else? (optional)',el('textarea',{name:'notes',rows:4,maxLength:800})));
 form.append(el('input',{name:'website',tabIndex:-1,autocomplete:'off',ariaHidden:'true',style:'position:absolute;left:-9999px'}));
 const status=el('p',{className:'status'});status.setAttribute('role','status');
 const send=el('button',{className:'btn solid',textContent:'Register interest'});
 const captcha=OGCaptcha();
 form.append(el('p',{className:'fine',textContent:'Use your Roblox name only. Do not include real names or other personal details.'}),captcha.box,send,status);
 form.addEventListener('focusin',()=>captcha.show());
 form.onsubmit=async e=>{e.preventDefault();
  if(!OGAuth.user){status.textContent=SIGNIN;signin.focus();return}
  send.disabled=true;status.textContent='Sending…';
  try{const r=await fetch(ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({type:c.id,captcha:captcha.token(),fields:Object.fromEntries(new FormData(form))})});
   if(r.status===429){status.textContent='Too many tries. Wait a minute, then send again.'}
   else if(r.status===401)status.textContent=SIGNIN;
   else if(r.status===422)status.textContent='No Roblox account has that username. Check the spelling.';
   else if(r.status===428){captcha.show();status.textContent=CHECK}
   else{if(!r.ok)throw 0;form.reset();status.textContent='Interest registered. We will contact you on Discord.'}}
  catch{status.replaceChildren('That did not send. Please ',out('register through our Discord'),'.')}
  captcha.reset();send.disabled=false};
 const view=el('article',{className:'view',id:'view-'+c.id,hidden:true},
  el('div',{className:'phero'},el('div',{className:'words'},el('a',{className:'btn',href:'#home',textContent:'Back to Octopus Group'}),el('h1',{textContent:c.name}),el('p',{textContent:c.intro}),out('Join our Discord','btn')),c.img?el('img',{src:`img/${c.img}.jpg`,alt:c.alt}):''),
  el('div',{className:'body'},el('div',{},el('h2',{textContent:c.heading}),el('ul',{className:'services'},...c.list.map(x=>el('li',{},arrow(),x)))),form),
  el('div',{className:'others'},...PAGES.filter(o=>o!==c&&!o.shares).map(o=>el('a',{className:'btn',href:'#'+o.id,textContent:o.name}))));
 view.style.setProperty('--c',c.colour);document.getElementById('pages').append(view);
});

/* The Financial Times: tips, anonymous or with a Discord name. Anonymous ones send no cookie and no name. */
{
 const view=document.getElementById('view-news');
 const status=el('p',{className:'status'});status.setAttribute('role','status');
 const send=el('button',{className:'btn solid',textContent:'Send tip'});
 const captcha=OGCaptcha(), signin=OGAuth.box();
 const note=el('p'), fine=el('p',{className:'fine'});
 let named=false;
 try{named=sessionStorage.getItem('og-tip')==='named'}catch{}
 const choices=[['Anonymously',false],['With my Discord name',true]].map(([label,value])=>el('button',{type:'button',textContent:label,onclick:()=>choose(value)}));
 const toggle=el('div',{className:'toggle'},...choices);toggle.setAttribute('role','group');toggle.setAttribute('aria-label','How to send your tip');
 function choose(value){
  named=value;status.textContent='';
  try{sessionStorage.setItem('og-tip',named?'named':'anon')}catch{}
  choices.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===Number(named))));
  signin.hidden=!named;
  note.textContent=named?'Our newsroom will see your Discord name and can message you about your tip.':'We do not ask who you are, and the message that reaches our newsroom carries no name or account.';
  fine.textContent=named?'Do not include real-life personal details about anyone.':'To stay anonymous, leave out your own name and anything only you would know. Do not include real-life personal details about anyone. We cannot reply to an anonymous tip.';
 }
 const form=el('form',{},toggle,signin,
  field('tip-subject','What is it about? (optional)',el('input',{name:'subject',maxLength:100,autocomplete:'off'})),
  field('tip-text','Your tip',el('textarea',{name:'tip',rows:7,required:true,minLength:20,maxLength:1500,placeholder:'What happened, where in Westbridge, and when?'})),
  el('input',{name:'website',tabIndex:-1,autocomplete:'off',ariaHidden:'true',className:'trap'}),captcha.box,send,status);
 choose(named);
 form.addEventListener('focusin',()=>captcha.show());
 form.onsubmit=async e=>{e.preventDefault();
  const asMe=named;
  if(asMe&&!OGAuth.user){status.textContent=SIGNIN;signin.focus();return}
  send.disabled=true;status.textContent='Sending…';
  try{const r=await fetch(ENDPOINT,{method:'POST',credentials:asMe?'same-origin':'omit',headers:{'Content-Type':'application/json'},body:JSON.stringify({type:asMe?'namedtip':'tip',captcha:captcha.token(),fields:Object.fromEntries(new FormData(form))})});
   if(r.status===429)status.textContent='Too many tries. Wait a minute, then send again.';
   else if(r.status===401)status.textContent=SIGNIN;
   else if(r.status===428){captcha.show();status.textContent=CHECK}
   else if(r.status===400)status.textContent='Write at least 20 characters, then send again.';
   else{if(!r.ok)throw 0;form.reset();status.textContent='Tip sent. Thank you.'}}
  catch{status.textContent='That did not send. Your tip is still in the box, so please try again shortly.'}
  captcha.reset();send.disabled=false};
 const section=el('section',{className:'tips'},el('div',{},el('h2',{textContent:'Send us a tip'}),note,fine),form);
 view.querySelector('.body').before(section);
 view.querySelector('.phero .words').append(el('button',{type:'button',className:'btn',textContent:'Send us a tip',onclick:()=>{section.scrollIntoView();document.getElementById('tip-subject').focus({preventScroll:true})}}));
}

/* Employment Advice: guidance anyone can use without signing up */
{
 const guide=[
  ['Writing your CV',['Keep it to one page. Put your Roblox username and Discord name at the top.','Start with two lines saying what role you want and what you are good at.','List your most recent role first, with the group, your position and the dates.','Say what you did and what changed: "Trained 6 new staff" tells more than "Responsible for training".','Only list roles and ranks you have really held. Employers can check.']],
  ['Applying for a role',['Read the whole advert and answer every question it asks.','Match your examples to the job. Change them for each application.','Explain why you want to work at this group in particular.','If you have no experience, say so and give an example of being reliable.','Read your answers aloud before you send them.']],
  ['Interviews',['Read about the group and what the role involves beforehand.','Join on time, somewhere you can type or speak without interruptions.','Answer with one real example: what happened, what you did, how it ended.','It is fine to ask for a moment to think.','Ask a question at the end, such as what a good first week looks like.']],
  ['Grammar that gets noticed',['Capital letters start sentences and names: "I applied to Westbridge Council."','Your means it belongs to you. You\'re means you are.','Their shows ownership, there is a place, and they\'re means they are.','Write "should have", never "should of".','Use full words in applications: "you", not "u".']],
  ['Once you are hired',['Read your contract before you agree to it, including notice and conduct rules.','Ask when something is unclear rather than guessing.','Tell your manager early if you cannot make a shift.','Keep a note of what you have done. It helps with promotions and your next CV.']]
 ];
 const section=el('section',{className:'advice'},el('h2',{textContent:'Advice you can use now'}),
  ...guide.map(([title,tips],i)=>el('details',{open:i===0},el('summary',{textContent:title}),el('ul',{},...tips.map(t=>el('li',{textContent:t}))))));
 document.querySelector('#view-employment .body').before(section);
}
