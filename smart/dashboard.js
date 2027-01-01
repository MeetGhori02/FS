'use strict';
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const when=t=>t?new Date(t*1000).toLocaleString('en-GB',{dateStyle:'medium',timeStyle:'short'}):'—';
const pct=(p,n)=>n?Math.round(100*p/n)+'%':'—';
const pctNum=(p,n)=>n?Math.round(100*p/n):0;
const byNameId=(a,b)=>{
  const n=(a.name||'').localeCompare(b.name||'',undefined,{sensitivity:'base'});
  if(n)return n;
  return (a.personId||a.login||'').localeCompare(b.personId||b.login||'',undefined,{numeric:true,sensitivity:'base'});
};
const initials=name=>String(name||'?').trim().split(/\s+/).slice(0,2).map(w=>w[0]?.toUpperCase()||'').join('')||'?';

const ICONS={
  home:'<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
  people:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  attendance:'<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
  qr:'<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3z"/><path d="M17 17h4v4h-4z"/><path d="M14 20h3"/>',
  sheet:'<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
  art:'<circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>',
  fashion:'<path d="M12 3l1.9 5.8H20l-4.9 3.6 1.9 5.8L12 14.6l-5 3.6 1.9-5.8L4 8.8h6.1z"/>',
  tasks:'<rect x="3" y="3" width="6" height="18" rx="1"/><rect x="10" y="3" width="6" height="12" rx="1"/><rect x="17" y="3" width="4" height="15" rx="1"/>',
  progress:'<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',
  reports:'<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>',
  settings:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
  profile:'<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  scan:'<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
  bell:'<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
  search:'<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
  logout:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
  menu:'<line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/>',
  collapse:'<rect x="3" y="3" width="18" height="18" rx="2"/><line x1="9" y1="3" x2="9" y2="21"/>',
  plus:'<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
  check:'<polyline points="20 6 9 17 4 12"/>',
  x:'<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
  refresh:'<polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>',
  download:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
  alert:'<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
  clock:'<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  notifications:'<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>'
};
const ico=(name,size=18)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]||ICONS.check}</svg>`;

const brand=`<div class="brand"><div class="brand-mark">${ico('check',18)}</div><span class="brand-text">Rollcall</span></div>`;
const btn=(label,action,value='',cls='',iconName='')=>`<button type="button" class="${cls}" data-action="${action}" data-value="${esc(value)}">${iconName?ico(iconName,15):''}<span>${esc(label)}</span></button>`;
const input=(name,label,type='text',extra='required')=>`<label>${label}<input name="${name}" type="${type}" ${extra}></label>`;
const table=(heads,rows)=>rows.length?`<div class="scroll"><table><thead><tr>${heads.map(h=>'<th>'+h+'</th>').join('')}</tr></thead><tbody>${rows.map(row=>'<tr>'+row.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`:'<p class="empty">No records yet.</p>';
const kpiCard=(label,value,iconName,tone='',sub='')=>`<div class="kpi-card"><div class="kpi-top"><span class="kpi-label">${esc(label)}</span><div class="kpi-icon ${tone}">${ico(iconName,18)}</div></div><div class="kpi-val">${value}</div>${sub?`<div class="kpi-sub">${sub}</div>`:''}</div>`;
const progressBar=(title,n,count,tone='')=>{
  const p=pctNum(n,count);
  return `<div class="bar"><div class="flex"><b>${esc(title)}</b><span>${n} / ${count} · ${pct(n,count)}</span></div><div class="progress-track"><div class="progress-fill ${tone}" style="width:${p}%"></div></div></div>`;
};

let data, view='', sid=0, period='day', day=localDay(), pending=null, stream, timer, serial=0, qrKey='', offset=0, dailySession='', activeFashionTeam=1, seenScanId=null;
let token=location.hash.startsWith('#check=')?location.hash.slice(7):'';
let scanIntent=null,justSignedIn=false;
let filterTeam='',filterPerson='',filterMonth='',taskMode='',search='',taskTeam='',taskPerson='',busy=false;
let taskSearch='',taskPriority='',taskDeadline='',qrSearch='',globalQuery='',notifOpen=false;

function localDay(){const d=new Date();return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)}
function greeting(){const h=new Date().getHours();return h<12?'Good morning':h<17?'Good afternoon':'Good evening'}
function notify(message,bad=false){
  $('notice').textContent=message;$('notice').className=bad?'bad':'';$('notice').hidden=false;
  clearTimeout(timer);timer=setTimeout(()=>$('notice').hidden=true,6500);
}
async function api(path,body){
  const r=await fetch('/api/'+path,body?{method:'POST',headers:body instanceof FormData?{}:{'Content-Type':'application/json'},body:body instanceof FormData?body:JSON.stringify(body)}:{});
  const result=await r.json().catch(()=>({error:'Server unavailable. Please retry.'}));
  if(!r.ok){
    if(r.status===401 && data?.user) location.reload();
    throw Object.assign(Error(result.error||'Request failed.'),{status:r.status});
  }
  return result;
}
const sessionLabel=s=>s?.name||s?.session||(s?.period?s.period+' break':'Session');
function login(setup){
  document.body.className='loggedOut';
  $('side').replaceChildren();$('content').replaceChildren();roster.length=0;records.clear();savedDates.clear();
  const mode=setup?'setup':'signin';
  $('shell').innerHTML=`<div class="auth"><section>${brand}
  <h1>${mode==='setup'?'Set up your school':token?'Student sign-in':'Welcome back'}</h1>
  <p>${mode==='setup'?'Create the single administrator account.':scanIntent?groups[scanIntent.team]+' · '+scanIntent.day+' · '+esc(sessionLabel(scanIntent))+'. Sign in to mark yourself present.':'Sign in to your Rollcall workspace.'}</p>
  <form id="login">${mode!=='signin'?input('name','Administrator name'):''}${input('login',token?'Student sign-in ID':'Account or student ID','text','required autocomplete="username"')}
  ${input('password',mode!=='signin'?'Password (12 or more characters)':'Password','password','required '+(mode!=='signin'?'minlength="12" maxlength="128" ':'')+'autocomplete="'+(mode!=='signin'?'new':'current')+'-password"')}
  <div id="pairing" role="status" hidden></div><button>${mode==='setup'?'Create administrator':token?'Sign in and mark present':'Sign in'}</button></form></section></div>`;
  $('login').onsubmit=async e=>{
    e.preventDefault();const b=e.submitter;b.disabled=true;
    try{
      const credentials={...Object.fromEntries(new FormData(e.target)),setup:mode==='setup'};
      const result=await api('login',credentials);
      if(result.pairing){
        $('pairing').hidden=false;
        $('pairing').innerHTML='<p>Show this code to your administrator in person.</p><strong>'+esc(result.pairing)+'</strong><p>Waiting for approval. Keep this page open. Sign-in will continue automatically.</p>';
        const until=Date.now()+180000;
        b.textContent='Waiting for approval…';
        for(const el of e.target.querySelectorAll('input'))el.readOnly=true;
        while(e.target.isConnected){
          await new Promise(resolve=>setTimeout(resolve,2000));
          if(Date.now()>until)throw Error('Approval timed out. Please try again.');
          if((await api('device-approved')).approved){
            const retry=await api('login',credentials);
            if(retry.pairing)throw Error('Approval changed. Please try again.');
            break;
          }
        }
      }
      justSignedIn=true;
      await refresh();
    }catch(err){
      notify(err.message,true);
      $('pairing').hidden=true;
      for(const el of e.target.querySelectorAll('input'))el.readOnly=false;
      if(mode==='signin')b.textContent=token?'Sign in and mark present':'Sign in';
    }finally{b.disabled=false}
  };
}

const main=document.querySelector('main');
document.body.insertAdjacentHTML('afterbegin','<aside id="side"></aside><div id="shell"></div><div role="status" id="notice" hidden></div><dialog id="modal"><form id="smartForm"></form></dialog>');
$('transfer').remove();
main.querySelector('nav').remove();
$('status').textContent='Shared records · synced with server';
$('dailyPage').insertAdjacentHTML('beforebegin','<div id="content"></div>');

const mainHdr=main.querySelector('header');
const oldDateParent=dateInput.parentElement;
mainHdr.innerHTML=`<div class="hdr-left">
  <button type="button" class="mobile-menu-btn" id="mobileMenuBtn" aria-label="Menu">${ico('menu',18)}</button>
  <div class="hdr-title"><h1 id="pageTitle">Dashboard</h1><div class="hdr-greet" id="hdrGreet"></div></div>
</div>
<div class="hdr-right">
  <div class="date-chip" id="dateChip">${ico('sheet',15)}<span id="day"></span></div>
  <div class="global-search" id="gsWrap">
    <span class="gs-icon">${ico('search',15)}</span>
    <input type="search" id="globalSearch" placeholder="Search students, tasks…" autocomplete="off">
    <div class="gs-results" id="gsResults" hidden></div>
  </div>
  <div class="notif-wrap" id="notifWrap">
    <button type="button" class="icon-btn" id="notifBtn" aria-label="Notifications">${ico('bell',17)}<span class="notif-badge" id="notifBadge" hidden>0</span></button>
    <div class="notif-drop" id="notifDrop" hidden></div>
  </div>
  <div class="buttons" id="hdrActions"></div>
</div>`;
$('dateChip').appendChild(dateInput);
oldDateParent.remove();

const titles={home:'Dashboard',people:'Student management',attendance:'Daily attendance',qr:'QR attendance',sheet:'Attendance history',art:'Art & Craft team',fashion:'Fashion Show team',tasks:'Task management',progress:'Task progress',reports:'Reports',settings:'Settings',notifications:'Notifications',profile:'My attendance',scan:'Scan attendance'};
const admin=()=>data.user.role==='admin';
const teamOptions=Object.entries(groups).map(([id,name])=>({id,name}));
const buttons=(...items)=>'<div class="buttons">'+items.join('')+'</div>';
const textField=(name,label,value='',extra='required',type='text')=>input(name,label,type,'value="'+esc(value)+'" '+extra);
const options=(name,label,items,value='',attrs='')=>'<label>'+label+'<select name="'+name+'" '+attrs+'>'+items.map(it=>{
  const [id,txt]=Array.isArray(it)?it:[it,it];
  return '<option value="'+esc(id)+'" '+(String(value)===String(id)?'selected':'')+'>'+esc(txt)+'</option>';
}).join('')+'</select></label>';
const groupSelect=(v,all=false,key='team')=>options(key,'Team',[...(all?[['','Both teams']]:[]),...Object.entries(groups)],v);
const userName=id=>roster.find(p=>p.id===id)?.name||'Administrator';
const isLate=t=>t.deadline<data.today&&t.stage!=='Completed';

function installState(d){
  roster.splice(0,roster.length,...[...d.people].sort(byNameId));
  savedDates.clear();records.clear();
  for(const r of d.days){
    savedDates.add(r.day);
    const m=recordOn(r.day);
    for(const k of sessions){
      if(r[k]!=null)m.recorded[k].push(r.student);
      if(r[k])m[k].push(r.student);
    }
    if(r.finished)m.finished.push(r.student);
  }
  marks=recordOn(activeDate);
}

function scanNoticeText(s){
  const p=roster.find(x=>x.id===s.user_id);
  const name=p?.name||'Student';
  const pid=p?.personId||p?.login||'';
  const teamKey=p?groupOn(p,data?.today||localDay()):'';
  const team=groups[teamKey]||'';
  const ses=(data?.daySessions||[]).find(x=>x.id===s.session_id);
  const sLabel=ses?.name||(ses?.period?ses.period+' break':'');
  return `✓ ${name}${pid?' ('+pid+')':''}${team?' · '+team:''} marked Present${sLabel?' · '+sLabel:''}`;
}
function checkNewScans(d){
  if(!admin()||!d?.scans)return;
  const maxId=d.scans.reduce((m,s)=>s.id>m?s.id:m,0);
  if(seenScanId===null){seenScanId=maxId;return;}
  const fresh=d.scans.filter(s=>s.id>seenScanId&&s.result==='Present').sort((a,b)=>a.id-b.id);
  seenScanId=Math.max(seenScanId,maxId);
  if(fresh.length){
    const latest=fresh[fresh.length-1];
    const msg=fresh.length>1?`${scanNoticeText(latest)} (+${fresh.length-1} more)`:scanNoticeText(latest);
    notify(msg);
    const fs=document.fullscreenElement;
    if(fs){
      let pop=fs.querySelector('.fs-scan-toast');
      if(!pop){
        pop=document.createElement('div');
        pop.className='fs-scan-toast';
        pop.style.cssText='position:fixed;top:20px;left:50%;transform:translateX(-50%);z-index:99999;background:#065F46;color:#fff;padding:12px 22px;border-radius:12px;font-weight:700;font-size:15px;box-shadow:0 12px 30px rgba(0,0,0,.28);max-width:90vw;text-align:center;';
        fs.appendChild(pop);
      }
      pop.textContent=msg;
      pop.hidden=false;
      clearTimeout(pop._t);
      pop._t=setTimeout(()=>{pop.hidden=true;},4500);
    }
  }
}

function buildNotifications(){
  const items=[];
  const seen=+(localStorage.getItem('rollcall_seen_ts')||0);
  if(admin()){
    for(const s of (data.scans||[]).filter(x=>x.result==='Present').slice(0,15)){
      const p=roster.find(x=>x.id===s.user_id);
      const team=p?groups[groupOn(p,data.today)]:'';
      const pid=p?.personId||p?.login||'';
      const ses=(data.daySessions||[]).find(x=>x.id===s.session_id);
      const sLabel=ses?.name||(ses?.period?ses.period+' break':'');
      items.push({ts:s.ts,kind:'success',title:`${p?.name||'Student'}${pid?' ('+pid+')':''} marked Present`,desc:`${team}${sLabel?' · '+sLabel:''} · ${when(s.ts)}`,nav:'qr',unread:s.ts>seen});
    }
    for(const a of data.alerts||[]){
      items.push({ts:a.ts,kind:'danger',title:'Security alert · '+userName(a.student),desc:a.detail,nav:'settings',unread:a.ts>seen});
    }
    for(const r of data.requests||[]){
      items.push({ts:r.ts,kind:'warning',title:'Device request · '+userName(r.student),desc:'Match code '+r.pairing,nav:'qr',unread:r.ts>seen});
    }
  }
  for(const t of data.tasks||[]){
    if(isLate(t)){
      items.push({ts:Math.floor(Date.now()/1000)-3600,kind:'danger',title:'Overdue task · '+t.title,desc:groups[t.team]+' · Due '+t.deadline,nav:'tasks',unread:true});
    }else if(t.stage==='Under Review'){
      items.push({ts:Math.floor(Date.now()/1000)-1800,kind:'warning',title:'Submission awaiting review',desc:t.title+' · '+groups[t.team],nav:'tasks',unread:true});
    }else if(t.stage!=='Completed'&&t.deadline<=new Date(Date.now()+2*86400000).toISOString().slice(0,10)){
      items.push({ts:Math.floor(Date.now()/1000)-7200,kind:'primary',title:'Upcoming deadline · '+t.title,desc:'Due '+t.deadline,nav:'tasks',unread:false});
    }
  }
  return items.sort((a,b)=>b.ts-a.ts);
}

function renderNotifs(){
  const list=buildNotifications();
  const unread=list.filter(x=>x.unread).length;
  $('notifBadge').textContent=unread;
  $('notifBadge').hidden=!unread;
  if(notifOpen){
    $('notifDrop').innerHTML=`<div class="notif-head"><span>Notifications (${list.length})</span><div class="buttons">${btn('Mark read','markRead','','soft')}${btn('View all','nav','notifications','ghost')}</div></div>
      <div class="notif-list">${list.slice(0,8).map(n=>`<div class="notif-item ${n.unread?'unread':''}" data-action="nav" data-value="${n.nav}"><span class="notif-dot ${n.kind}"></span><div><b>${esc(n.title)}</b><div class="muted">${esc(n.desc)}</div></div></div>`).join('')||'<p class="empty">All caught up.</p>'}</div>`;
  }
  $('notifDrop').hidden=!notifOpen;
}

function layout(){
  document.body.className='online'+(localStorage.getItem('rollcall_sidebar_collapsed')==='1'?' sidebar-collapsed':'');
  $('shell').replaceChildren();
  const u=data.user;
  const links=admin()?['home','people','attendance','qr','sheet','fashion','tasks','progress','reports','settings']:['profile','scan','tasks','progress','settings'];
  $('side').innerHTML=`<div class="side-top">${brand}<button type="button" class="collapse-btn" data-action="toggleSidebar" title="Collapse sidebar">${ico('collapse',16)}</button></div>
    <div class="links">${links.map(k=>`<button type="button" class="${k===view?'selected':''}" data-action="nav" data-value="${k}" data-tip="${esc(titles[k])}">${ico(k,18)}<span class="nav-label">${esc(titles[k])}</span></button>`).join('')}</div>
    <div class="me"><div class="me-card"><div class="avatar">${initials(u.name)}</div><div class="me-meta"><b>${esc(u.name)}</b><small>${esc(u.role)} · ${esc(u.login)}</small></div></div>
    <button type="button" class="logout-btn" data-action="logout">${ico('logout',15)}<span class="nav-label">Sign out</span></button></div>`;
  $('pageTitle').textContent=titles[view]||'Rollcall';
  $('hdrGreet').textContent=`${greeting()}, ${u.name} · ${new Date().toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',year:'numeric'})}`;
  document.title=(titles[view]||'Rollcall')+' | Rollcall';
  $('dateChip').hidden=!['sheet','attendance','people'].includes(view);
  $('globalSearch').parentElement.hidden=!admin();
  $('hdrActions').innerHTML=admin()?(btn('Start QR','nav','qr','soft','qr')+btn('New task','task','','','plus')):btn('Scan QR','nav','scan','','scan');
  const hasCustomDaily=view==='attendance'&&dayCustomSessions(activeDate,group).length>0;
  $('dailyPage').hidden=view!=='attendance'||hasCustomDaily;
  $('sheetPage').hidden=view!=='sheet';
  renderNotifs();
}

async function refresh(poll=false){
  const req=++serial;
  try{
    const d=await api('state');
    if(req!==serial)return;
    const first=!view||!data?.user;
    if(!first&&d.user&&(data.user.id!==d.user.id||data.user.role!==d.user.role))return location.reload();
    if(!d.user||(first&&token&&!justSignedIn&&d.user.role!=='admin')){data=d;stopCamera();$('modal').close();login(d.setup);return}
    data=d;
    offset=d.now-Date.now()/1000;
    if(first){
      view=admin()?'home':token?'scan':'profile';
      activeDate=dateInput.value=d.today;
      if(!filterMonth)filterMonth=d.today.slice(0,7);
      layout();loadDayLabel();
    }
    installState(d);
    checkNewScans(d);
    if(poll&&view==='people'&&$('pendingDevices'))$('pendingDevices').innerHTML=deviceRequests();
    if(!poll&&!first)layout();
    else renderNotifs();
    if(!poll||first||['home','art','fashion','attendance','qr','profile','progress','tasks','notifications'].includes(view))drawView(poll);
  }catch(err){notify(err.message,true);if(!data)$('shell').innerHTML='<p class="empty">Unable to reach the server. Reload to retry.</p>'}
}

function loadDayLabel(){
  $('day').textContent=dateInput.valueAsDate.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
}
function go(target){
  stopCamera();notifOpen=false;document.body.classList.remove('mobile-nav-open');
  view=target;layout();drawView();window.scrollTo(0,0);refresh(true);
}

function preserveScroll(fn){
  const root=$('content');
  const pos=root?[...root.querySelectorAll('.scroll')].map(el=>[el.scrollTop,el.scrollLeft]):[];
  fn();
  if(root)[...root.querySelectorAll('.scroll')].forEach((el,i)=>{
    if(pos[i]){el.scrollTop=pos[i][0];el.scrollLeft=pos[i][1];}
  });
}

function drawView(poll=false){
  const root=$('content');
  if(view==='qr')return qrPage(poll);
  const run=()=>{
    root.replaceChildren();
    if(view==='attendance'){
      const custom=dayCustomSessions(activeDate,group);
      if(custom.length){$('dailyPage').hidden=true;root.innerHTML=dailyCustomPage(custom);return;}
      $('dailyPage').hidden=false;return render();
    }
    if(view==='sheet'){root.innerHTML=attendanceReport(true);return}
    if(view==='scan')return scanPage();
    if(view==='people')root.innerHTML='<div id="pendingDevices">'+deviceRequests()+'</div>'+peoplePage();
    if(view==='fashion')return fashionTeamsPage(poll);
    if(view==='home'||view==='art')root.innerHTML=dashboard('');
    if(view==='tasks')root.innerHTML=tasksPage();
    if(view==='progress')root.innerHTML=progressPage()+updatesPage();
    if(view==='profile')root.innerHTML=profile();
    if(view==='reports')root.innerHTML=attendanceReport()+taskReport();
    if(view==='settings')root.innerHTML=settings();
    if(view==='notifications')root.innerHTML=notificationsPage();
  };
  poll?preserveScroll(run):run();
}

async function act(path,payload){
  try{await api(path,payload);await refresh()}
  catch(e){notify(e.message,true);await refresh()}
}
async function manual(action,period,student,present){
  await act('attendance',{action,day:activeDate,team:group,period,student,present:present?1:0});
}
function form(title,html,handler,label='Save'){
  pending=handler;
  $('smartForm').innerHTML='<h2>'+esc(title)+'</h2>'+html+'<p id="formError" role="alert"></p><div class="buttons">'+btn('Cancel','close','','ghost')+'<button>'+esc(label)+'</button></div>';
  $('modal').showModal();
}
$('smartForm').onsubmit=async e=>{
  e.preventDefault();
  const b=e.submitter;b.disabled=true;
  try{const fd=new FormData(e.target);await pending(Object.fromEntries(fd),fd);$('modal').close();await refresh()}
  catch(err){$('formError').textContent=err.message}finally{b.disabled=false}
};
const pass=()=>input('password','Password · 12 or more characters','password','required minlength="12" maxlength="128" autocomplete="new-password"');

function studentEditor(remove,p){
  if(remove){
    if(confirm('Remove '+remove.name+' from '+activeDate+' onward? Earlier attendance is kept.'))act('account',{action:'remove',id:remove.id,day:activeDate});
    return;
  }
  form(p?'Edit student':'Add student',textField('name','Full name',p?.name,'required maxlength="80"')+
    (p && p.login!==p.personId ? textField('enrollment','Student ID',p.personId,'maxlength="64"') : '')+
    textField('login',p && p.login!==p.personId?'Sign-in ID':'Student ID',p?.login,'required maxlength="64"')+
    textField('mobile','Mobile number',p?.mobile,'maxlength="30"','tel')+
    groupSelect(p?groupOn(p,activeDate):group)+options('role','Access',[['student','Student'],['leader','Team leader']],p?.role)+
    (p?'':pass())+'<p class="muted">Team membership applies from '+activeDate+'.</p>',
    async v=>{await api('account',{...v,action:p?'edit':'create',id:p?.id,day:activeDate});group=v.team});
}

function deviceRequests(){
  if(!data.requests.length)return '';
  return '<section class="panel"><div class="section-head"><h2>Device registration requests</h2><span class="tag amber">'+data.requests.length+' pending</span></div><p class="muted">Verify the student in person before linking the requested browser. Requests expire in 15 minutes.</p>'+
    table(['Student / sign-in ID','Match code','Browser','Requested',''],data.requests.map(r=>[esc(userName(r.student))+'<br><small class="muted">'+esc(roster.find(x=>x.id===r.student)?.login)+'</small>','<b>'+esc(r.pairing)+'</b>',esc(r.browser),when(r.ts),btn('Register','register',r.student,'soft')]))+'</section>';
}

function studentAttPct(uid){
  let p=0,tot=0;
  for(const d of savedDates){
    const m=recordOn(d);
    for(const k of sessions){
      if(m.recorded[k].includes(uid)){tot++;if(m[k].includes(uid))p++;}
    }
  }
  return pct(p,tot);
}

function peoplePage(){
  return `<section class="panel"><div class="section-head"><h2>Student directory (${peopleOn(activeDate).length})</h2>
    <div class="buttons">${btn('Excel','attExcel','','excel','download')}${btn('CSV','attCsv','','soft','download')}${btn('Add student','add','','','plus')}</div></div>
    <div class="filter-bar">${textField('search','Search name or ID',search,'autocomplete="off" placeholder="Name or ID…"','search')}${groupSelect(filterTeam,true,'peopleTeam')}</div>
    <div id="directory">${directory()}</div></section>`;
}

function directory(){
  const list=peopleOn(activeDate).filter(p=>(!filterTeam||groupOn(p,activeDate)===filterTeam)&&(p.name+' '+p.personId+' '+p.login).toLowerCase().includes(search.toLowerCase())).sort(byNameId);
  return table(['Student','ID','Mobile','Team','Attendance','Device','Status','Actions'],list.map(p=>{
    const tm=groupOn(p,activeDate);
    return [
      `<div style="display:flex;align-items:center;gap:10px"><div class="avatar ${tm}">${initials(p.name)}</div><div><b>${esc(p.name)}</b><div class="muted">${esc(p.role)}</div></div></div>`,
      esc(p.personId||'Pending')+(p.login!==p.personId?'<br><small class="muted">'+esc(p.login)+'</small>':''),
      esc(p.mobile||'—'),
      `<span class="tag ${tm}">${groups[tm]}</span>`,
      `<b>${studentAttPct(p.id)}</b>`,
      p.bound?`<span class="tag green">Registered</span>`:`<span class="tag neutral">First scan</span>`,
      p.active?'<span class="tag green">Active</span>':'<span class="tag red">Disabled</span>',
      buttons(btn('Edit','edit',p.id,'ghost'),btn('Profile','person',p.id,'soft'),btn('Password','password',p.id,'ghost'),
        btn(p.active?'Disable':'Enable','access',p.id,'ghost'),p.bound?btn('Reset','reset',p.id,'ghost'):'',btn('Remove','remove',p.id,'danger'))
    ];
  }));
}

function dayRate(d,t){
  const people=t?members(d,t):peopleOn(d),m=recordOn(d);
  let p=0,r=0;
  for(const k of sessions){p+=people.filter(x=>m[k].includes(x.id)).length;r+=people.filter(x=>m.recorded[k].includes(x.id)).length;}
  return r?Math.round(100*p/r):null;
}

function dailyStats(t){
  const people=t?members(data.today,t):peopleOn(data.today),m=recordOn(data.today);
  const total=people.length;
  const counts=sessions.map(k=>people.filter(p=>m[k].includes(p.id)).length);
  const recordedByPeriod=sessions.map(k=>people.filter(p=>m.recorded[k].includes(p.id)).length);
  const present=people.filter(p=>sessions.some(k=>m[k].includes(p.id))).length;
  const absent=people.filter(p=>sessions.every(k=>m.recorded[k].includes(p.id)&&!m[k].includes(p.id))).length;
  const recorded=recordedByPeriod[0]+recordedByPeriod[1];
  const todayRate=pctNum(counts[0]+counts[1],recorded);
  const prevDays=[...savedDates].filter(d=>d<data.today).sort().reverse();
  const prevRate=prevDays.length?dayRate(prevDays[0],t):null;
  const trend=(recorded&&prevRate!=null)?`${todayRate-prevRate>=0?'+':''}${todayRate-prevRate}% vs ${prevDays[0]}`:'Today';
  const activeSes=k=>data.sessions.find(s=>s.day===data.today&&s.period===k&&(!t||s.team===t));
  const sesBadge=k=>{const s=activeSes(k);return s?(s.state==='active'?'<span class="tag green">Active</span>':'<span class="tag amber">Paused</span>'):'<span class="tag neutral">Not started</span>';};

  return `<div class="cards">
    ${kpiCard('Total students',total,'people','','Registered active')}
    ${kpiCard('Present today',present,'attendance','green',pct(present,total)+' of total')}
    ${kpiCard('Absent today',absent,'x','red',pct(absent,total)+' of total')}
    ${kpiCard('Attendance rate',pct(counts[0]+counts[1],recorded),'progress','blue',trend)}
  </div>
  <section class="panel">
    <div class="section-head"><h2>Attendance session overview · ${data.today}</h2><span class="muted">${total-present-absent} awaiting attendance</span></div>
    <div class="pair">
      <div><div class="flex" style="margin-bottom:4px"><span>Before-Break Attendance</span>${sesBadge('before')}</div>${progressBar('Recorded ('+recordedByPeriod[0]+' recorded)',counts[0],total)}</div>
      <div><div class="flex" style="margin-bottom:4px"><span>After-Break Attendance</span>${sesBadge('after')}</div>${progressBar('Recorded ('+recordedByPeriod[1]+' recorded)',counts[1],total,'green')}</div>
    </div>
  </section>`;
}

function teamCard(k){
  const people=members(data.today,k),m=recordOn(data.today);
  const total=people.length;
  const present=people.filter(p=>sessions.some(s=>m[s].includes(p.id))).length;
  const absent=people.filter(p=>sessions.every(s=>m.recorded[s].includes(p.id)&&!m[s].includes(p.id))).length;
  const tasks=data.tasks.filter(x=>x.team===k);
  const done=tasks.filter(x=>x.stage==='Completed').length;
  return `<div class="team-card ${k}">
    <div class="flex">
      <div style="display:flex;align-items:center;gap:10px"><div class="kpi-icon ${k==='art'?'':'blue'}">${ico(k,18)}</div><div><h3>${groups[k]}</h3><small class="muted">${total} registered students</small></div></div>
      ${btn('View team','nav',k,'soft')}
    </div>
    <div class="team-stats">
      <div class="team-stat"><small>Present</small><strong>${present}</strong></div>
      <div class="team-stat"><small>Absent</small><strong>${absent}</strong></div>
      <div class="team-stat"><small>Attendance</small><strong>${pct(present,total)}</strong></div>
    </div>
    ${progressBar(`Tasks (${done}/${tasks.length} completed)`,done,tasks.length,k==='fashion'?'blue':'')}
  </div>`;
}

function teamBars(){
  return '<section class="panel"><div class="section-head"><h2>Approved tasks by team</h2></div>'+Object.entries(data.stats).filter(([k])=>admin()||data.user.team===k).map(([k,[n,p]])=>progressBar(groups[k],p,n,k==='fashion'?'blue':'')).join('')+'</section>';
}

function dashboard(t){
  const tasks=data.tasks.filter(x=>!t||x.team===t);
  const n=s=>tasks.filter(x=>x.stage===s).length,done=n('Completed');
  const updates=tasks.flatMap(x=>x.history.map(w=>({...w,title:x.title}))).sort((a,b)=>b.id-a.id).slice(0,6);
  const quick=admin()&&!t?`<section class="panel"><div class="section-head"><h2>Quick actions</h2><div class="buttons">${btn('Start QR attendance','nav','qr','','qr')}${btn('View daily attendance','nav','attendance','soft','attendance')}${btn('Add new student','add','' ,'soft','plus')}${btn('Create new task','task',t,'soft','plus')}</div></div></section>`:'';
  return dailyStats(t)+quick+(!t?`<div class="pair">${teamCard('art')}${teamCard('fashion')}</div>`:'')+
    `<section class="panel"><div class="section-head"><h2>Tasks overview</h2>${admin()?btn('Create new task','task',t,'','plus'):''}</div>
    <div class="cards">${kpiCard('Total tasks',tasks.length,'tasks')}${kpiCard('In progress',n('In Progress'),'clock','blue')}${kpiCard('Under review',n('Under Review'),'alert','amber')}${kpiCard('Completed',done,'check','green',pct(done,tasks.length)+' approved')}</div>
    ${t?progressBar(groups[t],done,tasks.length,t==='fashion'?'blue':''):''}</section>`+
    `<div class="pair"><section class="panel"><div class="section-head"><h2>Deadlines & alerts</h2>${!t&&data.alerts.length?btn(data.alerts.length+' security alerts','nav','settings','danger'):''}</div>
    ${table(['Task','Team','Due','Status'],tasks.filter(x=>x.stage!=='Completed').slice(0,8).map(x=>[btn(x.title,'inspect',x.id,'ghost'),`<span class="tag ${x.team}">${groups[x.team]}</span>`,x.deadline,isLate(x)?'<span class="tag red">Overdue</span>':`<span class="tag ${esc(x.stage)}">${esc(x.stage)}</span>`]))}</section>
    <section class="panel"><div class="section-head"><h2>Recent activity</h2></div>
    ${table(['Task','Author','Update','Time'],updates.map(w=>[esc(w.title),esc(w.author),`<span class="tag ${esc(w.status)}">${esc(w.status)}</span>`,when(w.ts)]))}</section></div>`;
}

function stopCamera(){stream?.getTracks().forEach(t=>t.stop());stream=null;}

function scanPage(){
  $('content').innerHTML=`<section class="panel" style="max-width:540px;margin:0 auto">
    <div class="section-head"><h2>${esc(data.user.name)}</h2><span class="tag ${data.user.team}">${groups[data.user.team]}</span></div>
    <div id="scanPrompt">
      <p class="muted" style="margin-bottom:12px">${esc(roster[0]?.personId||data.user.login)} · Point your camera at the projected QR code or allow camera access when prompted.</p>
      <label class="row" style="display:flex;align-items:center;gap:8px;margin-bottom:12px"><input id="loc" type="checkbox"> Share approximate location for this check-in</label>
    </div>
    <video muted playsinline id="video" hidden></video>
    <div id="result" role="status"></div>
    <div id="scanControls" style="margin-top:12px">${btn('Open camera','camera','','','scan')}</div></section>`;
  if(token) verify(token);
}

async function verify(code){
  stopCamera();$('video').hidden=true;$('scanControls').hidden=true;
  if($('scanPrompt'))$('scanPrompt').hidden=true;
  const result=$('result');
  token='';history.replaceState({},'',location.pathname);
  result.innerHTML='<p class="muted">Verifying attendance…</p>';
  const payload=scanIntent?{ticket:scanIntent.ticket}:{token:code};
  scanIntent=null;
  if($('loc')?.checked&&navigator.geolocation){
    await new Promise(resolve=>navigator.geolocation.getCurrentPosition(p=>{
      payload.lat=+p.coords.latitude.toFixed(3);payload.lng=+p.coords.longitude.toFixed(3);resolve()
    },()=>resolve(),{timeout:4000,maximumAge:30000}));
  }
  try{
    const r=await api('check',payload);
    result.innerHTML=`<div class="success-banner" style="padding:18px;font-size:15px">✓ Your attendance is marked!<br><small>${groups[r.team]} · ${r.day} · ${esc(sessionLabel(r))} · ${when(r.ts)}</small></div>
      <div class="buttons" style="margin-top:12px">${btn('My attendance','nav','profile','soft')}</div>`;
    notify('Your attendance is marked! ('+groups[r.team]+' · '+sessionLabel(r)+')');
    await refresh(true);
  }catch(e){
    result.innerHTML=`<div class="warning" style="padding:18px;font-size:15px">${esc(e.message)}</div>
      <div class="buttons" style="margin-top:12px">${btn('My attendance','nav','profile','soft')}</div>`;
    notify(e.message,true);
    if($('scanControls'))$('scanControls').hidden=e.status===409;
  }
}

async function camera(){
  if(!navigator.mediaDevices?.getUserMedia)throw Error('Use HTTPS or open the code with your phone camera.');
  const v=$('video');stopCamera();
  const source=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
  if(!v.isConnected){source.getTracks().forEach(t=>t.stop());return}
  stream=source;v.srcObject=stream;v.hidden=false;await v.play();
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
  function read(){
    if(stream!==source)return;
    if(v.videoWidth){
      canvas.width=Math.min(900,v.videoWidth);canvas.height=Math.round(canvas.width*v.videoHeight/v.videoWidth);
      ctx.drawImage(v,0,0,canvas.width,canvas.height);
      const qr=jsQR(ctx.getImageData(0,0,canvas.width,canvas.height).data,canvas.width,canvas.height);
      if(qr){
        try{
          const url=new URL(qr.data);
          if(url.origin===location.origin&&url.hash.startsWith('#check='))return verify(url.hash.slice(7));
        }catch{}
        $('result').innerHTML='<div class="warning">Use the QR code from this attendance server.</div>';
      }
    }
    setTimeout(read,190);
  }
  read();
}

function startQR(){
  form('Start QR attendance',`<p class="muted">Date: <b>${data.today}</b> (Today)</p>`+groupSelect(group)+
    textField('name','Session name','','placeholder="Enter any session name" maxlength="80" required')+
    '<p class="muted">The QR code automatically refreshes every 3 seconds. Students who scan in time keep their authorized session to finish submitting.</p>',
    async v=>{sid=(await api('session',{...v,day:data.today,action:'start'})).id;group=v.team;activeDate=dateInput.value=data.today;loadDayLabel()},'Start session');
}

let mobileCheck={instance:null,ok:false,next:0,busy:false};
async function verifyMobile(){
  if(view!=='qr'||!data?.mobileUrl||data.local||document.hidden)return;
  if(mobileCheck.instance!==data.instance)mobileCheck={instance:data.instance,ok:false,next:0,busy:false};
  const check=mobileCheck;
  if(check.busy||Date.now()<check.next)return;
  check.busy=true;
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),6000);
  try{
    const r=await fetch(data.mobileUrl+'/phone-health?t='+Date.now(),{credentials:'omit',cache:'no-store',redirect:'error',signal:controller.signal});
    check.ok=r.ok&&(await r.json()).instance===check.instance;
  }catch{check.ok=false}
  finally{
    clearTimeout(timeout);
    check.next=Date.now()+(check.ok?10000:3000);
    check.busy=false;
    if(view==='qr'&&check===mobileCheck)tick();
  }
}

