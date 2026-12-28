const {JSDOM,VirtualConsole}=require('jsdom'),assert=require('node:assert/strict'),fs=require('fs');
const url='http://127.0.0.1:8879/';
const errors=[];
async function run(){
const dom=await JSDOM.fromURL(url,{runScripts:'dangerously',resources:'usable',virtualConsole:new VirtualConsole().sendTo(console),beforeParse(w){
w.scrollTo=()=>{}; w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false};
w.confirm=()=>true;w.addEventListener('error',e=>errors.push(e.message));
w.fetch=async(path,opts={})=>{
 if(opts.body instanceof w.FormData){
   const fd=new FormData();
   for(let [k,v] of opts.body)if(typeof v==='string')fd.append(k,v);
   opts.body=fd;
 }
 const r=await fetch(new URL(path,url),{...opts,headers:{...opts.headers,Origin:url.slice(0,-1),Cookie:dom.cookieJar.getCookieStringSync(url,{http:true})}});
 for(const cookie of r.headers.getSetCookie())dom.cookieJar.setCookieSync(cookie,url);
 return r
};
}});
const w=dom.window,d=w.document,$=s=>d.querySelector(s);
const wait=async(f)=>{for(let i=0;i<100;i++){if(f())return;await new Promise(r=>setTimeout(r,50))}throw Error('Timeout '+d.body.textContent.slice(0,500)+' '+$('#notice')?.textContent+' '+$('#formError')?.textContent)};
await wait(()=>$('#login'));
const fill=(form,obj)=>{for(const [k,v] of Object.entries(obj))form.elements.namedItem(k).value=v;form.querySelector('button:not([type=button])').click()};
fill($('#login'),{name:'Admin',login:'admin',password:'temporary-test-only'});
await wait(()=>$('.cards'));
const click=(action,value)=>{const el=$('[data-action="'+action+'"]'+(value?'[data-value="'+value+'"]':''));assert(el,action+' '+value);el.click()};
click('nav','people');click('add');
fill($('#smartForm'),{name:'Tester',login:'001',password:'temporary-test-only'});
await wait(()=>$('#directory')?.textContent.includes('Tester'));
click('nav','attendance');
$('#dailyPage tbody input').click();
await wait(()=>$('#before').textContent==='1');
click('nav','tasks');click('task');
fill($('#smartForm'),{title:'Make art',description:'Draft'});
await wait(()=>$('#content').textContent.includes('Make art'));
click('inspect');click('close');
for(const page of ['home','art','fashion','reports','sheet','progress','settings','qr'])click('nav',page);
click('start');fill($('#smartForm'),{minutes:10});
await wait(()=>$('#qrImage'));
assert(w.eval('csvText()').includes('Tester'));
const book=w.eval('attendanceWorkbook()');assert.equal(book.worksheets[0].getCell('G4').value,'Present');
assert((await book.xlsx.writeBuffer()).length>1000);assert((await w.eval('taskBook()').xlsx.writeBuffer()).length>1000);
assert.deepEqual(errors,[]);

// Verify the student's direct phone link with an actual QR image.
await w.eval("api('session',{action:'start',day:data.today,team:'art',period:'after',minutes:20,ttl:180})");
const png=await (await w.fetch('/api/qr/2')).arrayBuffer();
const raw=require('child_process').execFileSync('python',['-c',"from PIL import Image;import io,sys;sys.stdout.buffer.write(Image.open(io.BytesIO(sys.stdin.buffer.read())).convert('RGBA').tobytes())"],{input:Buffer.from(png),maxBuffer:5000000});
const size=Math.sqrt(raw.length/4);
const check=w.jsQR(new Uint8ClampedArray(raw),size,size);
assert(check.data.startsWith(url+'#check='));
await w.eval("api('logout',{})");await w.eval("refresh()");
w.eval('token='+JSON.stringify(check.data.split('=')[1]));
await w.eval('launch()');
assert.match($('#shell').textContent,/Student sign-in/);
fill($('#login'),{login:'001',password:'temporary-test-only'});
await wait(()=>$('.success'));
assert($('#result').textContent.includes('after break'));
click('nav','profile');assert($('#content').textContent.includes('Tester'));
click('nav','tasks');click('inspect');click('review');
fill($('#smartForm'),{notes:'Ready',status:'Under Review'});
await wait(()=>!$('#modal').open&&$('#content').textContent.includes('Under Review'));
assert.deepEqual(errors,[]);
w.close();
const file=fs.readFileSync('index.html','utf8');
const offline=new JSDOM(file,{url,runScripts:'dangerously',beforeParse(win){win.scrollTo=()=>{};win.localStorage.setItem('attendance.v2.roster',JSON.stringify([{id:1,name:'Original',personId:'00001',start:''}]));win.localStorage.setItem('attendance.v1.2026-01-01',JSON.stringify(['Amit Shah']))}});
assert.equal(offline.window.document.querySelectorAll('#dailyPage tbody tr').length,1);
assert(offline.window.eval("csvText('2026-01-01')").includes('"Original","00001"'));
assert(offline.window.eval("csvText('2026-01-01')").includes('Present'));
offline.window.close();
console.log('UI, student QR, submissions, exports and legacy offline checks passed');
}
run().catch(e=>{console.error(e);process.exit(1)})
