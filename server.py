"""Attendance server. Run python server.py on the teacher computer."""
import hashlib, io, os, re, secrets, sqlite3, time
from pathlib import Path
from urllib.parse import urlsplit
import qrcode,json
from datetime import date,datetime
from flask import Response
from flask import Flask, g, request, jsonify, send_file, abort
from werkzeug.security import generate_password_hash, check_password_hash
from werkzeug.exceptions import HTTPException
from itsdangerous import URLSafeSerializer, BadData

ROOT = Path(__file__).resolve().parent
DATA = Path(os.environ.get('ATTENDANCE_DATA', ROOT / 'data'))
DATA.mkdir(mode=0o700, exist_ok=True)
DB = DATA / 'attendance.sqlite3'
DATABASE_URL = os.getenv('DATABASE_URL', '').strip()
if DATABASE_URL.startswith('postgres://'):
    DATABASE_URL = 'postgresql://' + DATABASE_URL[len('postgres://'):]
USE_PG = bool(DATABASE_URL)
if USE_PG:
    import psycopg
    from psycopg.rows import dict_row
    INTEGRITY_ERROR = (sqlite3.IntegrityError, psycopg.IntegrityError)
    PROGRAMMING_ERROR = (sqlite3.ProgrammingError, psycopg.ProgrammingError)
else:
    INTEGRITY_ERROR = (sqlite3.IntegrityError,)
    PROGRAMMING_ERROR = (sqlite3.ProgrammingError,)
PORT = int(os.getenv('PORT','8765'))
HOST = os.getenv('HOST','127.0.0.1')
LOCAL = f'http://127.0.0.1:{PORT}'
PUBLIC = os.getenv('ATTENDANCE_URL', os.getenv('RENDER_EXTERNAL_URL', LOCAL)).rstrip('/')
ALLOW_REMOTE_ADMIN = os.getenv('ATTENDANCE_ALLOW_REMOTE_ADMIN') == '1'
if PUBLIC != LOCAL and (urlsplit(PUBLIC).scheme!='https' or not urlsplit(PUBLIC).hostname
                        or urlsplit(PUBLIC).path or '?' in PUBLIC or '#' in PUBLIC):
    raise ValueError('ATTENDANCE_URL must be a public HTTPS origin')
signing_env = os.getenv('ATTENDANCE_SIGNING_KEY', '').strip()
if signing_env:
    secret_bytes = hashlib.sha256(signing_env.encode()).digest()
else:
    secret = DATA/'signing.key'
    if not secret.exists():
        with secret.open('xb') as f:
            f.write(secrets.token_bytes(32))
    secret_bytes = secret.read_bytes()
signer = URLSafeSerializer(secret_bytes,salt='attendance-v1',signer_kwargs={'digest_method':hashlib.sha256})
app = Flask(__name__,static_folder='smart',static_url_path='/assets')
app.config['MAX_CONTENT_LENGTH']=12 * 1024 * 1024
if USE_PG:
    with psycopg.connect(DATABASE_URL, autocommit=True) as conn:
        conn.execute((ROOT/'smart'/'schema_pg.sql').read_text(encoding='utf-8-sig'))
        conn.execute("ALTER TABLE sessions ADD COLUMN IF NOT EXISTS name TEXT DEFAULT ''")
        conn.execute("ALTER TABLE tasks ADD COLUMN IF NOT EXISTS fashion_team_id INTEGER")
        conn.execute("ALTER TABLE tasks ADD COLUMN IF NOT EXISTS scope TEXT DEFAULT ''")
else:
    with sqlite3.connect(DB) as conn:
        conn.execute('PRAGMA journal_mode=WAL')
        conn.executescript((ROOT/'smart'/'schema.sql').read_text(encoding='utf-8-sig'))
        if 'name' not in {r[1] for r in conn.execute('PRAGMA table_info(sessions)').fetchall()}:
            conn.execute("ALTER TABLE sessions ADD COLUMN name TEXT DEFAULT ''")
        tcols = {r[1] for r in conn.execute('PRAGMA table_info(tasks)').fetchall()}
        if 'fashion_team_id' not in tcols:
            conn.execute("ALTER TABLE tasks ADD COLUMN fashion_team_id INTEGER")
        if 'scope' not in tcols:
            conn.execute("ALTER TABLE tasks ADD COLUMN scope TEXT DEFAULT ''")
    conn.close()
dummy=generate_password_hash(secrets.token_urlsafe(24))
instance=secrets.token_hex(16)

def now():
    return int(time.time())

def digest(s):
    return hashlib.sha256(s.encode()).hexdigest()

def run(sql,*params):
    if USE_PG:
        if sql.startswith('PRAGMA') or sql=='BEGIN IMMEDIATE':
            return None
        return g.db.execute(sql.replace('?','%s'),params)
    return g.db.execute(sql,params)

def insert_id(sql,*params):
    if USE_PG:
        return run(sql+' RETURNING id',*params).fetchone()['id']
    return run(sql,*params).lastrowid

def insert_ignore(sql,*params):
    if USE_PG:
        return run(sql+' ON CONFLICT DO NOTHING',*params)
    return run(sql.replace('INSERT INTO','INSERT OR IGNORE INTO',1),*params)

def rows(sql,*params):
    return [dict(r) for r in run(sql,*params)]

def one(sql,*params):
    return next(iter(rows(sql,*params)),None)

def require(*roles):
    if not g.user:
        abort(401,'Please sign in again.')
    if roles and g.user['role'] not in roles:
        abort(403,'Not authorized for this account.')

def field(k,limit=80,optional=False):
    v=g.body.get(k,'')
    if not isinstance(v,str) or len(v)>limit or (not optional and not v.strip()) or any(ord(c)<32 for c in v):
        abort(400,'Check the '+k+' field.')
    return v.strip()

def number(k,low=1,high=2147483647):
    try:
        n=int(g.body.get(k))
    except (TypeError,ValueError,OverflowError):
        abort(400,'Check '+k+'.')
    if not low<=n<=high:
        abort(400,f'{k} must be between {low} and {high}.')
    return n

def event(kind,detail,sid=None,student=None):
    run('INSERT INTO events(ts,actor,session_id,student,kind,detail,ip) VALUES(?,?,?,?,?,?,?)',
        now(),g.user['id'] if g.user else None,sid,student,kind,detail,g.ip)

def public_user(uid):
    u=one('SELECT id,login,name,mobile,role,groups,start,"end",active FROM users WHERE id=? AND active=1',uid)
    if u and (u['role']=='admin' or enrolled(u,today())):
        u['team']=team_on(u,today())
        return u