function qrPage(poll){
  const list=data.sessions.filter(x=>x.day===data.today);
  const s=list.find(x=>x.id===sid)||list[0];
  const hist=data.sessionHistory||[];
  const key=JSON.stringify(list.map(x=>[x.id,x.generation,x.state]))+s?.id+'|'+hist.length;
  if(!poll||!$('board')||$('board').dataset.key!==key){
    qrKey='';
    $('content').innerHTML=`<section id="board" class="panel">
      <div class="section-head"><h2>QR Attendance Control Center · ${data.today}</h2>${btn('Start session','start','','','plus')}</div>
      <div class="buttons" style="margin-bottom:14px">${list.map(x=>btn(groups[x.team]+' · '+sessionLabel(x),'showSession',x.id,s.id===x.id?'':'soft')).join('')}</div>
      ${s?`<div class="qr-grid">
        <div id="project">
          <div class="flex" style="margin-bottom:10px"><span class="tag ${s.team}">${groups[s.team]} · ${esc(sessionLabel(s))}</span><span class="tag ${s.state==='active'?'green':'amber'}">${esc(s.state)}</span></div>
          <div id="phoneStatusWrap"></div>
          <img id="qrImage" alt="Attendance QR code">
          <p id="clock" class="num" style="font-weight:600;margin:8px 0 14px"></p>
          <div class="buttons" style="justify-content:center">
            ${s.state==='active'?btn('Refresh QR','refreshQR','','ghost','refresh'):''}
            ${s.state==='active'?btn('Project QR','project','','soft'):''}
            ${btn(s.state==='active'?'Pause':'Resume','control',s.state==='active'?'pause':'resume','ghost')}
            ${btn('End session','control','stop','danger')}
          </div>
        </div>
        <div>
          <div id="qrRequests"></div>
          <div class="filter-bar" style="margin-bottom:6px">${textField('qrSearch','Filter live roster',qrSearch,'placeholder="Search student…" autocomplete="off"','search')}</div>
          <div id="liveRows"></div>
        </div>
      </div>`:'<p class="empty">No open QR session for today. Click Start session to begin.</p>'}
      ${data.local?'<p class="warning" style="margin-top:14px">Local testing only. Connect a reachable HTTPS address before using phones.</p>':''}
    </section>
    <section class="panel"><div class="section-head"><h2>Saved QR session history</h2><span class="muted">${hist.length} sessions</span></div>
      ${table(['Date','Team','Session','Scanned','Status'],hist.map(h=>{
        const st=h.state==='stopped'?'Stopped':h.deadline<=Math.floor(Date.now()/1000+offset)?'Expired':h.state;
        const tagCls=st==='active'?'green':st==='paused'?'amber':'neutral';
        return [h.day,`<span class="tag ${h.team}">${groups[h.team]}</span>`,esc(sessionLabel(h)),`<b>${h.scanned}</b>`,`<span class="tag ${tagCls}">${esc(st)}</span>`];
      }))}</section>`;
    $('board').dataset.key=key;
    if(!data.local&&$('phoneStatusWrap')){
      const message=document.createElement('p');
      message.id='phoneStatus';
      message.setAttribute('role','status');
      $('phoneStatusWrap').append(message);
    }
  }
  if(!s)return tick();
  const reqHtml=deviceRequests();
  if($('qrRequests').innerHTML!==reqHtml)$('qrRequests').innerHTML=reqHtml;
  sid=s.id;
  const listP=members(s.day,s.team).sort(byNameId),m=recordOn(s.day);
  const scannedIds=s.name?new Set((data.scans||[]).filter(x=>x.session_id===s.id&&x.result==='Present').map(x=>x.user_id)):null;
  const hasAnyPresent=scannedIds?scannedIds.size>0:false;
  const isIn=p=>scannedIds?scannedIds.has(p.id):m[s.period].includes(p.id);
  const statusOf=p=>scannedIds?(scannedIds.has(p.id)?'Present':hasAnyPresent?'Absent':'Unrecorded'):markOf(m,s.period,p.id);
  const count=listP.filter(isIn).length;
  const filtered=listP.filter(p=>(p.name+' '+p.personId).toLowerCase().includes(qrSearch.toLowerCase()));
  const liveHtml=progressBar('Live attendance ('+count+' scanned)',count,listP.length,s.team==='fashion'?'blue':'green')+
    table(['Student','ID','Status'],filtered.map(p=>[esc(p.name),esc(p.personId),badge(statusOf(p))]));
  if($('liveRows').dataset.html!==liveHtml){
    preserveScroll(()=>{$('liveRows').innerHTML=liveHtml;});
    $('liveRows').dataset.html=liveHtml;
  }
  tick();
}

