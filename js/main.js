const RM=matchMedia("(prefers-reduced-motion: reduce)").matches,HOVER=matchMedia("(hover: hover)").matches;
// theme toggle (light by default)
document.getElementById('tgl').addEventListener('click',()=>{
  const r=document.documentElement,n=r.dataset.theme==='dark'?'light':'dark';
  r.dataset.theme=n;try{localStorage.setItem('theme',n)}catch(e){}
  window.__readCols&&window.__readCols();
});
// ticker
const items=['GoStrata','Bonesmith','Employee 360','MIT','AGPL-3.0','Go','React','Open source'];
const tk=document.getElementById('tk');
const seq=items.map(t=>t+'<b>/</b>').join('');
tk.innerHTML=seq+seq+seq+seq;

// tabs
document.querySelectorAll('.tab').forEach(b=>b.addEventListener('click',()=>{
  document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('on',x===b));
  document.querySelectorAll('.tab').forEach(x=>x.setAttribute('aria-selected',x===b));
  document.querySelectorAll('.sheet').forEach(s=>s.classList.toggle('on',s.id===b.dataset.t));
  document.getElementById(b.dataset.t).classList.add('in');
}));

// copy buttons
document.querySelectorAll('.copy').forEach(b=>b.addEventListener('click',()=>{
  const t=b.parentElement.innerText.replace(/^copy\n?/,'').split('\n').filter(l=>!l.startsWith('#')).map(l=>l.replace(/^\$\s*/,'')).join('\n').trim();
  (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>{b.textContent='copied';setTimeout(()=>b.textContent='copy',1400)}).catch(()=>{});
}));

// reveal + count-up
const io=new IntersectionObserver(es=>es.forEach(e=>{
  if(!e.isIntersecting)return;
  e.target.classList.add('in');io.unobserve(e.target);
  e.target.querySelectorAll('[data-n]').forEach(n=>{
    const t=+n.dataset.n,t0=performance.now();
    (function f(now){const p=Math.min((now-t0)/1200,1);n.textContent=Math.round(t*(1-Math.pow(1-p,3)));if(p<1)requestAnimationFrame(f)})(t0)});
  const nm=e.target.querySelector('.num');if(nm&&!RM)scramble(nm);
}),{threshold:.15});
document.querySelectorAll('.reveal').forEach(el=>io.observe(el));


// headline word reveal (each word slides up out of a mask)
document.querySelectorAll('h2').forEach(h=>{
  let i=0;
  (function walk(n){
    [...n.childNodes].forEach(c=>{
      if(c.nodeType===3){
        const f=document.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach(t=>{
          if(!t)return;
          if(/^\s+$/.test(t)){f.appendChild(document.createTextNode(' '));return}
          const w=document.createElement('span');w.className='w';
          const x=document.createElement('span');x.className='wi';x.style.setProperty('--i',i++);x.textContent=t;
          w.appendChild(x);f.appendChild(w);
        });
        c.replaceWith(f);
      }else if(c.nodeType===1)walk(c);
    });
  })(h);
});

// table rows stagger in
document.querySelectorAll('.tw tbody').forEach(b=>[...b.rows].forEach((r,i)=>r.style.setProperty('--i',i)));
document.querySelectorAll('.nums div').forEach((d,i)=>d.style.setProperty('--i',i));

// section number scramble
function scramble(el){
  const f=el.textContent,cs='01/#ABCDEFGHIJKLMNOPQRSTUVWXYZ',t0=performance.now(),D=900;
  (function s(now){
    const p=Math.min((now-t0)/D,1),k=Math.floor(p*f.length);
    el.textContent=f.slice(0,k)+[...f.slice(k)].map(c=>c===' '||c==='/'?c:cs[Math.random()*cs.length|0]).join('');
    if(p<1)requestAnimationFrame(s);else el.textContent=f;
  })(t0);
}