@app.before_request
def prepare():
    if request.host not in {urlsplit(LOCAL).netloc,urlsplit(PUBLIC).netloc}:
        abort(400,'Invalid server address.')
    g.local=request.host==urlsplit(LOCAL).netloc
    g.ip=request.remote_addr
    if not request.path.startswith('/api/'):
        return
    if request.method=='POST':
        if request.headers.get('Origin')!=(LOCAL if g.local else PUBLIC) or not (request.is_json or request.mimetype=='multipart/form-data'):
            abort(403,'Invalid request origin.')
        g.body=request.get_json() if request.is_json else request.form.to_dict()
        if not isinstance(g.body,dict):
            abort(400)
    if USE_PG:
        g.db=psycopg.connect(DATABASE_URL,row_factory=dict_row,connect_timeout=10)
    else:
        g.db=sqlite3.connect(DB,timeout=10)
        g.db.row_factory=sqlite3.Row
        run('PRAGMA foreign_keys=ON')
        if request.method=='POST':
            run('BEGIN IMMEDIATE')
    g.token=digest(request.cookies.get('attendance',''))
    auth=one('SELECT user_id FROM auth WHERE token=? AND expires>?',g.token,now())
    g.user=public_user(auth['user_id']) if auth else None
    if not g.local and not ALLOW_REMOTE_ADMIN and g.user and g.user['role']=='admin':
        abort(403,'Open the administrator dashboard on the host computer.')

@app.after_request
def finish(resp):
    if 'db' in g:
        if resp.status_code<400 or g.get('log_failure'):
            g.db.commit()
        else:
            g.db.rollback()
    resp.headers.update({'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',
        'Referrer-Policy':'no-referrer','Permissions-Policy':'camera=(self), geolocation=(self), microphone=()',
        'Content-Security-Policy':"default-src 'self'; connect-src 'self' "+urlsplit(PUBLIC).scheme+"://"+urlsplit(PUBLIC).netloc+"; style-src 'self' 'unsafe-inline'; img-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"})
    return resp

@app.teardown_request
def close(error):
    if 'db' in g:
        g.db.close()

@app.errorhandler(HTTPException)
def error(e):
    return jsonify(error=e.description),e.code

def conflict(e):
    return jsonify(error='That ID or name already exists. Check your selection.'),409
for _err in INTEGRITY_ERROR:
    app.errorhandler(_err)(conflict)

@app.get('/')
def home():
    return Response(page,mimetype='text/html')

@app.get('/phone-health')
def phone_health():
    response=jsonify(instance=instance)
    response.headers['Access-Control-Allow-Origin']=LOCAL
    return response

def setup_allowed():
    return ((g.local and g.ip=='127.0.0.1') or ALLOW_REMOTE_ADMIN) and not one('SELECT id FROM users LIMIT 1')

def password():
    v=g.body.get('password')
    if not isinstance(v,str) or not 12<=len(v)<=128:
        abort(400,'Use 12 to 128 characters for the password.')
    return generate_password_hash(v)

def login_id():
    value=field('login',64)
    if not re.fullmatch(r'[a-zA-Z0-9_.@-]+',value):
        abort(400,'Use letters, numbers or . _ @ - for the account ID.')
    return value

def id_login(user,supplied):
    return (user and user['role']!='admin' and not user['password']
            and isinstance(supplied,str) and user['login'].casefold()==supplied.casefold()
            and one('SELECT student FROM id_login WHERE student=?',user['id']))

def pairing_code(device):
    return digest('register:'+device)[:8].upper()

@app.get('/api/device-approved')
def device_approved():
    cookie=request.cookies.get('device')
    return jsonify(approved=bool(cookie and one('SELECT id FROM users WHERE device=?',digest(cookie))))

def approved_browser(user):
    """An ID is public. Only the approved browser may use ID-based sign-in."""
    uid=user['id']
    primary=device_owner(uid)
    cookie=request.cookies.get('device') or secrets.token_urlsafe(32)
    key=digest(cookie)
    registered=one('SELECT device FROM users WHERE id=?',primary)['device']
    if registered==key:
        return None
    if registered or one('SELECT id FROM users WHERE device=?',key):
        event('Alert','Unrecognized browser for ID sign-in',student=uid)
        g.log_failure=True
        abort(403,'Use your registered browser or ask the administrator to reset your device.')
    return None

@app.post('/api/login')
def login():
    login=login_id()
    if g.body.get('setup'):
        if not setup_allowed():
            abort(403,'Setup is only available on the server before the first sign-in.')
        run("INSERT INTO users(login,name,role,password,created) VALUES(?,?,'admin',?,?)",login,field('name'),password(),now())
    elif g.body.get('signup'):
        abort(403,'Admin sign up is disabled. Only one administrator account is allowed.')
    run('DELETE FROM attempts WHERE ts<?',now()-300)
    if one('SELECT count(*) n FROM attempts WHERE login=? OR ip=?',login.lower(),g.ip)['n']>=20:
        abort(429,'Too many attempts. Wait five minutes.')
    u=one('SELECT * FROM users WHERE LOWER(login)=LOWER(?) AND active=1',login)
    if not g.local and not ALLOW_REMOTE_ADMIN and u and u['role']=='admin':
        u=None
    supplied=g.body.get('password','')
    use_id=id_login(u,supplied)
    if not use_id and (not isinstance(supplied,str) or len(supplied)>128 or not check_password_hash(u['password'] if u and u['password'] else dummy,supplied) or not u):
        run('INSERT INTO attempts VALUES(?,?,?)',g.ip,login.lower(),now())
        g.log_failure=True
        abort(401,'Invalid account ID or password.')
    g.user=public_user(u['id'])
    if not g.user:
        abort(403,'Account is outside its enrollment dates.')
    if use_id:
        pending=approved_browser(u)
        if pending:
            return pending
    run('DELETE FROM auth WHERE expires<=? OR token=?',now(),g.token)
    token=secrets.token_urlsafe(32)
    run('INSERT INTO auth VALUES(?,?,?)',digest(token),u['id'],now()+28800)
    resp=jsonify(ok=True)
    opts=dict(httponly=True,secure=not g.local,samesite='Lax')
    resp.set_cookie('attendance',token,max_age=28800,**opts)
    if not request.cookies.get('device'):
        resp.set_cookie('device',secrets.token_urlsafe(32),max_age=31536000,**opts)
    event('Login','Signed in')
    return resp

@app.post('/api/logout')
def logout():
    run('DELETE FROM auth WHERE token=?',g.token)
    resp=jsonify(ok=True)
    resp.delete_cookie('attendance')
    return resp



TEAMS=('art','fashion')
PERIODS=('before','after')
STATES=('Not Started','In Progress','Under Review','Completed','On Hold')

def today():
    return date.today().isoformat()

def valid_day(v):
    try:
        if date.fromisoformat(v).isoformat()!=v:
            raise ValueError
        return v
    except (TypeError,ValueError):
        abort(400,'Use a valid calendar date.')