function tick(){
  if(view!=='qr')return;
  verifyMobile();
  const ready=data.local||(mobileCheck.ok&&Date.now()<mobileCheck.next+6500);
  if($('phoneStatus')){
    $('phoneStatus').className=ready?'success-banner':'warning';
    $('phoneStatus').textContent=ready?'Student portal reachable · '+data.mobileUrl:
      mobileCheck.next?'Student portal unreachable. Retrying automatically. Wait before scanning.':'Checking the student portal…';
  }
  if(!$('qrImage'))return;
  if(!ready){
    $('qrImage').hidden=true;
    $('clock').textContent='QR display paused. Waiting for student portal…';
    qrKey='';
    return;
  }
  const s=data.sessions.find(x=>x.id===sid),t=Math.floor(Date.now()/1000+offset);
  const img=$('qrImage');
  if(!s||s.deadline<=t||s.state!=='active'){img.hidden=true;$('clock').textContent=s?.state==='paused'?'Session paused':'Session closed';return}
  const ttl=s.ttl||3;
  const key=s.id+'-'+s.generation+'-'+Math.floor(t/ttl);
  if(qrKey!==key){
    qrKey=key;
    const url='/api/qr/'+sid+'?v='+key;
    const next=new Image();
    next.onload=()=>{if(qrKey===key){img.src=url;img.hidden=false;}};
    next.onerror=()=>{if(qrKey===key)qrKey='';};
    next.src=url;
  }
  const rem=ttl-(t%ttl);
  $('clock').textContent=`New QR in ${rem}s · Auto-rotates every ${ttl}s`;
}