// terminal typing
const terms=[...document.querySelectorAll('.term')];
terms.forEach(t=>{
  const chars=[];
  (function walk(n){[...n.childNodes].forEach(c=>{
    if(c.nodeType===3){
      const f=document.createDocumentFragment();
      [...c.textContent].forEach(ch=>{const s=document.createElement('span');s.className='ch';s.textContent=ch;chars.push(s);f.appendChild(s)});
      c.replaceWith(f);
    }else if(c.nodeType===1&&c.tagName!=='BR'&&!c.classList.contains('copy'))walk(c);
  })})(t);
  t._chars=chars;
  if(!RM)chars.forEach(c=>c.classList.add('h'));
});
function typeTerm(t){
  if(t._done||RM)return;t._done=1;
  const cs=t._chars;let i=0;
  (function step(){
    if(i>0)cs[i-1].classList.remove('cur');
    if(i<cs.length){
      cs[i].classList.remove('h');cs[i].classList.add('cur');i++;
      setTimeout(step,cs[i-1].textContent===' '?8:14+Math.random()*24);
    }else if(cs.length)cs[cs.length-1].classList.add('cur','blink');
  })();
}
const tio=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){tio.unobserve(e.target);setTimeout(()=>typeTerm(e.target),250)}}),{threshold:.6});
terms.forEach(t=>tio.observe(t));

// project hover preview card
const pk=document.getElementById('peek');
if(HOVER&&!RM){
  let px=0,py=0,tx=0,ty=0,on=false;
  document.querySelectorAll('.row').forEach(r=>{
    r.addEventListener('mouseenter',e=>{
      pk.querySelector('b').textContent=r.dataset.k;
      pk.querySelector('span').textContent='License: '+r.dataset.l;
      pk.classList.add('on');
      if(!on){px=tx=e.clientX;py=ty=e.clientY}on=true;
    });
    r.addEventListener('mousemove',e=>{tx=e.clientX;ty=e.clientY});
    r.addEventListener('mouseleave',()=>pk.classList.remove('on'));
  });
  (function loop(){
    px+=(tx-px)*.15;py+=(ty-py)*.15;
    const x=Math.min(px+22,innerWidth-pk.offsetWidth-8),y=Math.min(py+22,innerHeight-pk.offsetHeight-8);
    pk.style.transform=`translate(${x}px,${y}px)`;requestAnimationFrame(loop);
  })();
}

// magnetic buttons
if(HOVER&&!RM)document.querySelectorAll('.btn').forEach(b=>{
  b.addEventListener('mousemove',e=>{const r=b.getBoundingClientRect();b.style.transform=`translate(${(e.clientX-r.left-r.width/2)*.22}px,${(e.clientY-r.top-r.height/2)*.35}px)`});
  b.addEventListener('mouseleave',()=>{b.style.transform=''});
});

// scroll progress + active nav link
const prog=document.getElementById('prog'),ind=document.querySelector('.ind');
const navLinks=[...document.querySelectorAll('.links a[href^="#"]')];
const secs=navLinks.map(a=>document.querySelector(a.getAttribute('href')));
function onScroll(){
  const max=document.documentElement.scrollHeight-innerHeight;
  prog.style.transform=`scaleX(${max>0?Math.min(scrollY/max,1):0})`;
  let a=-1;secs.forEach((s,i)=>{if(s.getBoundingClientRect().top<=120)a=i});
  navLinks.forEach((l,i)=>l.classList.toggle('act',i===a));
  if(a<0)ind.style.opacity=0;
  else{const l=navLinks[a];ind.style.opacity=1;ind.style.width=l.offsetWidth+'px';ind.style.transform=`translateX(${l.offsetLeft}px)`}
}
addEventListener('scroll',onScroll,{passive:true});addEventListener('resize',onScroll);onScroll();