def choice(k,options):
    v=field(k)
    if v not in options:
        abort(400,'Invalid '+k+'.')
    return v

def enrolled(u,d):
    return u['start']<=d and (not u['end'] or u['end']>d)

def team_on(u,d):
    changes=json.loads(u['groups'])
    return changes.get(max((k for k in changes if k<=d),default=''),'art')

def students():
    return rows("""SELECT u.id,u.login,coalesce(r.enrollment,u.login) AS "personId",u.name,u.role,u.mobile,
                   u.start,u."end",u.groups,u.active,d.device IS NOT NULL AS bound,d.browser,u.password!='' AS ready,
                   EXISTS(SELECT 1 FROM id_login WHERE student=u.id) AS "idLogin"
                   FROM users u LEFT JOIN roster_ids r ON r.student=u.id
                   JOIN users d ON d.id=coalesce(r.primary_student,u.id)
                   WHERE u.role!='admin' ORDER BY u.id""")

def device_owner(uid):
    # Only an explicit roster link can share a registration between team memberships.
    r=one('SELECT primary_student FROM roster_ids WHERE student=?',uid)
    return (r and r['primary_student']) or uid

def roster_for(d,t):
    return [u for u in students() if enrolled(u,d) and team_on(u,d)==t]

def audit_change(kind,detail,uid=None):
    event(kind,json.dumps(detail,ensure_ascii=False),student=uid)

@app.post('/api/account')
def account():
    require('admin')
    action=choice('action',('create','edit','remove','reset','register','access','password'))
    d=valid_day(g.body.get('day',today()))
    if action=='create':
        t=choice('team',TEAMS)
        uid=insert_id("""INSERT INTO users(name,login,password,role,mobile,start,groups,created)
                   VALUES(?,?,?,?,?,?,?,?)""",field('name'),login_id(),password(),choice('role',('leader','student')),
                   field('mobile',30,True),d,json.dumps({d:t}),now())
    else:
        uid=number('id')
        u=one('SELECT * FROM users WHERE id=?',uid)
        if not u or u['role']=='admin':
            abort(404)
        if action=='edit':
            if 'enrollment' in g.body:
                run('UPDATE roster_ids SET enrollment=? WHERE student=?',field('enrollment',64,True),uid)
            t=choice('team',TEAMS)
            changes=json.loads(u['groups'])
            if t!=team_on(u,d):
                changes[d]=t
            run('UPDATE users SET name=?,login=?,mobile=?,role=?,groups=? WHERE id=?',field('name'),login_id(),
                field('mobile',30,True),choice('role',('student','leader')),json.dumps(changes),uid)
        elif action=='remove':
            if not enrolled(u,d):
                abort(400,'Student is already removed for this date.')
            run('UPDATE users SET "end"=? WHERE id=?',d,uid)
        elif action=='reset':
            run('UPDATE users SET device=NULL,browser=NULL WHERE id=?',device_owner(uid))
        elif action=='register':
            device=one('SELECT * FROM device_requests WHERE student=? AND ts>?',uid,now()-900)
            if not device or device['ts']!=number('requested') or pairing_code(device['device'])!=g.body.get('pairing'):
                abort(409,'Device request changed or expired. Ask the student to request again.')
            if one('SELECT id FROM users WHERE device=? AND id!=?',device['device'],device_owner(uid)):
                abort(409,'Another student has registered this browser.')
            run('UPDATE users SET device=?,browser=? WHERE id=?',device['device'],device['browser'],device_owner(uid))
        elif action=='access':
            run('UPDATE users SET active=1-active WHERE id=?',uid)
        elif action=='password':
            run('UPDATE users SET password=? WHERE id=?',password(),uid)
            run('DELETE FROM id_login WHERE student=?',uid)
        run('DELETE FROM device_requests WHERE student=?',uid)
        run('DELETE FROM auth WHERE user_id=?',uid)
    audit_change('Account '+action,{k:v for k,v in g.body.items() if k not in ('password','mobile')},uid)
    return jsonify(ok=True)

@app.post('/api/device')
def request_device():
    require('student','leader')
    cookie=request.cookies.get('device')
    if not cookie: abort(400,'Enable cookies and sign in again.')
    uid=g.user['id']
    key=digest(cookie)
    if one('SELECT id FROM users WHERE device=? AND id!=?',key,device_owner(uid)):
        event('Alert','Registration request from another registered browser',student=uid)
        g.log_failure=True
        abort(403,'This browser is already registered to another student.')
    if USE_PG:
        run('''INSERT INTO device_requests(student,device,browser,ts) VALUES(?,?,?,?)
               ON CONFLICT (student) DO UPDATE SET device=EXCLUDED.device,browser=EXCLUDED.browser,ts=EXCLUDED.ts''',
            uid,key,request.user_agent.string[:350],now())
    else:
        run('INSERT OR REPLACE INTO device_requests VALUES(?,?,?,?)',uid,key,request.user_agent.string[:350],now())
    event('Device request','Pending verification',student=uid)
    return jsonify(ok=True,pairing=pairing_code(key))

@app.post('/api/update')
def team_update():
    require('leader')
    run('INSERT INTO updates(team,author,notes,ts) VALUES(?,?,?,?)',g.user['team'],g.user['id'],field('notes',1000),now())
    event('Team update',g.user['team'])
    return jsonify(ok=True)

@app.post('/api/password')
def change_password():
    require()
    uid=g.user['id']
    current=g.body.get('current')
    user=one('SELECT * FROM users WHERE id=?',uid)
    if not id_login(user,current) and (not isinstance(current,str) or len(current)>128 or not check_password_hash(user['password'],current)):
        abort(403,'Incorrect current password.')
    run('UPDATE users SET password=? WHERE id=?',password(),uid)
    run('DELETE FROM id_login WHERE student=?',uid)
    run('DELETE FROM auth WHERE user_id=? AND token!=?',uid,g.token)
    event('Password','Password updated')
    return jsonify(ok=True)