const markOf=(m,k,id)=>m[k].includes(id)?'Present':m.recorded[k].includes(id)?'Absent':'Unrecorded';
const badge=v=>'<span class="tag '+(v==='Present'||v==='Completed'?'green':v==='Absent'?'red':'amber')+'">'+esc(v)+'</span>';
function personSelect(id,key){return options(key,'Student',[['','All students'],...roster.map(p=>[p.id,p.name+' · '+p.personId])],id);}

function dayCustomSessions(d,t){
  return (data?.daySessions||[]).filter(s=>s.name&&(!d||s.day===d)&&(!t||s.team===t));
}
function sessionMarkMap(){
  const map=new Map();
  for(const m of (data?.sessionMarks||[])){
    map.set(m.session_id+':'+m.student,m.present?1:0);
  }
  return map;
}
function dailyCustomPage(custom){
  const list=members(activeDate,group).sort(byNameId);
  const selected=dailySession&&custom.some(s=>String(s.id)===String(dailySession))?custom.filter(s=>String(s.id)===String(dailySession)):custom;
  const sm=sessionMarkMap();
  const teamTabs=`<div class="buttons" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:14px;background:var(--bg);padding:4px;border-radius:12px;border:1px solid var(--line)">
    ${Object.entries(groups).map(([k,label])=>`<button type="button" class="${group===k?'':'ghost'}" style="border:0" data-action="dailyTeam" data-value="${k}">${label} <span class="tag neutral" style="margin-left:4px">${members(activeDate,k).length}</span></button>`).join('')}
  </div>`;
  const sessionBar=custom.length>1?`<div class="filter-bar" style="margin-bottom:12px">
    <label>Session<select name="dailySession">
      <option value="" ${!dailySession?'selected':''}>All sessions (${custom.length})</option>
      ${custom.map(s=>`<option value="${s.id}" ${String(dailySession)===String(s.id)?'selected':''}>${esc(s.name)}</option>`).join('')}
    </select></label>
  </div>`:'';
  const counters=selected.map(s=>{
    const present=list.filter(p=>sm.get(s.id+':'+p.id)===1).length;
    return `<div class="kpi"><div class="muted" style="font-size:12px;font-weight:600">${esc(s.name)}</div><div style="font-size:20px;font-weight:800;margin-top:2px"><span style="color:var(--brand)">${present}</span> <span class="muted" style="font-size:13px;font-weight:500">of ${list.length} present</span></div></div>`;
  }).join('');
  const headCols=selected.map(s=>{
    const allIn=list.length>0&&list.every(p=>sm.get(s.id+':'+p.id)===1);
    return `<th scope="col" style="text-align:center">${esc(s.name)} <button type="button" class="link-btn" style="font-size:11px;margin-left:4px" data-action="smarkAll" data-value="${s.id}:${allIn?0:1}">${allIn?'Clear':'Mark all'}</button></th>`;
  }).join('');
  const bodyRows=list.map((p,i)=>{
    const checks=selected.map(s=>{
      const checked=sm.get(s.id+':'+p.id)===1;
      return `<td style="text-align:center"><input type="checkbox" ${checked?'checked':''} data-action="smark" data-value="${s.id}:${p.id}:${checked?0:1}" aria-label="${esc(p.name)} - ${esc(s.name)}"></td>`;
    }).join('');
    return `<tr><td>${i+1}</td><td><div style="display:flex;align-items:center;gap:10px"><div class="avatar ${group}">${initials(p.name)}</div><div><b>${esc(p.name)}</b><div class="muted" style="font-size:12px">ID: ${esc(p.personId)} · ${btn('Edit info','edit',p.id,'ghost')}</div></div></div></td>${checks}<td style="text-align:center">${btn('Remove','remove',p.id,'danger')}</td></tr>`;
  }).join('');
  return `<section class="panel">${teamTabs}
    ${sessionBar}
    <div class="section-head" style="margin-bottom:12px"><div style="display:flex;flex-wrap:wrap;gap:14px">${counters}</div>${btn('Add name','add','','','plus')}</div>
    <div class="scroll"><table class="data"><thead><tr><th>No.</th><th>Name</th>${headCols}<th style="text-align:center">Remove</th></tr></thead><tbody>${bodyRows||'<tr><td colspan="'+(selected.length+3)+'" class="empty">No students in this team.</td></tr>'}</tbody></table></div>
  </section>`;
}

function customExportData(onlyDate=''){
  const allCustom=(data?.daySessions||[]).filter(s=>s.name&&(!onlyDate?(!filterMonth||s.day.startsWith(filterMonth)):s.day===onlyDate)&&(!filterTeam||s.team===filterTeam));
  if(!allCustom.length)return null;
  const sm=sessionMarkMap();
  const activeWithPresent=new Set((data?.sessionMarks||[]).filter(m=>m.present===1).map(m=>m.session_id));
  const names=[...new Set(allCustom.map(s=>s.name))];
  const headers=['Date','No.','Name','ID','Mobile number','Group',...names];
  const rows=[];
  const dates=[...new Set(allCustom.map(s=>s.day))].sort().reverse();
  const fmt=d=>{const [y,m,day]=d.split('-');return day+'-'+m+'-'+y;};
  let totalPresent=0,totalAbsent=0,totalStudents=0;
  const sessPres=names.map(()=>0),sessAbs=names.map(()=>0);
  for(const d of dates){
    for(const k of Object.keys(groups)){
      if(filterTeam&&filterTeam!==k)continue;
      const daySes=allCustom.filter(s=>s.day===d&&s.team===k);
      if(!daySes.length)continue;
      const people=members(d,k).filter(p=>!filterPerson||p.id===+filterPerson).sort(byNameId);
      if(!people.length)continue;
      totalStudents+=people.length;
      const tot=names.map(()=>0),taken=names.map(()=>0);
      people.forEach((p,i)=>{
        const vals=names.map((nm,j)=>{
          const matching=daySes.filter(s=>s.name===nm);
          if(!matching.length)return '—';
          const marks=matching.map(s=>sm.get(s.id+':'+p.id));
          if(marks.some(v=>v===1)){tot[j]++;taken[j]++;sessPres[j]++;totalPresent++;return 'Present';}
          if(marks.some(v=>v===0)||matching.some(s=>activeWithPresent.has(s.id))){taken[j]++;sessAbs[j]++;totalAbsent++;return 'Absent';}
          return 'Unrecorded';
        });
        rows.push([fmt(d),i+1,p.name,p.personId,p.mobile||'',groups[k],...vals]);
      });
      rows.push([fmt(d),'','Total present','','',groups[k],...tot.map((v,j)=>taken[j]?`${v} of ${people.length} (${Math.round(100*v/taken[j])}%)`:'—')]);
    }
  }
  const sessionStats=names.map((nm,j)=>{
    const t=sessPres[j]+sessAbs[j];
    return {name:nm,present:sessPres[j],absent:sessAbs[j],total:t,pct:t?Math.round(100*sessPres[j]/t)+'%':'—'};
  });
  const overallTot=totalPresent+totalAbsent;
  const periodLabel=onlyDate?fmt(onlyDate):(filterMonth?new Date(filterMonth+'-01T00:00:00').toLocaleDateString('en-GB',{month:'long',year:'numeric'}):'All dates');
  const teamLabel=filterTeam?groups[filterTeam]:'Art & Craft & Fashion Show';
  return {
    headers,
    rows,
    names,
    rawDates:dates,
    meta:{
      periodLabel,
      teamLabel,
      totalStudents,
      totalSessions:names.length,
      totalPresent,
      totalAbsent,
      sessionStats,
      overallPct:overallTot?Math.round(100*totalPresent/overallTot)+'%':'—'
    }
  };
}