// ticker speeds up with scroll
if(!RM){
  let x=0,lastY=scrollY,vel=0;
  (function tick(){
    const dy=scrollY-lastY;lastY=scrollY;vel+=(dy-vel)*.1;
    const w=tk.scrollWidth/2;
    x-=.6+vel*.5;
    if(w>0){if(x<=-w)x+=w;if(x>0)x-=w}
    tk.style.transform=`translateX(${x}px)`;requestAnimationFrame(tick);
  })();
}

// particle field: drifting dashes that scatter away from the cursor
(()=>{
  const cv=document.getElementById('field'),ctx=cv.getContext('2d');
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const css=getComputedStyle(document.documentElement);
  let cols=[];
  const readCols=()=>{cols=[css.getPropertyValue('--red').trim(),css.getPropertyValue('--ink').trim(),css.getPropertyValue('--green').trim(),css.getPropertyValue('--ink').trim()]};
  readCols();window.__readCols=readCols;
  let W,H,dpr,ps=[],m={x:-999,y:-999};
  function size(){
    dpr=Math.min(devicePixelRatio||1,2);W=cv.clientWidth;H=cv.clientHeight;
    cv.width=W*dpr;cv.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);
    const n=Math.min(Math.floor(W*H/6500),220);
    ps=Array.from({length:n},()=>{const x=Math.random()*W,y=Math.random()*H;
      return{x,y,hx:x,hy:y,vx:0,vy:0,a:Math.random()*6.28,s:.4+Math.random()*1.2,ci:Math.random()*4|0,l:5+Math.random()*7,ph:Math.random()*6.28}});
  }
  addEventListener('resize',size);size();
  const hero=cv.parentElement;
  hero.addEventListener('pointermove',e=>{const r=cv.getBoundingClientRect();m.x=e.clientX-r.left;m.y=e.clientY-r.top});
  hero.addEventListener('pointerleave',()=>{m.x=m.y=-999});
  let t=0;
  (function loop(){
    t+=.008;ctx.clearRect(0,0,W,H);
    for(const p of ps){
      const tx=p.hx+Math.sin(t*p.s+p.ph)*18,ty=p.hy+Math.cos(t*p.s*.8+p.ph)*18;
      let dx=p.x-m.x,dy=p.y-m.y,d=Math.hypot(dx,dy);
      if(d<160){const f=(160-d)/160;p.vx+=dx/d*f*3.2;p.vy+=dy/d*f*3.2}
      p.vx+=(tx-p.x)*.012;p.vy+=(ty-p.y)*.012;
      p.vx*=.9;p.vy*=.9;p.x+=p.vx;p.y+=p.vy;
      const sp=Math.hypot(p.vx,p.vy);
      const ang=sp>.3?Math.atan2(p.vy,p.vx):p.a+t*.4;
      const len=p.l+sp*3;
      ctx.strokeStyle=cols[p.ci];ctx.globalAlpha=.3+Math.min(sp*.15,.55);ctx.lineWidth=2;ctx.lineCap='round';
      ctx.beginPath();ctx.moveTo(p.x-Math.cos(ang)*len/2,p.y-Math.sin(ang)*len/2);
      ctx.lineTo(p.x+Math.cos(ang)*len/2,p.y+Math.sin(ang)*len/2);ctx.stroke();
    }
    ctx.globalAlpha=1;requestAnimationFrame(loop);
  })();
})();

// footer year
const yr=document.getElementById('yr');if(yr)yr.textContent=new Date().getFullYear();

// optional analytics (off unless the goatcounter meta has a site code)
(()=>{
  const m=document.querySelector('meta[name="goatcounter"]'),code=m&&m.content.trim();
  if(!code)return;
  const g=document.createElement('script');g.async=true;g.src='https://gc.zgo.at/count.js';
  g.dataset.goatcounter=`https://${code}.goatcounter.com/count`;document.head.appendChild(g);
})();