@app.post('/api/import')
def transfer():
    require('admin')
    if one("SELECT id FROM users WHERE role!='admin' LIMIT 1"):
        abort(409,'Transfer requires an empty student register to avoid overwriting records.')
    try:
        ids={}
        for p in g.body['roster']:
            old=int(p['id'])
            if old in ids or old<0:
                raise ValueError
            login=(p.get('personId') or f'STU-{old+1:04d}').strip()
            changes=p.get('groups') or {}
            if not re.fullmatch(r'[A-Za-z0-9_.@-]{1,64}',login):
                abort(400,'Change unsupported ID in the offline list first: '+login[:64])
            for k,t in changes.items():
                if k: valid_day(k)
                if t not in TEAMS: raise ValueError
            for k in ('start','end'):
                if p.get(k): valid_day(p[k])
            ids[old]=insert_id("""INSERT INTO users(name,login,role,password,mobile,start,"end",groups,created)
                VALUES(?,?,'student','',?,?,?,?,?)""",p['name'],login,p.get('mobile',''),p.get('start',''),
                p.get('end',''),json.dumps(changes),now())
            insert_ignore('INSERT INTO id_login(student) VALUES(?)',ids[old])
        for d,m in g.body['days'].items():
            valid_day(d)
            for old,uid in ids.items():
                vals=[1 if old in m[k] else 0 if old in m['recorded'][k] else None for k in PERIODS]
                run('INSERT INTO days VALUES(?,?,?,?,?)',d,uid,*vals,int(old in m['finished']))
        event('Imported',f"{len(ids)} students and {len(g.body['days'])} dates")
        return jsonify(ok=True)
    except (ValueError,KeyError,TypeError,AttributeError,*PROGRAMMING_ERROR):
        abort(400,'Invalid attendance backup. Export it from the original file.')

@app.post('/api/attendance')
def mark():
    require('admin')
    d=valid_day(field('day'))
    t=choice('team',TEAMS)
    action=choice('action',('finish','one','all'))
    ids=[u['id'] for u in roster_for(d,t)]
    if not ids: abort(400,'No students in this group.')
    if action!='finish':
        period=choice('period',PERIODS)
        val=number('present',0,1)
        target=number('student') if action=='one' else None
        if target and target not in ids: abort(409,'Student changed teams. Refresh and retry.')
    changes=[]
    for uid in ids:
        insert_ignore('INSERT INTO days(day,student) VALUES(?,?)',d,uid)
        old=one('SELECT before,after,finished FROM days WHERE day=? AND student=?',d,uid)
        if action=='finish':
            run('UPDATE days SET before=coalesce(before,0),after=coalesce(after,0),finished=1 WHERE day=? AND student=?',d,uid)
        else:
            value=val if not target or uid==target else old[period] or 0
            run(f'UPDATE days SET {period}=?,finished=0 WHERE day=? AND student=?',value,d,uid)
        new=one('SELECT before,after,finished FROM days WHERE day=? AND student=?',d,uid)
        if old!=new: changes.append([uid,old,new])
    audit_change('Attendance '+action,[d,t,changes])
    return jsonify(ok=True)

def upsert_session_mark(sid,uid,val):
    if USE_PG:
        run('''INSERT INTO session_marks(session_id,student,present) VALUES(?,?,?)
               ON CONFLICT (session_id,student) DO UPDATE SET present=EXCLUDED.present''',sid,uid,val)
    else:
        run('INSERT OR REPLACE INTO session_marks(session_id,student,present) VALUES(?,?,?)',sid,uid,val)

def ensure_fashion_teams():
    existing={r['id'] for r in rows('SELECT id FROM fashion_teams')}
    if not existing:
        fs_members=[u['id'] for u in students() if u['active'] and team_on(u,today())=='fashion']
        for i in range(1,11):
            lead=fs_members[i-1] if i-1<len(fs_members) else None
            insert_ignore('INSERT INTO fashion_teams(id,name,leader_id) VALUES(?,?,?)',i,f'Team {i}',lead)

def fashion_teams_list():
    ensure_fashion_teams()
    teams=rows('SELECT id,name,leader_id FROM fashion_teams ORDER BY id')
    members_rows=rows('SELECT team_id,student_id FROM fashion_team_members ORDER BY team_id,student_id')
    by_team={}
    for m in members_rows:
        by_team.setdefault(m['team_id'],[]).append(m['student_id'])
    for t in teams:
        t['members']=by_team.get(t['id'],[])
    return teams

@app.post('/api/fashion-team')
def manage_fashion_team():
    require('admin')
    ensure_fashion_teams()
    action=choice('action',('create','rename','delete','add_member','add_members','remove_member'))
    if action=='create':
        name=field('name',80)
        raw_lead=g.body.get('leader_id')
        lead=None
        if raw_lead not in (None,''):
            lead=number('leader_id')
            if not one("SELECT id FROM users WHERE id=? AND role!='admin'",lead):
                abort(400,'Select a valid student as team lead.')
        next_id=(one('SELECT coalesce(MAX(id),0) n FROM fashion_teams')['n'] or 0)+1
        run('INSERT INTO fashion_teams(id,name,leader_id) VALUES(?,?,?)',next_id,name,lead)
        audit_change('Fashion team created',{'team_id':next_id,'name':name,'leader_id':lead},lead)
        return jsonify(ok=True,id=next_id,fashionTeams=fashion_teams_list())
    tid=number('team_id',1,999999)
    if not one('SELECT id FROM fashion_teams WHERE id=?',tid):
        abort(404,'Team not found.')
    if action=='delete':
        run('DELETE FROM fashion_team_members WHERE team_id=?',tid)
        run('UPDATE tasks SET fashion_team_id=NULL WHERE fashion_team_id=?',tid)
        run('DELETE FROM fashion_teams WHERE id=?',tid)
        audit_change('Fashion team deleted',{'team_id':tid})
    elif action=='rename':
        name=field('name',80)
        raw_lead=g.body.get('leader_id')
        lead=None
        if raw_lead not in (None,''):
            lead=number('leader_id')
            if not one("SELECT id FROM users WHERE id=? AND role!='admin'",lead):
                abort(400,'Select a valid student as team lead.')
        run('UPDATE fashion_teams SET name=?,leader_id=? WHERE id=?',name,lead,tid)
        audit_change('Fashion team updated',{'team_id':tid,'name':name,'leader_id':lead},lead)
    elif action=='add_member':
        uid=number('student_id')
        if not one("SELECT id FROM users WHERE id=? AND role!='admin'",uid):
            abort(400,'Student not found.')
        insert_ignore('INSERT INTO fashion_team_members(team_id,student_id) VALUES(?,?)',tid,uid)
        audit_change('Fashion team member added',{'team_id':tid,'student_id':uid},uid)
    elif action=='add_members':
        raw=g.body.get('student_ids') or []
        if not isinstance(raw,list) or not raw:
            abort(400,'Select at least one student.')
        added=[]
        for item in raw:
            try:
                uid=int(item)
            except (TypeError,ValueError):
                abort(400,'Invalid student selection.')
            if not one("SELECT id FROM users WHERE id=? AND role!='admin'",uid):
                abort(400,'Student not found.')
            insert_ignore('INSERT INTO fashion_team_members(team_id,student_id) VALUES(?,?)',tid,uid)
            added.append(uid)
        audit_change('Fashion team members added',{'team_id':tid,'student_ids':added})
    elif action=='remove_member':
        uid=number('student_id')
        run('DELETE FROM fashion_team_members WHERE team_id=? AND student_id=?',tid,uid)
        audit_change('Fashion team member removed',{'team_id':tid,'student_id':uid},uid)
    return jsonify(ok=True,fashionTeams=fashion_teams_list())