async function sessionExcelBuffer(title,exp){
  const wb=new ExcelJS.Workbook();
  wb.creator='Rollcall';
  wb.created=new Date();
  const ws=wb.addWorksheet('Attendance',{
    views:[{state:'frozen',xSplit:3,ySplit:5}],
    pageSetup:{orientation:'landscape',paperSize:9,fitToPage:true,fitToWidth:1,fitToHeight:0,margins:{left:0.3,right:0.3,top:0.4,bottom:0.4,header:0.2,footer:0.2}}
  });
  const colCount=exp.headers.length;
  const lastCol=colCount;
  const thinBorder={top:{style:'thin',color:{argb:'FFE2E0F0'}},left:{style:'thin',color:{argb:'FFE2E0F0'}},bottom:{style:'thin',color:{argb:'FFE2E0F0'}},right:{style:'thin',color:{argb:'FFE2E0F0'}}};
  const totalBorder={top:{style:'medium',color:{argb:'FF4C3A99'}},left:{style:'thin',color:{argb:'FFD1C9F5'}},bottom:{style:'medium',color:{argb:'FF4C3A99'}},right:{style:'thin',color:{argb:'FFD1C9F5'}}};

  // Row 1: Dark indigo banner title
  const r1=ws.addRow([title||'Participant attendance']);
  ws.mergeCells(1,1,1,lastCol);
  r1.height=36;
  const c1=ws.getCell(1,1);
  c1.font={name:'Calibri',bold:true,size:16,color:{argb:'FFFFFFFF'}};
  c1.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF1E1B4B'}};
  c1.alignment={vertical:'middle',horizontal:'left',indent:1};

  // Row 2: Subtitle bar (period / team / session count / exported date)
  const m=exp.meta||{};
  const subtitle=`${m.periodLabel||''}   •   ${m.teamLabel||'All teams'}   •   ${m.totalSessions??exp.names.length} session(s)   •   Exported ${new Date().toLocaleDateString('en-GB')}`;
  const r2=ws.addRow([subtitle]);
  ws.mergeCells(2,1,2,lastCol);
  r2.height=22;
  const c2=ws.getCell(2,1);
  c2.font={name:'Calibri',bold:true,size:10,color:{argb:'FF4338CA'}};
  c2.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFF1EEFF'}};
  c2.alignment={vertical:'middle',horizontal:'left',indent:1};

  // Row 3: KPI summary strip + per-session Present / Absent / % directly above each session column
  const r3=ws.addRow([]);
  r3.height=28;
  for(let col=1;col<=lastCol;col++){
    const cell=r3.getCell(col);
    cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFFAF9FF'}};
    cell.border={top:{style:'thin',color:{argb:'FFE2E0F0'}},bottom:{style:'thin',color:{argb:'FFE2E0F0'}},left:{style:'thin',color:{argb:'FFE2E0F0'}},right:{style:'thin',color:{argb:'FFE2E0F0'}}};
  }
  const sBlocks=[
    {c:1,w:3,txt:`Students: ${m.totalStudents??'—'}`,fg:'FF1E1B4B'},
    {c:4,w:3,txt:`Sessions: ${m.totalSessions??exp.names.length}`,fg:'FF4338CA'}
  ];
  for(const b of sBlocks){
    if(b.c>lastCol)continue;
    const endC=Math.min(lastCol,b.c+b.w-1);
    if(endC>b.c)ws.mergeCells(3,b.c,3,endC);
    const cell=ws.getCell(3,b.c);
    cell.value=b.txt;
    cell.font={name:'Calibri',bold:true,size:10,color:{argb:b.fg}};
    cell.alignment={vertical:'middle',horizontal:'left',indent:1};
  }
  const sStats=m.sessionStats||[];
  const sessionPalette=['FF4338CA','FF0F766E','FF7E22CE','FF1D4ED8','FF15803D','FFBE123C','FFB45309','FF0E7490'];
  const baseEnd=6;
  const sessEnd=baseEnd+exp.names.length;
  sStats.forEach((st,j)=>{
    const col=baseEnd+1+j;
    const cell=ws.getCell(3,col);
    cell.value=st.total?`P: ${st.present} | A: ${st.absent} | ${st.pct}`:'—';
    cell.font={name:'Calibri',bold:true,size:9.5,color:{argb:sessionPalette[j%sessionPalette.length]}};
    cell.alignment={vertical:'middle',horizontal:'center',wrapText:true};
    cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFF1EEFF'}};
  });

  // Row 4: Thin visual spacer
  const r4=ws.addRow([]);
  r4.height=8;

  // Row 5: Coloured column headers (unique harmonious tint per session!)
  const hr=ws.addRow(exp.headers);
  hr.height=28;
  hr.eachCell({includeEmpty:true},(cell,colNum)=>{
    let bg='FF4C3A99';
    if(colNum>baseEnd&&colNum<=sessEnd){
      bg=sessionPalette[(colNum-baseEnd-1)%sessionPalette.length];
    }else if(colNum>sessEnd){
      bg='FF1E293B';
    }
    cell.font={name:'Calibri',bold:true,size:10,color:{argb:'FFFFFFFF'}};
    cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:bg}};
    cell.alignment={vertical:'middle',horizontal:colNum===3?'left':'center',wrapText:true};
    cell.border={top:{style:'thin',color:{argb:bg}},left:{style:'thin',color:{argb:'FFFFFFFF'}},bottom:{style:'medium',color:{argb:'FF1E1B4B'}},right:{style:'thin',color:{argb:'FFFFFFFF'}}};
  });

  // Enable Excel AutoFilter on header row
  ws.autoFilter={from:{row:5,column:1},to:{row:5,column:lastCol}};

  // Data rows + summary total rows
  exp.rows.forEach((r,idx)=>{
    const isTotal=!r[1];
    const row=ws.addRow(r);
    row.height=isTotal?24:21;
    const zebra=idx%2===0?'FFFFFFFF':'FFF8F7FC';
    row.eachCell({includeEmpty:true},(cell,colNum)=>{
      const val=String(r[colNum-1]??'');
      if(isTotal){
        cell.font={name:'Calibri',bold:true,size:10,color:{argb:'FF1E1B4B'}};
        cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFEDE9FE'}};
        cell.border=totalBorder;
        cell.alignment={vertical:'middle',horizontal:colNum===3?'left':'center'};
        return;
      }
      cell.border=thinBorder;
      cell.font={name:'Calibri',bold:colNum===3,size:10,color:{argb:'FF1F1E33'}};
      cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:colNum===6?'FFEDE9FE':zebra}};
      cell.alignment={vertical:'middle',horizontal:colNum===3?'left':'center'};

      if(colNum===6){
        cell.font={name:'Calibri',bold:true,size:9.5,color:{argb:val==='Art & Craft'?'FF5B21B6':'FF1D4ED8'}};
        cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:val==='Art & Craft'?'FFF3E8FF':'FFE0F2FE'}};
      }else if(colNum>baseEnd&&colNum<=sessEnd){
        if(val==='Present'){
          cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFD1FAE5'}};
          cell.font={name:'Calibri',bold:true,size:10,color:{argb:'FF065F46'}};
        }else if(val==='Absent'){
          cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFFEE2E2'}};
          cell.font={name:'Calibri',bold:true,size:10,color:{argb:'FF991B1B'}};
        }else if(val==='Unrecorded'){
          cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFFEF3C7'}};
          cell.font={name:'Calibri',bold:false,size:9.5,color:{argb:'FF92400E'}};
        }else{
          cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFF3F4F6'}};
          cell.font={name:'Calibri',size:9.5,color:{argb:'FF6B7280'}};
        }
      }
    });
  });

  // Auto-fit column widths with generous padding
  ws.columns.forEach((col,i)=>{
    const headerLen=String(exp.headers[i]||'').length;
    let maxLen=headerLen;
    for(const r of exp.rows){
      const l=String(r[i]??'').length;
      if(l>maxLen)maxLen=l;
    }
    const minW=i===0?13:i===1?6:i===2?22:i===3?14:i===4?15:i===5?15:i>sessEnd?10:15;
    col.width=Math.min(34,Math.max(minW,maxLen+3));
  });

  return wb.xlsx.writeBuffer();
}