// GitHub data: stars, updates, releases, contributors.
// Primary source is data/github.json (written at build time with an authenticated token, so it
// never hits the public API rate limit). If that file is missing we fall back to the live API.
(async()=>{
  const API='https://api.github.com',ORG='skryfon-org',REPOS=['gostrata','bonesmith','employee-360'];
  const ago=iso=>{const d=(Date.now()-new Date(iso))/864e5;
    return d<1?'today':d<2?'yesterday':d<30?Math.floor(d)+'d ago':d<365?Math.floor(d/30)+'mo ago':Math.floor(d/365)+'y ago'};
  const esc=t=>String(t).replace(/[<>&"]/g,'');

  async function live(path,allow404){
    const k='gh:'+path;
    try{const c=JSON.parse(sessionStorage.getItem(k));if(c&&Date.now()-c.t<600000)return c.d}catch(e){}
    const r=await fetch(API+path,{headers:{Accept:'application/vnd.github+json'}});
    if(allow404&&r.status===404)return null;
    if(!r.ok)throw new Error(r.status);
    const d=await r.json();
    try{sessionStorage.setItem(k,JSON.stringify({t:Date.now(),d}))}catch(e){}
    return d;
  }
  async function fromApi(){
    const repos=await live(`/orgs/${ORG}/repos?type=public&per_page=100`);
    const d={repoCount:repos.length,repos:{},releases:{},contributors:[]};
    repos.forEach(r=>d.repos[r.name]={stars:r.stargazers_count,pushed:r.pushed_at});
    const people=new Map();
    await Promise.all(REPOS.map(async n=>{
      try{const r=await live(`/repos/${ORG}/${n}/releases/latest`,true);d.releases[n]=r&&r.tag_name?{tag:r.tag_name,url:r.html_url}:null}catch(e){}
      try{(await live(`/repos/${ORG}/${n}/contributors?per_page=100`,true)||[]).forEach(u=>{
        if(u.type!=='User')return;
        const p=people.get(u.login)||{login:u.login,url:u.html_url,avatar:u.avatar_url,n:0};
        p.n+=u.contributions;people.set(u.login,p)})}catch(e){}
    }));
    d.contributors=[...people.values()].sort((a,b)=>b.n-a.n);
    return d;
  }

  function render(d){
    Object.entries(d.repos||{}).forEach(([name,r])=>{
      const el=document.querySelector(`[data-live="${name}"]`);
      if(el)el.textContent=`★ ${r.stars} · updated ${ago(r.pushed)}`;
    });
    const c=document.getElementById('repoCount');
    if(c&&d.repoCount){c.dataset.n=d.repoCount;if(c.closest('.in'))c.textContent=d.repoCount}
    REPOS.forEach(n=>{
      const el=document.querySelector(`[data-rel="${n}"]`),r=d.releases&&d.releases[n];
      if(!el)return;
      if(r)el.innerHTML=`<a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.tag)}</a>`;
      else if(d.releases&&n in d.releases)el.textContent='No release yet';
    });
    const box=document.getElementById('contribs');
    if(box&&d.contributors&&d.contributors.length){
      box.textContent='';
      d.contributors.forEach(u=>{
        const a=document.createElement('a');a.href=u.url;a.target='_blank';a.rel='noopener';
        a.title=`${u.login} · ${u.n} commit${u.n===1?'':'s'}`;a.setAttribute('aria-label',`${u.login} on GitHub`);
        const i=document.createElement('img');i.src=u.avatar+(u.avatar.includes('?')?'&':'?')+'s=104';i.alt='';i.width=52;i.height=52;i.loading='lazy';
        const n=document.createElement('span');n.textContent=u.login;
        a.appendChild(i);a.appendChild(n);box.appendChild(a);
      });
    }
  }

  let d=null;
  try{const r=await fetch('data/github.json');if(r.ok)d=await r.json()}catch(e){}
  if(!d){try{d=await fromApi()}catch(e){d=null}}
  if(d)render(d);
  else{
    const box=document.getElementById('contribs');
    if(box)box.innerHTML='<span class="muted">See everyone on <a href="https://github.com/skryfon-org" target="_blank" rel="noopener" style="text-decoration:underline">GitHub</a>.</span>';
  }
})();
