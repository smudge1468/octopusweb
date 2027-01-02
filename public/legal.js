/* Privacy page and terms of service. Keep these in step with what the site actually does. */
(()=>{
 const UPDATED='2 January 2027';
 const DISCORD='https://discord.gg/SaXdsSTsmp';
 const ask=`<a href="${DISCORD}" target="_blank" rel="noopener">our Discord server</a>`;
 const PAGES={
  privacy:['Privacy',`
<p>This page explains what octopusgrp.uk and its company addresses collect, and what happens to it. Octopus Group is a community group on Roblox, part of Polaris Studios. It decides how this information is used.</p>
<h2>What we receive when you send a form</h2>
<ul>
<li><b>Discord:</b> your username and user ID, when you sign in. We ask only to identify you. We do not receive your email address, password, messages, friends or servers.</li>
<li><b>Roblox:</b> the username you type, and the user ID that belongs to it.</li>
<li><b>Your answers:</b> what you write in applications, registers of interest and tips.</li>
</ul>
<h2>Anonymous tips</h2>
<p>You do not sign in, and no cookie or account is sent with an anonymous tip. Our newsroom receives only the subject and the message. What you write can still identify you, and the security check described below still applies.</p>
<h2>Where it goes</h2>
<p>Submissions are passed to private channels in Discord, where the staff who handle them can read them. This website keeps no database of them. We use them only to deal with what you sent, and we do not sell them.</p>
<h2>Other services involved</h2>
<ul>
<li><b>Cloudflare</b> hosts the site and runs the security check (Turnstile), which processes technical data such as your IP address and browser details. We also use your IP address briefly to stop repeated sending.</li>
<li><b>Discord</b> signs you in and stores the submissions.</li>
<li><b>Roblox</b> receives the username you type so that we can show the matching account, and your browser loads its avatar picture from Roblox.</li>
<li><b>jsDelivr</b> delivers the animation library, so it sees your IP address when a page loads.</li>
</ul>
<p>These companies may process data outside the UK, under their own privacy policies.</p>
<h2>Cookies and storage on your device</h2>
<ul>
<li>A sign-in cookie, which lasts 7 days or until you sign out.</li>
<li>A short-lived cookie used during Discord sign-in, which lasts 10 minutes.</li>
<li>Drafts of job applications and text you have typed, saved in your browser so you do not lose them.</li>
</ul>
<p>We use no advertising or analytics cookies. Cloudflare's security check may set what it needs to work.</p>
<h2>How long we keep it</h2>
<p>We delete submissions within 12 months, unless you join the Group and we need them for your role, or we must keep them to deal with a complaint.</p>
<h2>Why we are allowed to use it</h2>
<p>We use what you send to answer your request, and because we have a legitimate interest in running the Group, reporting news and keeping the site secure.</p>
<h2>Your choices</h2>
<p>You can ask for a copy of your information, or ask us to correct or delete it, through ${ask}. Ask a member of staff for a private message and do not post personal details in a public channel. If you are unhappy with our answer, you can complain to the <a href="https://ico.org.uk" target="_blank" rel="noopener">Information Commissioner's Office</a>.</p>
<h2>Age</h2>
<p>You must be at least 13 to send a form. If you think someone younger has sent us information, tell us and we will delete it.</p>`],
  terms:['Terms of service',`
<p>These terms apply when you use octopusgrp.uk and its company addresses. If you do not agree with them, please do not use the site.</p>
<h2>Who we are</h2>
<p>Octopus Group is a community group on Roblox, part of Polaris Studios. It operates in Westbridge and on Discord. It is not affiliated with Roblox Corporation, Discord, or any real-world company of a similar name, including any newspaper.</p>
<h2>Using the site</h2>
<ul>
<li>You must be at least 13 and follow the Roblox and Discord rules.</li>
<li>Use your own Discord and Roblox accounts. Do not pretend to be someone else.</li>
<li>Do not send spam, abuse, unlawful material, or real-life personal details about anyone.</li>
<li>Do not try to break, overload or get around the site's security.</li>
</ul>
<h2>Applications and registers of interest</h2>
<p>Sending a form does not guarantee a role, a service or a reply. Applications must be your own honest answers. We may turn down or remove any submission.</p>
<h2>News tips</h2>
<p>Only send things you believe are true. The Financial Times may check, edit, use or ignore a tip, and you allow it to use what you send in its reporting. A tip does not entitle you to payment.</p>
<h2>Shares</h2>
<p>The shares form only records interest. It is not an offer to sell, not a purchase and not financial advice. No money or Robux is taken through this site, and nothing here promises a return. Any shares relate only to the Group's roleplay community, not to a real-world company.</p>
<h2>Advice and documents</h2>
<p>Employment and business help, including contracts and constitutions, is for use in the Westbridge community. It is not legal, financial or careers advice for real life.</p>
<h2>The site itself</h2>
<p>The Group's name, design and writing belong to Octopus Group or their owners. We provide the site as it is and cannot promise it will always be available or free of mistakes. Nothing in these terms limits rights or responsibilities that the law does not allow us to limit.</p>
<h2>Changes and contact</h2>
<p>We may update these terms and will change the date below when we do. Questions go to ${ask}.</p>`]
 };
 for(const [id,[title,html]] of Object.entries(PAGES)){
  const view=document.createElement('article');view.className='view legal';view.id='view-'+id;view.hidden=true;
  view.innerHTML=`<div class="words"><a class="btn" href="#home">Back to Octopus Group</a><h1>${title}</h1>${html}<p class="fine">Last updated ${UPDATED}.</p></div>`;
  document.getElementById('pages').append(view);
 }
})();