function sessionCsvText(exp){
  const q=v=>{const s=String(v??'');return /[",\n\r]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;};
  return [exp.headers,...exp.rows].map(r=>r.map(q).join(',')).join('\r\n');
}

function attRows(){
  const rows=[];
  for(const d of [...new Set([...savedDates,activeDate])].sort().reverse()){
    if(filterMonth&&!d.startsWith(filterMonth))continue;
    for(const k of Object.keys(groups)){
      if(filterTeam&&filterTeam!==k)continue;
      const people=members(d,k).filter(p=>!filterPerson||p.id===+filterPerson).sort(byNameId);
      if(!people.length)continue;
      const m=recordOn(d),tot=[0,0],taken=[0,0];
      people.forEach((p,i)=>rows.push([d,i+1,p.name,p.personId,p.mobile,groups[k],...sessions.map((key,j)=>{
        const v=markOf(m,key,p.id);
        if(v==='Present')tot[j]++;
        if(v!=='Unrecorded')taken[j]++;
        return v;
      })]));
      rows.push([d,'','Total present','','',groups[k],...tot.map((v,j)=>taken[j]?v+' of '+people.length:'Unrecorded')]);
    }
  }
  return rows;
}

function trendSvg(days){
  if(!days.length)return '<p class="empty">No recorded dates yet.</p>';
  const w=560,h=170,pad=28,bw=Math.min(34,Math.floor((w-pad*2)/days.length)-8);
  const bars=days.map((d,i)=>{
    const r=dayRate(d,'')??0;
    const x=pad+i*((w-pad*2)/days.length)+4;
    const bh=Math.round((h-50)*(r/100));
    const y=h-28-bh;
    return `<g><rect x="${x}" y="${y}" width="${Math.max(12,bw)}" height="${bh}" rx="5" fill="#6C4AE4" opacity="0.88"><title>${d}: ${r}%</title></rect>
      <text x="${x+Math.max(12,bw)/2}" y="${y-5}" text-anchor="middle" font-size="10" fill="#202033" font-weight="700">${r}%</text>
      <text x="${x+Math.max(12,bw)/2}" y="${h-10}" text-anchor="middle" font-size="10" fill="#85849A">${d.slice(5)}</text></g>`;
  }).join('');
  return `<svg viewBox="0 0 ${w} ${h}" class="svg-chart"><line x1="${pad}" y1="${h-28}" x2="${w-pad}" y2="${h-28}" stroke="#E7E6F2"/>${bars}</svg>`;
}

function attendanceReport(historyMode=false){
  const exp=customExportData();
  const cellBg=v=>v==='Present'?'background:#DCFCE7;color:#166534;font-weight:700':v==='Absent'?'background:#FEE2E2;color:#991B1B;font-weight:700':v==='Unrecorded'?'background:#FEF9C3;color:#854D0E;font-weight:600':'color:var(--muted)';
  const fmtDate=d=>{const [y,m,day]=d.split('-');return day+'-'+m+'-'+y;};
  if(exp){
    const rawFromFmt=s=>{const [day,m,y]=s.split('-');return y+'-'+m+'-'+day;};
    const dataRows=exp.rows.filter(r=>r[1]);
    const m=exp.meta||{};
    const rate=m.overallPct||'—';
    const valsCount=(m.totalPresent||0)+(m.totalAbsent||0);
    const byDate=new Map();
    for(const r of exp.rows){
      if(!byDate.has(r[0]))byDate.set(r[0],[]);
      byDate.get(r[0]).push(r);
    }
    const sortedDates=[...exp.rawDates].sort().reverse();
    const sessEnd=6+exp.names.length;
    const cards=sortedDates.map(rawD=>{
      const dispD=fmtDate(rawD);
      const dRows=byDate.get(dispD)||[];
      const presentCols=exp.names.filter((_,j)=>dRows.some(r=>r[1]&&r[6+j]!=='—'));
      const headers=['DATE','NO.','NAME','ID','MOBILE NUMBER','GROUP',...presentCols];
      const idxList=presentCols.map(nm=>exp.names.indexOf(nm));
      const trs=dRows.filter(r=>r[1]).map(r=>`<tr><td style="white-space:nowrap">${r[0]}</td><td>${r[1]}</td><td><b>${esc(r[2])}</b></td><td>${esc(r[3])}</td><td>${esc(r[4]||'')}</td><td>${esc(r[5])}</td>${idxList.map(idx=>`<td style="text-align:center;${cellBg(r[6+idx])}">${esc(r[6+idx])}</td>`).join('')}</tr>`).join('');
      const totRows=dRows.filter(r=>!r[1]).map(r=>`<tr style="background:#EDE9FE;font-weight:700"><td colspan="5">${esc(r[2])} (${esc(r[5])})</td><td>${r[0]}</td>${idxList.map(idx=>`<td style="text-align:center">${esc(r[6+idx])}</td>`).join('')}</tr>`).join('');
      return `<details open style="border:1px solid var(--line);border-radius:12px;margin-top:14px;overflow:hidden">
        <summary style="display:flex;align-items:center;justify-content:space-between;padding:12px 16px;background:var(--bg);cursor:pointer;list-style:none">
          <span style="font-weight:700;color:var(--brand)">▾ ${dispD}</span>
          <span class="buttons">${btn('Excel','attExcelDate',rawD,'excel','download')}${btn('CSV','attCsvDate',rawD,'soft','download')}</span>
        </summary>
        <div class="scroll"><table class="data" style="margin:0;border-collapse:collapse"><thead><tr>${headers.map(h=>`<th style="text-align:${h==='NAME'?'left':'center'};white-space:nowrap">${esc(h)}</th>`).join('')}</tr></thead><tbody>${trs}${totRows}</tbody></table></div>
      </details>`;
    }).join('');
    return `<section class="panel"><div class="section-head"><div><h2>${historyMode?'All records':'Attendance report (session-wise)'}</h2><p class="muted" style="margin-top:2px">Organized by Date → Month → Year · <b>${rate}</b> present across ${valsCount} recorded marks · ${exp.names.length} session(s)</p></div>
      <div class="buttons">${btn('Excel - All dates','attExcel','','excel','download')}${btn('CSV - All dates','attCsv','','soft','download')}</div></div>
      <div class="filter-bar">${textField('month','Month (YYYY-MM)',filterMonth,'','month')}${groupSelect(filterTeam,true,'filterTeam')}${personSelect(filterPerson,'filterPerson')}${btn('Clear','clear','','ghost')}</div>
      ${cards||'<p class="empty">No attendance sessions found for this month.</p>'}</section>`;
  }
  const rows=attRows().filter(r=>r[1]);
  const vals=rows.flatMap(r=>r.slice(6)).filter(s=>s!=='Unrecorded');
  const rate=pct(vals.filter(x=>x==='Present').length,vals.length);
  const recent=[...savedDates].filter(d=>!filterMonth||d.startsWith(filterMonth)).sort().slice(-10);
  const charts=view==='reports'?`<div class="chart-grid">
    <section class="panel"><div class="section-head"><h2>Attendance trend (last ${recent.length} days)</h2></div>${trendSvg(recent)}</section>
    <section class="panel"><div class="section-head"><h2>Team & break comparison</h2></div>
      ${progressBar('Art & Craft',dayRate(activeDate,'art')??0,100)}
      ${progressBar('Fashion Show',dayRate(activeDate,'fashion')??0,100,'blue')}
      ${progressBar('Before break (all)',rows.filter(r=>r[6]==='Present').length,rows.filter(r=>r[6]!=='Unrecorded').length)}
      ${progressBar('After break (all)',rows.filter(r=>r[7]==='Present').length,rows.filter(r=>r[7]!=='Unrecorded').length,'green')}
    </section></div>`:'';
  const fallbackCards=historyMode?[...new Set(rows.map(r=>r[0]))].sort().reverse().map(d=>{
    const dRows=rows.filter(r=>r[0]===d);
    const trs=dRows.map(r=>`<tr><td style="white-space:nowrap">${fmtDate(r[0])}</td><td>${r[1]}</td><td><b>${esc(r[2])}</b></td><td>${esc(r[3])}</td><td>${esc(r[4]||'')}</td><td>${esc(r[5])}</td><td style="text-align:center;${cellBg(r[6])}">${esc(r[6])}</td><td style="text-align:center;${cellBg(r[7])}">${esc(r[7])}</td></tr>`).join('');
    return `<details open style="border:1px solid var(--line);border-radius:12px;margin-top:14px;overflow:hidden">
      <summary style="display:flex;align-items:center;justify-content:space-between;padding:12px 16px;background:var(--bg);cursor:pointer;list-style:none">
        <span style="font-weight:700;color:var(--brand)">▾ ${fmtDate(d)}</span>
        <span class="buttons">${btn('Excel','attExcelDate',d,'excel','download')}${btn('CSV','attCsvDate',d,'soft','download')}</span>
      </summary>
      <div class="scroll"><table class="data" style="margin:0"><thead><tr><th>DATE</th><th>NO.</th><th>NAME</th><th>ID</th><th>MOBILE NUMBER</th><th>GROUP</th><th>BEFORE BREAK</th><th>AFTER BREAK</th></tr></thead><tbody>${trs}</tbody></table></div>
    </details>`;
  }).join(''):'';
  return charts+`<section class="panel"><div class="section-head"><div><h2>${historyMode?'All records':'Attendance report'}</h2><p class="muted" style="margin-top:2px"><b>${rate}</b> present across ${vals.length} recorded periods</p></div>
    <div class="buttons">${btn('Excel - All dates','attExcel','','excel','download')}${btn('CSV - All dates','attCsv','','soft','download')}</div></div>
    <div class="filter-bar">${textField('month','Month (YYYY-MM)',filterMonth,'','month')}${groupSelect(filterTeam,true,'filterTeam')}${personSelect(filterPerson,'filterPerson')}${btn('Clear','clear','','ghost')}</div>
    ${historyMode?(fallbackCards||'<p class="empty">No attendance records for this month.</p>'):(filterPerson||filterMonth||filterTeam||view==='reports')?table(['Date','Student','Team','Before','After'],rows.map(r=>[fmtDate(r[0]),esc(r[2]),`<span class="tag ${r[5]==='Art & Craft'?'art':'fashion'}">${r[5]}</span>`,badge(r[6]),badge(r[7])])):''}</section>`;
}

function profile(){
  const p=data.user,rows=attRows().filter(r=>r[1]),m=data.today.slice(0,7);
  const v=rows.filter(r=>r[0].startsWith(m)).flatMap(r=>r.slice(6)).filter(x=>x!=='Unrecorded');
  return `<section class="panel"><div class="section-head"><h2>${esc(p.name)}</h2>${btn('Scan QR','nav','scan','','scan')}</div>
    <p class="muted" style="margin-bottom:12px">${esc(p.login)} · ${groups[p.team]} · ${esc(p.mobile||'No mobile')}</p>
    <div class="cards">${kpiCard('This month',pct(v.filter(x=>x==='Present').length,v.length),'attendance','green',v.length+' recorded periods')}</div>
    ${table(['Date','Team','Before break','After break'],rows.map(r=>[r[0],r[5],badge(r[6]),badge(r[7])]))}</section>${teamBars()}`;
}

const attachment=id=>id?'<a class="download" href="/api/file/'+id+'" download>Download file</a>':'';
const upload=input('file','Attachment · PDF or image, up to 5 MB','file','accept=".pdf,.jpg,.jpeg,.png,.webp"');
const noteBox=(name,label,value='')=>'<label>'+label+'<textarea name="'+name+'" rows="4" maxlength="3000" required>'+esc(value)+'</textarea></label>';

function fTeams(){return data?.fashionTeams||[];}
function fTeamLabel(id){
  const t=fTeams().find(x=>x.id===+id);
  if(!t)return 'Team '+id;
  const lead=roster.find(p=>p.id===t.leader_id);
  return t.name+(lead?' · '+lead.name:'');
}
function scopeOptions(val,includeAll=true){
  const items=[];
  if(includeAll)items.push(['','All teams / scopes']);
  items.push(['all','All students (Art & Craft + Fashion Show)']);
  items.push(['art','Art & Craft']);
  items.push(['fashion','Fashion Show (All)']);
  for(const ft of fTeams())items.push(['ft:'+ft.id,'Fashion Show · '+fTeamLabel(ft.id)+' ('+ft.members.length+')']);
  return items;
}
function taskScopeValue(t){
  if(!t)return 'all';
  if(t.fashion_team_id)return 'ft:'+t.fashion_team_id;
  if(t.scope==='all')return 'all';
  return t.team||'art';
}
function fashionTeamsPage(poll=false){
  const teams=fTeams();
  const cur=teams.find(t=>t.id===activeFashionTeam)||teams[0];
  if(!cur){$('content').innerHTML='<section class="panel"><p class="empty">No Fashion Show teams found.</p></section>';return;}
  const key=JSON.stringify([cur.id,teams.map(t=>[t.id,t.name,t.leader_id,t.members]),data.tasks.filter(t=>t.fashion_team_id).map(t=>[t.id,t.fashion_team_id])]);
  const existing=$('ftBoard');
  if(poll&&existing&&(existing.dataset.key===key||document.activeElement?.id==='ftAddSelect'))return;
  const lead=roster.find(p=>p.id===cur.leader_id);
  const memList=cur.members.map(id=>roster.find(p=>p.id===id)).filter(Boolean).sort(byNameId);
  const available=roster.filter(p=>p.active&&!cur.members.includes(p.id)).sort(byNameId);
  const teamTasks=data.tasks.filter(t=>t.fashion_team_id===cur.id);
  const cards=teams.map(t=>{
    const l=roster.find(p=>p.id===t.leader_id);
    const sel=t.id===cur.id;
    return `<button type="button" class="fteam-card${sel?' active':''}" data-action="selectFTeam" data-value="${t.id}">
      <div class="fteam-card-top"><span class="fteam-name">${esc(t.name)}</span><span class="tag ${sel?'art':'neutral'}">${t.members.length}</span></div>
      <span class="fteam-lead">${l?esc(l.name):'No lead set'}</span>
    </button>`;
  }).join('');
  $('content').innerHTML=`<section id="ftBoard" class="panel" data-key="${esc(key)}">
    <div class="section-head"><div><h2>Fashion Show Teams (${teams.length} Independent Teams)</h2><p class="muted" style="margin-top:2px">Each team manages its own students independently. Changes here automatically reflect in Task management.</p></div>
      <div class="buttons">${btn('New team','createFTeam','','','plus')}${btn('Go to Task management','nav','tasks','soft','tasks')}</div></div>
    <div class="fteam-grid">${cards}</div>
    <section class="fteam-detail">
      <div class="section-head">
        <div><h3 style="margin:0">${esc(cur.name)}</h3><p class="muted" style="margin-top:2px">${lead?'Lead: <b>'+esc(lead.name)+'</b> ('+esc(lead.personId)+')':'No lead assigned yet'} · <b>${memList.length}</b> member(s) · <b>${teamTasks.length}</b> assigned task(s)</p></div>
        <div class="buttons">
          ${btn('Edit team / lead','editFTeam',cur.id,'ghost')}
          ${btn('Delete team','deleteFTeam',cur.id,'danger')}
          ${btn('Assign task to '+cur.name,'taskScope','ft:'+cur.id,'','plus')}
        </div>
      </div>
      <div class="fteam-add-bar">
        <label>Add student to ${esc(cur.name)}<select id="ftAddSelect">${available.length?available.map(p=>`<option value="${p.id}">${esc(p.name)} · ${esc(p.personId)} (${groups[groupOn(p,data.today)]})</option>`).join(''):'<option value="">All active students added</option>'}</select></label>
        ${available.length?btn('Add student','ftAddMember',cur.id,'','plus'):''}
        ${available.length?btn('Add multiple','ftAddMulti',cur.id,'soft','users'):''}
      </div>
      ${table(['#','Student','ID','Group',''],memList.map((p,i)=>[
        i+1,
        `<b>${esc(p.name)}</b>`,
        esc(p.personId),
        `<span class="tag ${groupOn(p,data.today)}">${groups[groupOn(p,data.today)]}</span>`,
        btn('Remove','ftRemoveMember',cur.id+':'+p.id,'danger')
      ]))}
    </section>
  </section>`;
}

function editTask(t,presetScope){
  const ids=t?JSON.parse(t.assigned):[];
  const initScope=presetScope||taskScopeValue(t);
  form(t?'Edit task':'Create new task',textField('title','Task title',t?.title,'required maxlength="120"')+
    noteBox('description','Description',t?.description)+
    options('scopePick','Assign to team / group',scopeOptions('',false),initScope)+
    '<fieldset id="assigned"></fieldset>'+options('priority','Priority',['Low','Normal','High','Urgent'],t?.priority||'Normal')+
    textField('start','Start date',t?.start||data.today,'required','date')+textField('deadline','Deadline',t?.deadline||data.today,'required','date')+
    options('status','Initial task status',['Not Started','In Progress','On Hold'],t?.status)+
    '<p class="muted">Leave checkboxes unchecked to assign dynamically to all current members of the selected team.</p>'+upload+attachment(t?.reference),
    async(v,fd)=>{
      const list=fd.getAll('member');
      const sc=fd.get('scopePick')||'all';
      if(sc.startsWith('ft:')){
        fd.set('team','fashion');
        fd.set('fashion_team_id',sc.slice(3));
      }else{
        fd.set('team',sc);
        fd.set('fashion_team_id','');
      }
      fd.set('assigned',list.join(','));fd.set('action',t?'edit':'create');
      if(t)fd.set('id',t.id);
      await api('task',fd);
    });
  const pick=$('smartForm').elements.scopePick;
  function poolFor(sc){
    if(sc==='all')return roster.filter(p=>p.active).sort(byNameId);
    if(sc.startsWith('ft:')){
      const ft=fTeams().find(x=>x.id===+sc.slice(3));
      const set=new Set(ft?.members||[]);
      return roster.filter(p=>p.active&&set.has(p.id)).sort(byNameId);
    }
    return members(data.today,sc).filter(p=>p.active).sort(byNameId);
  }
  function assign(){
    const pool=poolFor(pick.value);
    const label=pick.value.startsWith('ft:')?'current members of '+fTeamLabel(pick.value.slice(3)):pick.value==='all'?'all active students':'the whole '+groups[pick.value]+' team';
    $('assigned').innerHTML='<legend>Leave unchecked for '+esc(label)+' ('+pool.length+')</legend>'+(pool.length?pool.map(p=>
      '<label class="check"><input type="checkbox" name="member" value="'+p.id+'" '+(ids.includes(p.id)?'checked':'')+'>'+esc(p.name)+' · '+esc(p.personId)+' <small class="muted">('+groups[groupOn(p,data.today)]+')</small></label>').join(''):'<p class="muted">No students in this team yet. Add students in Fashion Show team first.</p>');
  }
  assign();pick.onchange=assign;
}

function tasksPage(){
  const list=data.tasks.filter(t=>{
    if(taskTeam){
      if(taskTeam.startsWith('ft:')) { if(String(t.fashion_team_id)!==taskTeam.slice(3))return false; }
      else if(taskTeam==='all'){ if((t.scope||t.team)!=='all')return false; }
      else if(taskTeam==='art'){ if(t.fashion_team_id||(t.scope||t.team)!=='art')return false; }
      else if(taskTeam==='fashion'){ if((t.scope||t.team)!=='fashion'&&!t.fashion_team_id)return false; }
    }
    if(taskPriority&&t.priority!==taskPriority)return false;
    if(taskDeadline==='overdue'&&!isLate(t))return false;
    if(taskDeadline==='today'&&t.deadline!==data.today)return false;
    if(taskDeadline==='upcoming'&&(t.deadline<=data.today||t.stage==='Completed'))return false;
    if(taskSearch&&!(t.title+' '+t.description).toLowerCase().includes(taskSearch.toLowerCase()))return false;
    return true;
  });
  const cols=[['Not Started','To Do'],['In Progress','In Progress'],['Under Review','Under Review'],['Completed','Completed']];
  const fBar=admin()?`<div style="margin-bottom:14px;padding:12px;border:1px solid var(--line);border-radius:12px;background:var(--bg)">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><b style="font-size:13px">Unified Task Distribution · All Students & 10 Fashion Show Teams</b>${btn('Manage 10 teams','nav','fashion','ghost')}</div>
    <div class="buttons" style="flex-wrap:wrap">${btn('All students','taskScope','all','soft','plus')}${btn('Art & Craft','taskScope','art','soft','plus')}${fTeams().map(ft=>btn(ft.name+' ('+ft.members.length+')','taskScope','ft:'+ft.id,taskTeam==='ft:'+ft.id?'':'ghost')).join('')}</div>
  </div>`:'';
  return `<section class="panel"><div class="section-head"><h2>Task management (${list.length})</h2>${admin()?btn('Create task','task','','','plus'):''}</div>
    ${fBar}
    <div class="filter-bar">
      ${textField('taskSearch','Search tasks',taskSearch,'placeholder="Title or description…" autocomplete="off"','search')}
      ${options('taskTeam','Team / Scope',scopeOptions('',true),taskTeam)}
      ${options('taskPriority','Priority',[['','All priorities'],'Urgent','High','Normal','Low'],taskPriority)}
      ${options('taskDeadline','Deadline',[['','All deadlines'],['overdue','Overdue'],['today','Due today'],['upcoming','Upcoming']],taskDeadline)}
    </div></section>
    <div class="kanban">${cols.map(([stage,label])=>{
      const cards=list.filter(t=>t.stage===stage||(stage==='Not Started'&&t.stage==='On Hold'));
      return `<div class="kanban-col"><div class="kanban-head"><span>${label}</span><span class="kanban-count">${cards.length}</span></div>
        ${cards.map(t=>`<div class="task-card ${t.team}" data-action="inspect" data-value="${t.id}">
          <div class="flex"><span class="tag ${t.team}">${groups[t.team]}</span><span class="tag ${esc(t.priority)}">${esc(t.priority)}</span></div>
          <h3>${esc(t.title)}</h3>
          <p class="task-desc">${esc(t.description)}</p>
          <div class="flex"><span class="muted">${t.deadline}${isLate(t)?' · <b style="color:var(--danger)">Overdue</b>':''}</span><span class="tag ${esc(t.stage)}">${esc(t.stage)}</span></div>
          ${progressBar('Progress',t.progress,100,t.team==='fashion'?'blue':'')}
          <div class="flex"><div class="avatar-stack">${t.members.slice(0,4).map(m=>`<span class="mini-av" title="${esc(m.name)}">${initials(m.name)}</span>`).join('')}${t.members.length>4?`<span class="mini-av">+${t.members.length-4}</span>`:''}</div>
          ${admin()?`<div class="buttons">${btn('Edit','editTask',t.id,'ghost')}${btn('Del','deleteTask',t.id,'danger')}</div>`:''}</div>
        </div>`).join('')||'<p class="empty">Empty</p>'}</div>`;
    }).join('')}</div>`;
}

function inspectTask(t){
  const rows=[...t.members].sort(byNameId).map(m=>{
    const mine=m.id===data.user.id;
    const locked=['Under Review','Completed'].includes(m.status)||t.start>data.today||t.status==='On Hold';
    return [esc(m.name),badge(m.status),admin()?btn(m.status==='Under Review'?'Review':m.status==='Completed'?'Reopen':'Feedback','review',m.id,'soft'):
      mine&&!locked?btn('Update / submit','review',m.id):'—'];
  });
  $('smartForm').innerHTML=`<div class="flex"><span class="tag ${t.team}">${groups[t.team]}</span><span class="tag ${esc(t.priority)}">${esc(t.priority)}</span></div>
    <h2>${esc(t.title)}</h2><p class="long">${esc(t.description)}</p><p class="muted">${t.start} → ${t.deadline}</p>${attachment(t.reference)}
    ${table(['Student','Status','Action'],rows)}
    <h3>Submission history</h3>${t.history.map(w=>`<div class="entry"><b>${esc(w.author)} · ${esc(w.status)}</b><div class="muted">${when(w.ts)} · ${esc(w.participant)} · Round ${w.version}</div><p class="long">${esc(w.notes)}</p>${attachment(w.attachment)}</div>`).join('')||'<p class="empty">No submissions yet.</p>'}
    <div class="buttons">${btn('Close','close','','ghost')}</div>`;
  $('smartForm').dataset.task=t.id;
  $('modal').showModal();
}

function workForm(t,m){
  const opts=admin()?[...(m.status==='Under Review'?[['Completed','Approve completion']]:[]),['In Progress',m.status==='Under Review'?'Reject and request changes':'Reopen / in progress'],'On Hold','Not Started']:
    ['In Progress',['Under Review','Submit for review'],'On Hold','Not Started'];
  $('modal').close();
  form(t.title+' · '+m.name,options('status','Status',opts)+noteBox('notes',admin()?'Feedback':'Progress description')+upload,
    async(v,fd)=>{
      for(const [k,val] of Object.entries({id:t.id,version:t.version,student:m.id,previous:m.previous}))fd.set(k,val);
      await api('work',fd);
    },admin()?'Save review':'Send update');
}

function updatesPage(){
  return '<section class="panel"><div class="section-head"><h2>Team updates</h2>'+(data.user.role==='leader'?btn('Post team update','teamUpdate'):'')+'</div>'+
    table(['Team','Leader','Update','Time'],data.updates.map(r=>[groups[r.team],esc(r.name),esc(r.notes),when(r.ts)]))+'</section>';
}

function progressPage(){
  const people=new Map();
  for(const t of data.tasks)for(const m of t.members){
    const p=people.get(m.id)||{name:m.name,n:0,done:0};p.n++;p.done+=Number(m.status==='Completed');people.set(m.id,p)
  }
  return teamBars()+'<section class="panel"><div class="section-head"><h2>Individual completion</h2></div>'+([...people.values()].sort(byNameId).map(p=>progressBar(p.name,p.done,p.n)).join('')||'<p class="empty">No assignments yet.</p>')+
  '</section><section class="panel"><div class="section-head"><h2>Task progress</h2></div>'+table(['Title','Team','Status','Approved',''],data.tasks.map(t=>[esc(t.title),`<span class="tag ${t.team}">${groups[t.team]}</span>`,badge(t.stage),t.progress+'%',btn('View','inspect',t.id,'soft')]))+'</section>';
}

const taskHeads=['Team','Task','Student','Status','Deadline','Performance','Approved','Updated','Author','Notes'];
function taskRows(){
  const result=[];
  for(const t of data.tasks){
    if(taskTeam&&taskTeam!==t.team)continue;
    const items=taskMode==='history'?t.history:t.members.length?t.members:[{name:'Unassigned',status:t.stage}];
    for(const m of items){
      if(taskPerson&&+taskPerson!==(m.student||m.id))continue;
      const done=m.status==='Completed';
      const approved=done?new Date(m.ts*1000):null;
      const late=t.deadline<(done?new Date(+approved-approved.getTimezoneOffset()*60000).toISOString().slice(0,10):data.today);
      if(taskMode==='completed'&&!done||taskMode==='pending'&&done||taskMode==='overdue'&&(done||!late))continue;
      result.push([groups[t.team],t.title,m.participant||m.name,m.status,t.deadline,done?(late?'Late':'On time'):(late?'Overdue':'Open'),t.progress+'%',when(m.ts),m.author||'',m.notes||'']);
    }
  }
  return result;
}

function taskReport(){
  const q=new URLSearchParams({team:taskTeam,student:taskPerson,mode:taskMode});
  return teamBars()+`<section class="panel"><div class="section-head"><h2>Task reports</h2><div class="buttons">${btn('Excel','taskExcel','','excel','download')}<a class="download" href="/api/report.pdf?${q}">${ico('download',15)} Download PDF</a></div></div>
    <div class="filter-bar">${groupSelect(taskTeam,true,'taskTeam')}${personSelect(taskPerson,'taskPerson')}${options('taskMode','Report',[['','All assignments'],['completed','Completed'],['pending','Pending'],['overdue','Overdue'],['performance','Deadline performance'],['history','Submission history']],taskMode)}</div>
    ${table(taskHeads,taskRows().map(r=>r.map(esc)))}</section>`;
}

function taskBook(){
  const book=new ExcelJS.Workbook(),ws=book.addWorksheet('Task progress',{views:[{state:'frozen',ySplit:1}]});
  ws.columns=[22,32,24,18,17,18,16,27,25,65].map(width=>({width}));
  for(const values of [taskHeads,...taskRows()]){
    const row=ws.addRow(values);
    row.height=row.number===1?28:Math.min(400,Math.max(42,18*Math.ceil(values[9].length/55)));
    row.eachCell((c,i)=>{
      const header=row.number===1;
      const bg=header?'4934A8':i===1?(values[0]===groups.art?'EDE6FF':'E0EDFF'):i===4&&values[3]==='Completed'?'D6F6E1':values[5]==='Overdue'?'FFE3E4':row.number%2?'F5F6FC':'FFFFFF';
      c.font={name:'Calibri',size:11,bold:header,color:{argb:header?'FFFFFFFF':'FF252643'}};
      c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF'+bg}};
      c.alignment={vertical:'middle',wrapText:true,indent:1};
    });
  }
  ws.autoFilter='A1:J1';return book;
}

function fileDownload(payload,name){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([payload]));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}

function notificationsPage(){
  const list=buildNotifications();
  return `<section class="panel"><div class="section-head"><h2>Notification center</h2>${btn('Mark all read','markRead','','soft','check')}</div>
    ${list.length?list.map(n=>`<div class="notif-item ${n.unread?'unread':''}" data-action="nav" data-value="${n.nav}"><span class="notif-dot ${n.kind}"></span><div><b>${esc(n.title)}</b><div class="muted">${esc(n.desc)} · ${when(n.ts)}</div></div></div>`).join(''):'<p class="empty">No notifications.</p>'}</section>`;
}

function settings(){
  return `<div class="pair">
    <section class="panel"><div class="section-head"><h2>Profile & account</h2></div>
      <p style="margin-bottom:12px"><b>${esc(data.user.name)}</b> · ${esc(data.user.login)} (${esc(data.user.role)})</p>
      <div class="buttons">${btn('Change password','changePassword','','soft')}${admin()?btn('Manage students','nav','people','ghost'):btn('Request device registration','device','','soft')}</div></section>
    <section class="panel"><div class="section-head"><h2>System & QR configuration</h2></div>
      <p class="muted">Teams: <b>Art & Craft</b>, <b>Fashion Show</b> · Student portal: <b>${esc(data.mobileUrl||'Local')}</b></p>
      <p class="muted" style="margin-top:8px">QR tokens rotate automatically (15–180s) and bind to the student's first browser on check-in.</p></section>
  </div>`+
    (admin()?`<section class="panel"><div class="section-head"><h2>Transfer offline records</h2></div>
      <p class="muted" style="margin-bottom:10px">Use Export for dashboard in the original index.html, then import the JSON here before adding students.</p>
      ${roster.length?'<span class="tag neutral">Student register already in use</span>':input('import','Choose attendance backup','file','accept=".json"')}</section>
      <section class="panel"><div class="section-head"><h2>Security alerts</h2></div>${table(['Time','Student','Activity','Network'],data.alerts.map(e=>[when(e.ts),esc(userName(e.student)),esc(e.detail),esc(e.ip)]))}</section>
      <section class="panel"><div class="section-head"><h2>Scan log</h2></div>${table(['Time','Student','Result','IP','Device','Browser','Location'],data.scans.map(s=>[when(s.ts),esc(userName(s.user_id)),badge(s.result),esc(s.ip),esc(s.os)+' '+esc(s.device.slice(0,10)),esc(s.browser),s.latitude==null?'—':s.latitude+', '+s.longitude]))}</section>
      <section class="panel"><div class="section-head"><h2>Recent audit log</h2></div>${table(['Time','Actor','Action','Details'],data.events.map(e=>[when(e.ts),esc(userName(e.actor)),esc(e.kind),'<details><summary>View</summary>'+esc(e.detail)+'</details>']))}</section>`:'');
}

document.addEventListener('input',e=>{
  if(e.target.id==='globalSearch'){
    globalQuery=e.target.value.trim().toLowerCase();
    const box=$('gsResults');
    if(!globalQuery){box.hidden=true;return}
    const matches=[
      ...roster.filter(p=>(p.name+' '+p.personId).toLowerCase().includes(globalQuery)).slice(0,5).map(p=>({label:p.name+' · '+p.personId,sub:'Student',act:'person',val:p.id})),
      ...data.tasks.filter(t=>t.title.toLowerCase().includes(globalQuery)).slice(0,5).map(t=>({label:t.title,sub:groups[t.team],act:'inspect',val:t.id}))
    ];
    box.innerHTML=matches.length?matches.map(m=>`<button type="button" class="gs-item" data-action="${m.act}" data-value="${m.val}"><span>${esc(m.label)}</span><small class="muted">${esc(m.sub)}</small></button>`).join(''):'<div class="muted" style="padding:8px">No matches</div>';
    box.hidden=false;
    return;
  }
  if(e.target.name==='search'){search=e.target.value;if($('directory'))$('directory').innerHTML=directory();return}
  if(e.target.name==='qrSearch'){qrSearch=e.target.value;qrPage(true);return}
  if(e.target.name==='taskSearch'){
    const pos=e.target.selectionStart;
    taskSearch=e.target.value;
    drawView();
    const el=document.querySelector('input[name="taskSearch"]');
    if(el){el.focus();if(pos!=null)el.setSelectionRange(pos,pos);}
    return;
  }
});

document.addEventListener('change',async e=>{
  const {name,value,files}=e.target;
  if(name==='import'&&files.length){
    try{
      const backup=JSON.parse(await files[0].text());
      if(confirm('Import '+backup.roster.length+' students and '+Object.keys(backup.days).length+' attendance dates?')){
        await api('import',backup);await refresh();go('people');notify('Imported. Set individual student passwords before login.')
      }
    }catch(err){notify(err.message,true)}
    return;
  }
  switch(name){
    case 'dailySession':dailySession=value;break;
    case 'peopleTeam':filterTeam=value;break;
    case 'filterTeam':filterTeam=value;break;
    case 'filterPerson':filterPerson=value;break;
    case 'month':filterMonth=value;break;
    case 'taskTeam':taskTeam=value;break;
    case 'taskPerson':taskPerson=value;break;
    case 'taskMode':taskMode=value;break;
    case 'taskPriority':taskPriority=value;break;
    case 'taskDeadline':taskDeadline=value;break;
    default:return
  }
  drawView();
});

document.addEventListener('click',async e=>{
  if(!e.target.closest('#gsWrap')&&$('gsResults'))$('gsResults').hidden=true;
  if(e.target.closest('#notifBtn')){notifOpen=!notifOpen;renderNotifs();return}
  if(!e.target.closest('#notifWrap')&&notifOpen){notifOpen=false;renderNotifs();}
  if(e.target.closest('#mobileMenuBtn')){document.body.classList.toggle('mobile-nav-open');return}

  const el=e.target.closest('[data-action]');if(!el)return;
  const {action:a,value:v}=el.dataset;
  if(['editTask','deleteTask'].includes(a))e.stopPropagation();
  const p=roster.find(x=>x.id===+v),t=data.tasks.find(x=>x.id===+v);
  try{
    if(a==='toggleSidebar'){
      const next=!(localStorage.getItem('rollcall_sidebar_collapsed')==='1');
      localStorage.setItem('rollcall_sidebar_collapsed',next?'1':'0');
      document.body.classList.toggle('sidebar-collapsed',next);
      return;
    }
    if(a==='markRead'){localStorage.setItem('rollcall_seen_ts',String(Math.floor(Date.now()/1000)));renderNotifs();return}
    if(a==='refreshQR'){qrKey='';tick();return}
    if(a==='teamUpdate')return form('Post update for '+groups[data.user.team],noteBox('notes','Team update'),values=>api('update',values),'Post');
    if(a==='device'){const r=await api('device',{});alert('Show this code to your administrator within 15 minutes: '+r.pairing);return;}
    if(a==='register'){
      const request=data.requests.find(r=>r.student===p.id);
      if(request&&confirm('Verify '+p.name+' in person. Does their phone show '+request.pairing+'? Register only if it matches.'))
        await act('account',{action:'register',id:p.id,requested:request.ts,pairing:request.pairing});
      return;
    }
    if(a==='nav')return go(v);
    if(a==='logout'){await api('logout',{});return location.replace('/')}
    if(a==='close')return $('modal').close();
    if(a==='add')return studentEditor();
    if(a==='edit')return studentEditor(null,p);
    if(a==='remove')return studentEditor(p);
    if(a==='person'){filterPerson=v;filterTeam=filterMonth='';return go('sheet')}
    if(a==='reset'||a==='access'){
      if(confirm((a==='reset'?'Unlink the registered browser for ':'Change login access for ')+p.name+'?'))await act('account',{action:a,id:v});
      return;
    }
    if(a==='password')return form('Set password for '+p.name,pass(),values=>api('account',{...values,action:'password',id:v}));
    if(a==='changePassword')return form('Change password',input('current','Current password','password')+pass(),values=>api('password',values));
    if(a==='start')return startQR();
    if(a==='showSession'){sid=+v;return drawView()}
    if(a==='control'){
      if(v==='stop'&&!confirm('Stop this QR session?'))return;
      return act('session',{id:sid,action:v})
    }
    if(a==='project')return document.fullscreenElement?await document.exitFullscreen():await $('project').requestFullscreen();
    if(a==='camera')return await camera();
    if(a==='selectFTeam'){activeFashionTeam=+v;return drawView()}
    if(a==='createFTeam'){
      return form('Create new team',textField('name','Team name','','placeholder="e.g. Team 11" required maxlength="80"')+
        options('leader_id','Team lead (optional)',[['','No lead'],...roster.filter(p=>p.active).sort(byNameId).map(p=>[p.id,p.name+' · '+p.personId])],''),
        async values=>{const res=await api('fashion-team',{action:'create',name:values.name,leader_id:values.leader_id});activeFashionTeam=res.id;},'Create team');
    }
    if(a==='deleteFTeam'){
      const ft=fTeams().find(x=>x.id===+v);
      if(ft&&confirm('Delete '+ft.name+'? Students will stay in the main roster.'))return act('fashion-team',{action:'delete',team_id:ft.id});
      return;
    }
    if(a==='editFTeam'){
      const ft=fTeams().find(x=>x.id===+v);
      return form('Edit '+ft.name,textField('name','Team name',ft.name,'required maxlength="80"')+
        options('leader_id','Team lead (Fashion Show member)',[['','No lead'],...roster.filter(p=>p.active).sort(byNameId).map(p=>[p.id,p.name+' · '+p.personId])],ft.leader_id||''),
        values=>api('fashion-team',{action:'rename',team_id:ft.id,name:values.name,leader_id:values.leader_id}));
    }
    if(a==='ftAddMember'){
      const sel=$('ftAddSelect');
      if(!sel||!sel.value)return notify('Please select a student first.',true);
      const stu=roster.find(x=>x.id===+sel.value);
      const ft=fTeams().find(x=>x.id===+v);
      await act('fashion-team',{action:'add_member',team_id:+v,student_id:+sel.value});
      if(stu&&ft)notify(`Added ${stu.name} (${stu.personId}) to ${ft.name}`);
      return;
    }
    if(a==='ftAddMulti'){
      const ft=fTeams().find(x=>x.id===+v);
      if(!ft)return;
      const available=roster.filter(p=>p.active&&!ft.members.includes(p.id)).sort(byNameId);
      form('Add students to '+ft.name,
        textField('ftSearch','Search student by name or ID','','placeholder="Type name or ID…" autocomplete="off"','search')+
        `<fieldset id="ftPickList"><legend>Select students (${available.length} available)</legend>${available.map(p=>`<label class="check" data-label="${esc((p.name+' '+p.personId).toLowerCase())}"><input type="checkbox" name="stu" value="${p.id}"> ${esc(p.name)} · ${esc(p.personId)} <small class="muted">(${groups[groupOn(p,data.today)]})</small></label>`).join('')}</fieldset>`,
        async(_,fd)=>{
          const ids=fd.getAll('stu').map(Number).filter(Boolean);
          if(!ids.length)throw Error('Select at least one student.');
          await api('fashion-team',{action:'add_members',team_id:ft.id,student_ids:ids});
          notify(`Added ${ids.length} student(s) to ${ft.name}`);
        },'Add selected');
      const sBox=$('smartForm').elements.ftSearch;
      if(sBox)sBox.oninput=()=>{
        const q=sBox.value.trim().toLowerCase();
        for(const lbl of $('ftPickList').querySelectorAll('label.check')){
          lbl.style.display=!q||lbl.dataset.label.includes(q)?'':'none';
        }
      };
      return;
    }
    if(a==='ftRemoveMember'){
      const [tid,uid]=v.split(':').map(Number);
      const stu=roster.find(x=>x.id===uid);
      const ft=fTeams().find(x=>x.id===tid);
      if(confirm('Remove '+(stu?stu.name:'this student')+' from '+(ft?ft.name:'Team '+tid)+'?')){
        await act('fashion-team',{action:'remove_member',team_id:tid,student_id:uid});
        if(stu&&ft)notify(`Removed ${stu.name} from ${ft.name}`);
      }
      return;
    }
    if(a==='taskScope')return editTask(null,v);
    if(a==='attExcelDate'){
      const exp=customExportData(v);
      if(exp){
        return fileDownload(await sessionExcelBuffer('Participant attendance',exp),'attendance-'+v+'.xlsx');
      }
      return fileDownload(await attendanceWorkbook(v,attRows().filter(r=>r[0]===v)).xlsx.writeBuffer(),'attendance-'+v+'.xlsx');
    }
    if(a==='attCsvDate'){
      const exp=customExportData(v);
      if(exp){
        return fileDownload('\uFEFF'+sessionCsvText(exp),'attendance-'+v+'.csv');
      }
      return fileDownload('\uFEFF'+csvText(v,attRows().filter(r=>r[0]===v)),'attendance-'+v+'.csv');
    }
    if(a==='task')return editTask(null,v);
    if(a==='editTask')return editTask(t);
    if(a==='deleteTask'&&confirm('Remove this task and archive its submissions?'))return act('task',{action:'delete',id:t.id});
    if(a==='inspect'){if($('gsResults'))$('gsResults').hidden=true;return inspectTask(t);}
    if(a==='review'){
      const task=data.tasks.find(x=>x.id===+$('smartForm').dataset.task);
      return workForm(task,task.members.find(m=>m.id===+v));
    }
    if(a==='dailyTeam'){group=v;dailySession='';layout();return drawView()}
    if(a==='smark'){
      const [sId,stuId,val]=v.split(':').map(Number);
      const stu=roster.find(x=>x.id===stuId);
      const ses=(data?.daySessions||[]).find(x=>x.id===sId);
      const tm=stu?groups[groupOn(stu,activeDate)]:'';
      await act('session-mark',{session_id:sId,action:'one',student:stuId,present:val});
      if(stu)notify(`${val?'✓ ':'Removed '}${stu.name} (${stu.personId})${tm?' · '+tm:''} marked ${val?'Present':'Absent'}${ses?.name?' · '+ses.name:''}`);
      return;
    }
    if(a==='smarkAll'){
      const [sId,val]=v.split(':').map(Number);
      return act('session-mark',{session_id:sId,action:'all',present:val});
    }
    if(a==='clear'){filterTeam=filterPerson=filterMonth='';return drawView()}
    if(a==='attExcel'){
      const exp=customExportData();
      if(exp)return fileDownload(await sessionExcelBuffer(filterMonth||'Session-wise attendance',exp),'attendance-report.xlsx');
      return fileDownload(await attendanceWorkbook(filterMonth||'Filtered attendance',attRows()).xlsx.writeBuffer(),'attendance-report.xlsx');
    }
    if(a==='attCsv'){
      const exp=customExportData();
      if(exp)return fileDownload('\uFEFF'+sessionCsvText(exp),'attendance-report.csv');
      return fileDownload('\uFEFF'+csvText(null,attRows()),'attendance-report.csv');
    }
    if(a==='taskExcel')fileDownload(await taskBook().xlsx.writeBuffer(),'tasks.xlsx');
  }catch(err){notify(err.message,true)}
});

window.addEventListener('pagehide',stopCamera);
window.addEventListener('hashchange',()=>{if(location.hash.startsWith('#check='))location.reload()});
let lastPoll=0;
setInterval(()=>{
  if(!data?.user||document.hidden||$('modal').open||view==='scan')return;
  const interval=view==='qr'?1000:3000;
  if(Date.now()-lastPoll>=interval){lastPoll=Date.now();refresh(true)}
},500);
setInterval(tick,500);
async function launch(){
  if(token){
    try{
      scanIntent=await api('scan-start',{token});
      history.replaceState(null,'',location.pathname);
    }
    catch(e){
      document.body.className='loggedOut';
      $('shell').innerHTML='<div class="auth"><section>'+brand+'<h1>Scan again</h1><p>'+esc(e.message)+'</p><a class="download" href="/">Open dashboard</a></section></div>';
      return;
    }
  }
  await refresh();
}
launch();