@app.post('/api/session-mark')
def session_mark():
    require('admin')
    sid=number('session_id')
    s=session_by_id(sid)
    action=choice('action',('one','all'))
    val=number('present',0,1)
    d,team=s['day'],s['team']
    ids=[u['id'] for u in roster_for(d,team)]
    if not ids: abort(400,'No students in this group.')
    if action=='one':
        target=number('student')
        if target not in ids: abort(409,'Student changed teams. Refresh and retry.')
        targets=[target]
    else:
        targets=ids
    for uid in targets:
        upsert_session_mark(sid,uid,val)
        if val==1:
            insert_ignore('INSERT INTO days(day,student) VALUES(?,?)',d,uid)
            record=one('SELECT before,after FROM days WHERE day=? AND student=?',d,uid)
            col='before' if not record or record['before']!=1 else 'after'
            run(f'UPDATE days SET {col}=1 WHERE day=? AND student=?',d,uid)
    audit_change('Session attendance '+action,[sid,s.get('name') or s['period'],len(targets),val])
    return jsonify(ok=True)

@app.post('/api/session')
def change_session():
    require('admin')
    action=choice('action',('start','pause','resume','stop'))
    if action=='start':
        d=valid_day(field('day'))
        team=choice('team',TEAMS)
        sname=field('name',80,True)
        raw_period=g.body.get('period')
        if sname:
            period=raw_period if raw_period in PERIODS else 'before'
            run("UPDATE sessions SET state='stopped' WHERE day=? AND team=? AND LOWER(coalesce(name,''))=LOWER(?)",d,team,sname)
        else:
            period=choice('period',PERIODS)
            run("UPDATE sessions SET state='stopped' WHERE day=? AND team=? AND period=?",d,team,period)
        if not roster_for(d,team): abort(400,'Add participants to this team first.')
        raw_min=g.body.get('minutes')
        raw_ttl=g.body.get('ttl')
        deadline=now()+60*number('minutes',1,480) if raw_min not in (None,'') else now()+365*86400
        ttl=number('ttl',15,180) if raw_ttl not in (None,'') else 0
        sid=insert_id("""INSERT INTO sessions(team,day,period,deadline,ttl,state,name)
                VALUES(?,?,?,?,?,'active',?)""",team,d,period,deadline,ttl,sname)
    else:
        sid=number('id')
        s=session_by_id(sid)
        if s['deadline']<=now() or s['state']=='stopped' or (action=='resume' and s['state']!='paused') or (action=='pause' and s['state']!='active'):
            abort(409,'This session has changed or expired.')
        run('UPDATE sessions SET state=?,generation=generation+1 WHERE id=?',{'pause':'paused','resume':'active','stop':'stopped'}[action],sid)
    event('QR session',action,sid)
    return jsonify(id=sid)

def session_by_id(sid):
    s=one('SELECT * FROM sessions WHERE id=?',sid)
    if not s: abort(404)
    return s


def live(s):
    return s['state']=='active' and now()<s['deadline']

def qr_value(s):
    slot=now()//s['ttl'] if s['ttl'] else 0
    return signer.dumps([s['id'],s['generation'],slot])

# A valid camera scan may need time for sign-in and first-device approval.
# The continuation is bound to this browser, not usable as a new QR.
continuations=URLSafeSerializer(secret_bytes,salt='scan-sign-in',signer_kwargs={'digest_method':hashlib.sha256})

@app.post('/api/scan-start')
def scan_start():
    try:
        sid,generation,slot=signer.loads(field('token',512))
    except (BadData,ValueError,TypeError):
        abort(400,'Invalid attendance code.')
    s=session_by_id(sid)
    if not live(s) or generation!=s['generation'] or (s['ttl'] and slot!=now()//s['ttl']):
        abort(410,'This code has already been used or expired. Scan the current QR code.')
    # Atomically claim this QR code so the admin screen rotates immediately
    # and no other user can open the same code.
    claimed=run("UPDATE sessions SET generation=generation+1 WHERE id=? AND generation=? AND state='active' AND deadline>?",
                sid,generation,now()).rowcount
    if not claimed:
        abort(410,'This code has already been scanned. Scan the current QR code.')
    cookie=request.cookies.get('device') or secrets.token_urlsafe(32)
    device=digest(cookie)
    tid=secrets.token_urlsafe(16)
    deadline=min(now()+(600 if not s['ttl'] else 180),s['deadline'])
    run('DELETE FROM tickets WHERE deadline<=?',now()-3600)
    run('INSERT INTO tickets(id,session_id,device,deadline,used) VALUES(?,?,?,?,0)',tid,sid,device,deadline)
    response=jsonify(ticket=continuations.dumps([tid,sid,generation,device,deadline]),
                     day=s['day'],team=s['team'],period=s['period'],name=s.get('name') or '')
    response.set_cookie('device',cookie,max_age=31536000,httponly=True,secure=not g.local,samesite='Lax')
    return response

@app.get('/api/qr/<int:sid>')
def qr(sid):
    require('admin')
    s=session_by_id(sid)
    if not live(s):
        abort(409,'Session not active.')
    token=qr_value(s)
    out=io.BytesIO()
    qrcode.make(PUBLIC+'/#check='+token,box_size=10,border=4).save(out,format='PNG')
    out.seek(0)
    return send_file(out,mimetype='image/png')


@app.post('/api/check')
def check():
    require('student','leader')
    uid=g.user['id']
    ua=request.headers.get('User-Agent','')[:350]
    osname='Android' if 'Android' in ua else 'iOS' if re.search(r'iPhone|iPad|iPod',ua) else 'Desktop / other'
    cookie=request.cookies.get('device','')
    device=digest(cookie)
    lat=lng=None
    if 'lat' in g.body:
        try:
            lat,lng=round(float(g.body['lat']),3),round(float(g.body['lng']),3)
        except (ValueError,KeyError,TypeError,OverflowError):
            abort(400)
        if not (-90<=lat<=90 and -180<=lng<=180):
            abort(400)
    sid=None
    def log(result):
        run('''INSERT INTO scans(ts,session_id,user_id,device,ip,os,browser,latitude,longitude,result)
               VALUES(?,?,?,?,?,?,?,?,?,?)''',now(),sid,uid,device,g.ip,osname,ua,lat,lng,result)
    def reject(msg,code=403,flag=False):
        log(msg)
        if flag:
            event('Alert',msg,sid,uid)
        g.log_failure=True
        abort(code,msg)
    if one('SELECT count(*) n FROM scans WHERE user_id=? AND ts>?',uid,now()-60)['n']>=12:
        abort(429,'Wait a minute before scanning again.')
    ticket=field('ticket',512,True)
    tid=None
    try:
        if ticket:
            tid,sid,gen,bound,deadline=continuations.loads(ticket)
            if bound!=device or not cookie or deadline<=now():
                reject('Sign-in window expired. Scan the current QR code.',410)
            trow=one('SELECT * FROM tickets WHERE id=?',tid)
            if not trow or trow['used'] or trow['session_id']!=sid or trow['device']!=device or trow['deadline']<=now():
                reject('This code has already been used or expired. Scan the current QR code.',410)
        else:
            sid,gen,slot=signer.loads(field('token',512))
    except (BadData,ValueError,TypeError):
        reject('Invalid QR code.',403,True)
    s=session_by_id(sid)
    if not live(s) or (not ticket and (gen!=s['generation'] or (s['ttl'] and slot!=now()//s['ttl']))):
        reject('Code expired or session unavailable. Scan the current code.',410)
    if not ticket:
        claimed=run("UPDATE sessions SET generation=generation+1 WHERE id=? AND generation=? AND state='active' AND deadline>?",
                    sid,gen,now()).rowcount
        if not claimed:
            reject('This code has already been scanned. Scan the current QR code.',410)
    d=s['day']
    period=s['period']
    if not enrolled(g.user,d) or team_on(g.user,d)!=s['team'] or g.user['team']!=s['team']:
        reject('This session belongs to another team.',403,True)
    record=one('SELECT * FROM days WHERE day=? AND student=?',d,uid)
    owner=one('SELECT id FROM users WHERE device=?',device)
    primary=device_owner(uid)
    registered=one('SELECT device FROM users WHERE id=?',primary)['device']
    if not cookie or (registered and registered!=device) or (owner and owner['id']!=primary):
        reject('Device mismatch. Ask your administrator to review device registration.',403,True)
    sname=s.get('name') or ''
    label=sname or (period+' break')
    if sname:
        prior=one("SELECT id FROM scans WHERE session_id=? AND user_id=? AND result='Present' LIMIT 1",sid,uid)
        if prior:
            reject(f'Your attendance is already marked for {d} · {label}.',409)
    else:
        prior=one("""SELECT scans.id FROM scans JOIN sessions ON sessions.id=scans.session_id
                     WHERE scans.user_id=? AND scans.result='Present'
                     AND sessions.day=? AND sessions.period=? LIMIT 1""",uid,d,period)
        if prior or (record and (record[period] or record['finished'])):
            reject(f'Your attendance is already marked for {d} · {label}.',409)
    if tid:
        closed=run('UPDATE tickets SET used=1 WHERE id=? AND used=0',tid).rowcount
        if not closed:
            reject('This code has already been used. Scan the current QR code.',410)
    if one('SELECT id FROM scans WHERE session_id=? AND ip=? AND user_id!=? AND result=?',sid,g.ip,uid,'Present'):
        event('Alert','Shared IP address. Check for shared Wi-Fi before taking action.',sid,uid)
    if one("SELECT id FROM scans WHERE user_id=? AND ip!=? AND ts>? AND result='Present'",uid,g.ip,now()-600):
        event('Alert','Network changed within ten minutes.',sid,uid)
    run('UPDATE users SET device=?,browser=? WHERE id=?',device,osname+' · '+ua,primary)
    run('DELETE FROM device_requests WHERE student=?',uid)
    # Keep the other period and all existing manual marks intact.
    insert_ignore('INSERT INTO days(day,student) VALUES(?,?)',d,uid)
    target_col=period
    if sname and record and record['before']==1 and not record['after']:
        target_col='after'
    run(f'UPDATE days SET {target_col}=1 WHERE day=? AND student=?',d,uid)
    log('Present')
    upsert_session_mark(sid,uid,1)
    event('Check-in',f'{d} {label} changed to present',sid,uid)
    return jsonify(day=d,period=period,session=sname,team=s['team'],ts=now(),name=g.user['name'],login=g.user['login'])




def file_in():
    f=request.files.get('file')
    if not f or not f.filename: return None
    data=f.read(5*1024*1024+1)
    if len(data)>5*1024*1024: abort(413,'Maximum attachment size is 5 MB.')
    ext=f.filename.lower().split('.')[-1]
    if ext=='pdf':
        if not data.startswith(b'%PDF-'): abort(400,'Invalid PDF.')
    elif ext in ('png','jpg','jpeg','webp'):
        from PIL import Image
        try:
            img=Image.open(io.BytesIO(data))
            if img.width*img.height>24000000 or img.format not in ('PNG','JPEG','WEBP'):
                raise ValueError
            img.verify()
        except Exception:
            abort(400,'Invalid or oversized image.')
    else:
        abort(400,'Upload a PDF, PNG, JPEG or WebP file.')
    return insert_id('INSERT INTO files(name,content) VALUES(?,?)','attachment.'+ext,data)

def task_by_id(tid):
    t=one('SELECT * FROM tasks WHERE id=? AND deleted=0',tid)
    if not t: abort(404)
    return t

def eligible(t,people):
    selected=json.loads(t['assigned'])
    ftid=t.get('fashion_team_id')
    scope=t.get('scope') or t['team']
    if ftid:
        mem={r['student_id'] for r in rows('SELECT student_id FROM fashion_team_members WHERE team_id=?',ftid)}
        return [u for u in people if u['active'] and enrolled(u,today()) and u['id'] in mem
                and (not selected or u['id'] in selected)]
    if scope=='all':
        return [u for u in people if u['active'] and enrolled(u,today())
                and (not selected or u['id'] in selected)]
    return [u for u in people if u['active'] and enrolled(u,today()) and team_on(u,today())==t['team']
            and (not selected or u['id'] in selected)]

def allowed(t,uid):
    return any(u['id']==uid for u in eligible(t,students()))

@app.post('/api/task')
def change_task():
    require('admin')
    action=choice('action',('create','edit','delete'))
    t=None if action=='create' else task_by_id(number('id'))
    if action=='delete':
        run('UPDATE tasks SET deleted=1 WHERE id=?',t['id'])
        event('Task deleted',str(t['id'])+' '+t['title'])
        return jsonify(ok=True)
    raw_team=choice('team',('art','fashion','all'))
    raw_ft=g.body.get('fashion_team_id')
    ftid=None
    if raw_ft not in (None,''):
        ftid=number('fashion_team_id',1,999999)
        scope='fashion'
        team='fashion'
    else:
        scope=raw_team
        team='fashion' if raw_team=='all' else raw_team
    start=valid_day(field('start'))
    deadline=valid_day(field('deadline'))
    if deadline<start: abort(400,'Deadline must be on or after the start date.')
    try:
        assigned=sorted(set(int(v) for v in field('assigned',20000,True).split(',') if v))
    except ValueError:
        abort(400,'Invalid student selection.')
    if ftid:
        ids={r['student_id'] for r in rows('SELECT student_id FROM fashion_team_members WHERE team_id=?',ftid)}
    elif scope=='all':
        ids={u['id'] for u in students() if enrolled(u,today()) and u['active']}
    else:
        ids={u['id'] for u in roster_for(today(),team) if u['active']}
    if not set(assigned)<=ids: abort(400,'Select active members of this team.')
    reference=file_in() or (t and t['reference'])
    selected=json.dumps(assigned)
    vals=(field('title',120),field('description',3000),team,choice('priority',('Low','Normal','High','Urgent')),
          start,deadline,selected,choice('status',('Not Started','In Progress','On Hold')),reference,ftid,scope)
    if t:
        changed=t['team']!=team or t['assigned']!=selected or t.get('fashion_team_id')!=ftid or (t.get('scope') or t['team'])!=scope
        tid=t['id']
        run('''UPDATE tasks SET title=?,description=?,team=?,priority=?,start=?,deadline=?,assigned=?,status=?,
               reference=?,fashion_team_id=?,scope=?,version=version+? WHERE id=?''',*vals,int(changed),tid)
    else:
        tid=insert_id('''INSERT INTO tasks(title,description,team,priority,start,deadline,assigned,status,reference,fashion_team_id,scope)
                   VALUES(?,?,?,?,?,?,?,?,?,?,?)''',*vals)
    audit_change('Task '+action,[tid,vals])
    return jsonify(id=tid)

@app.post('/api/work')
def submit():
    require()
    t=task_by_id(number('id'))
    admin=g.user['role']=='admin'
    uid=number('student') if admin else g.user['id']
    if not allowed(t,uid): abort(403,'This assignment is unavailable.')
    if number('version')!=t['version']: abort(409,'Assignment changed. Refresh first.')
    last=one('SELECT * FROM work WHERE task=? AND version=? AND student=? ORDER BY id DESC LIMIT 1',t['id'],t['version'],uid)
    prior=last['status'] if last else t['status']
    if number('previous',0)!=(last['id'] if last else 0): abort(409,'Progress has changed. Refresh first.')
    if admin:
        status=choice('status',('Completed','In Progress','On Hold','Not Started'))
        if status=='Completed' and prior!='Under Review':
            abort(409,'Only submitted work can be approved.')
    else:
        if prior in ('Completed','Under Review') or t['start']>today() or t['status']=='On Hold':
            abort(409,'This assignment is closed, on hold or awaiting review.')
        status=choice('status',('In Progress','Under Review','On Hold','Not Started'))
    notes=field('notes',3000)
    run('INSERT INTO work(task,student,actor,status,notes,attachment,ts,version) VALUES(?,?,?,?,?,?,?,?)',
        t['id'],uid,g.user['id'],status,notes,file_in(),now(),t['version'])
    event('Task progress',f"#{t['id']} {prior} to {status}",student=uid)
    return jsonify(ok=True)

@app.get('/api/file/<int:fid>')
def attachment(fid):
    require()
    if g.user['role']!='admin':
        t=one('SELECT * FROM tasks WHERE reference=? AND deleted=0',fid)
        if not t:
            t=one('''SELECT t.* FROM tasks t JOIN work w ON w.task=t.id AND w.version=t.version
                     WHERE w.student=? AND w.attachment=? AND t.deleted=0''',g.user['id'],fid)
        if not t or not allowed(t,g.user['id']): abort(403)
    f=one('SELECT * FROM files WHERE id=?',fid)
    if not f: abort(404)
    return send_file(io.BytesIO(bytes(f['content'])),as_attachment=True,download_name=f['name'],mimetype='application/octet-stream')

def tasks_for(people):
    admin=g.user['role']=='admin'
    leader=g.user['role']=='leader'
    result=[]
    stats={t:[0,0] for t in TEAMS}
    for t in rows('SELECT * FROM tasks WHERE deleted=0 ORDER BY deadline,id'):
        members=eligible(t,people)
        if not admin and not any(u['id']==g.user['id'] for u in members) and t['team']!=g.user['team']: continue
        history=rows('''SELECT w.*,u.name author,s.name participant FROM work w
            JOIN users u ON u.id=w.actor JOIN users s ON s.id=w.student WHERE task=? ORDER BY w.id DESC''',t['id'])
        current={}
        for w in history:
            if w['version']==t['version']:current.setdefault(w['student'],w)
        progress=[]
        for u in members:
            w=current.get(u['id'],{})
            progress.append(dict(id=u['id'],name=u['name'],status=w.get('status',t['status']),
                                 previous=w.get('id',0),ts=w.get('ts')))
        done=sum(p['status']=='Completed' for p in progress)
        n=len(progress)
        t['progress']=round(done*100/n,2) if n else 0
        statuses=[p['status'] for p in progress]
        t['stage']=('Completed' if n and done==n else 'On Hold' if t['status']=='On Hold' else
                    'Under Review' if 'Under Review' in statuses else
                    'In Progress' if done or 'In Progress' in statuses else
                    'On Hold' if 'On Hold' in statuses else t['status'])
        stats[t['team']][0]+=1
        stats[t['team']][1]+=int(t['stage']=='Completed')
        own=[p for p in progress if p['id']==g.user['id']]
        if not admin and not leader and not own: continue
        t['members']=progress if admin or leader else own
        t['history']=history if admin else [w for w in history if w['student']==g.user['id'] and w['version']==t['version']]
        if not admin:
            t['assigned']='[]'
            if not own:t['reference']=None
        result.append(t)
    return result,stats

@app.get('/api/state')
def state():
    if not g.user: return jsonify(user=None,setup=setup_allowed())
    admin=g.user['role']=='admin'
    all_people=students()
    tasks,stats=tasks_for(all_people)
    people=all_people if admin else [u for u in all_people if u['id']==g.user['id']]
    for p in people:
        p['groups']=json.loads(p['groups'])
    out=dict(user=g.user,people=people,tasks=tasks,stats=stats,now=now(),today=today(),local=PUBLIC==LOCAL,
             fashionTeams=fashion_teams_list())
    out['updates']=rows('''SELECT a.team,u.name,a.notes,a.ts FROM updates a JOIN users u ON u.id=a.author
        WHERE ? OR a.team=? ORDER BY a.id DESC LIMIT 40''',admin,g.user['team'])
    if admin:
        out['mobileUrl']=PUBLIC
        out['instance']=instance
        out['requests']=rows('SELECT student,browser,ts,device FROM device_requests WHERE ts>?',now()-900)
        for r in out['requests']:
            r['pairing']=pairing_code(r.pop('device'))
        out.update(days=rows('SELECT * FROM days'),sessions=rows("SELECT * FROM sessions WHERE deadline>? AND state!='stopped' ORDER BY id DESC",now()),
            sessionHistory=rows("""SELECT s.id,s.day,s.team,s.period,s.name,s.state,s.deadline,s.ttl,
                (SELECT count(*) FROM scans WHERE session_id=s.id AND result='Present') scanned
                FROM sessions s ORDER BY s.id DESC LIMIT 50"""),
            daySessions=rows('SELECT id,day,team,period,name,state FROM sessions ORDER BY id ASC'),
            sessionMarks=rows('SELECT session_id,student,present FROM session_marks'),
            events=rows('SELECT * FROM events ORDER BY id DESC LIMIT 200'),
            alerts=rows("SELECT * FROM events WHERE kind='Alert' ORDER BY id DESC LIMIT 20"),
            scans=rows('SELECT * FROM scans ORDER BY id DESC LIMIT 100'))
    else:
        out['days']=rows('SELECT * FROM days WHERE student=?',g.user['id'])
        out['daySessions']=rows('SELECT id,day,team,period,name,state FROM sessions WHERE team=? ORDER BY id ASC',g.user['team'])
        out['sessionMarks']=rows('SELECT session_id,student,present FROM session_marks WHERE student=?',g.user['id'])
    return jsonify(out)

@app.get('/api/report.pdf')
def task_pdf():
    require('admin')
    from reportlab.lib import colors
    from reportlab.lib.pagesizes import landscape,A4
    from reportlab.lib.styles import ParagraphStyle
    from reportlab.platypus import SimpleDocTemplate,LongTable,Paragraph
    from reportlab.pdfbase import pdfmetrics
    from reportlab.pdfbase.ttfonts import TTFont
    from xml.sax.saxutils import escape
    font='Helvetica'
    for path in ('C:/Windows/Fonts/arial.ttf','/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'):
        if Path(path).exists():
            pdfmetrics.registerFont(TTFont('Roster',path))
            font='Roster'
            break
    style=ParagraphStyle('text',fontName=font,fontSize=9,leading=12)
    team=request.args.get('team','')
    uid=request.args.get('student',type=int)
    mode=request.args.get('mode','')
    out=io.BytesIO()
    doc=SimpleDocTemplate(out,pagesize=landscape(A4),leftMargin=24,rightMargin=24,topMargin=26,bottomMargin=26)
    items=[['Team','Task','Student','Status','Deadline','Performance','Activity / feedback']]
    for t in tasks_for(students())[0]:
        if team and team!=t['team']: continue
        parts=t['history'] if mode=='history' else t['members'] or [dict(id=None,name='Unassigned',status=t['stage'])]
        for p in parts:
            if uid and uid!=p.get('student',p['id']):continue
            done=p['status']=='Completed'
            late=t['deadline']<(datetime.fromtimestamp(p['ts']).date().isoformat() if done else today())
            if (mode=='completed' and not done) or (mode=='pending' and done) or (mode=='overdue' and (done or not late)):continue
            notes=(datetime.fromtimestamp(p['ts']).isoformat(' ',timespec='minutes')+' '+p['author']+' | '+p['notes']) if mode=='history' else str(t['progress'])+'% approved'
            vals=['Art & Craft' if t['team']=='art' else 'Fashion Show',t['title'],p.get('participant',p.get('name')),p['status'],t['deadline'],
                  ('Late' if late else 'On time') if done else ('Overdue' if late else 'Open'),notes]
            items.append([Paragraph(escape(str(v)),style) for v in vals])
    tab=LongTable(items,colWidths=[83,126,112,84,76,80,202],repeatRows=1,splitInRow=1)
    tab.setStyle([('BACKGROUND',(0,0),(-1,0),colors.HexColor('#493594')),('TEXTCOLOR',(0,0),(-1,0),colors.white),
                  ('ROWBACKGROUNDS',(0,1),(-1,-1),[colors.white,colors.HexColor('#F4F2FF')])])
    doc.build([Paragraph('Task report · '+escape(mode or 'All assignments'),ParagraphStyle('title',fontName=font,fontSize=18,leading=30)),tab])
    out.seek(0)
    return send_file(out,as_attachment=True,download_name='task-report.pdf')

# Use the original markup and ExcelJS build for the shared and offline pages.
source=(ROOT/'index.html').read_text(encoding='utf-8-sig')
head,rest=source.split('<script>',1)
excel,original=rest.rsplit('<script>',1)
excel=excel.split('</script>')[0]
original=original.split('</script>')[0]
original=re.sub(r'const names = \[.*?\];','const names = [];',original,count=1,flags=re.S)
page=head.replace('</head>','<link rel="stylesheet" href="/assets/smart.css"></head>').replace('<body>','<body class="starting">')
page+='<script src="/excel.js"></script><script src="/assets/jsQR.js"></script><script src="/attendance.js"></script><script src="/assets/dashboard.js"></script></body></html>'

@app.get('/excel.js')
def excel_lib():
    return Response(excel,mimetype='application/javascript')

@app.get('/attendance.js')
def common():
    return Response(original,mimetype='application/javascript')

def student_gateway(environ,start_response):
    # This listener is exclusively for the Cloudflare connector. Never trust
    # the caller's Host header to choose the admin interface.
    from ipaddress import ip_address
    if PUBLIC==LOCAL:
        start_response('503 Service Unavailable',[])
        return [b'Mobile access disabled']
    environ['HTTP_HOST']=urlsplit(PUBLIC).netloc
    environ['wsgi.url_scheme']='https'
    try:
        environ['REMOTE_ADDR']=str(ip_address(environ.get('HTTP_CF_CONNECTING_IP','')))
    except ValueError:
        environ['REMOTE_ADDR']='unknown'
    return app(environ,start_response)

if __name__=='__main__':
    from waitress import serve
    print('Attendance dashboard:',LOCAL,flush=True)
    # Only trust a single local reverse proxy that overwrites incoming forwarding headers.
    options={}
    if os.getenv('ATTENDANCE_TRUST_PROXY')=='1':
        options=dict(trusted_proxy='*',trusted_proxy_headers={'x-forwarded-for','x-forwarded-proto'},trusted_proxy_count=1)
    elif PUBLIC!=LOCAL and os.getenv('ATTENDANCE_QUICK')=='1':
        from threading import Thread
        from waitress import create_server
        gateway=create_server(student_gateway,host='127.0.0.1',port=8766,
                              max_request_body_size=app.config['MAX_CONTENT_LENGTH'])
        Thread(target=gateway.run,daemon=True).start()
        print('Student address:',PUBLIC,flush=True)
    elif PUBLIC!=LOCAL:
        options=dict(trusted_proxy='127.0.0.1',trusted_proxy_headers={'x-forwarded-for','x-forwarded-proto'},trusted_proxy_count=1)
    serve(app,host=HOST,port=PORT,max_request_body_size=app.config['MAX_CONTENT_LENGTH'],**options)

