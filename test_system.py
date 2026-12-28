"""Integration test using isolated data. Run python test_system.py."""
import os,tempfile,io,secrets,unittest
from unittest.mock import patch
import cv2,numpy as np

sandbox=tempfile.TemporaryDirectory()
os.environ['ATTENDANCE_DATA']=sandbox.name
os.environ.pop('ATTENDANCE_URL',None)
import server as app

class Flow(unittest.TestCase):
    def test_flow(self):
        self.clock=1800000000
        with patch.object(app,'now',lambda:self.clock):
            self.flow()

    def flow(self):
        pw=secrets.token_hex(14)
        day=app.today()
        def call(c,path,expected=200,**body):
            upload='file' in body
            r=c.open('/api/'+path,method='POST' if body else 'GET',json=None if upload else body or None,
                data=body if upload else None,base_url=app.LOCAL,headers={'Origin':app.LOCAL})
            self.assertEqual(r.status_code,expected,(path,r.get_json(silent=True)))
            return r.get_json() if r.is_json else r.data
        admin,a,b,c,lead=[app.app.test_client() for _ in range(5)]
        call(admin,'login',setup=True,name='Admin',login='admin',password=pw)
        call(admin,'import',roster=[dict(id=1,name='Original',start='',personId='a',mobile='001')],days={
            '2026-01-01':dict(before=[1],after=[],finished=[1],recorded=dict(before=[1],after=[1]))})
        call(admin,'account',action='password',id=2,password=pw)
        for login,team in [('b','art'),('c','fashion'),('lead','art')]:
            call(admin,'account',action='create',login=login,team=team,name=login,password=pw,role='leader' if login=='lead' else 'student')
        for client,name in [(a,'a'),(b,'b'),(c,'c'),(lead,'lead')]:
            call(client,'login',login=name,password=pw)
        self.assertEqual(call(a,'state')['days'][0]['before'],1)
        self.assertEqual(len(call(a,'state')['people']),1)
        call(a,'account',403,action='remove',id=3)
        call(lead,'attendance',403,action='finish',day=day,team='art')
        call(a,'update',403,notes='Not a leader')
        call(lead,'update',notes='Studio is open')
        self.assertEqual(call(a,'state')['updates'][0]['notes'],'Studio is open')
        self.assertFalse(call(c,'state')['updates'])
        call(c,'device',request=True)
        request=call(admin,'state')['requests'][0]
        call(admin,'account',action='register',id=4,requested=request['ts'],pairing=request['pairing'])
        call(c,'login',login='c',password=pw)
        self.assertTrue(call(c,'state')['people'][0]['bound'])
        call(admin,'account',400,action='create',login='bad',team='other',name='bad',role='student',password=pw)
        def start(period):
            return call(admin,'session',action='start',team='art',period=period,day=day,minutes=30,ttl=60)['id']
        def code(sid):
            png=call(admin,'qr/'+str(sid))
            img=cv2.imdecode(np.frombuffer(png,np.uint8),cv2.IMREAD_GRAYSCALE)
            url=cv2.QRCodeDetector().detectAndDecode(img)[0]
            self.assertTrue(url.startswith(app.LOCAL+'/#check='))
            return url.split('=')[1]
        sid=start('before')
        call(a,'qr/1',403)
        old=code(sid)
        self.clock+=61
        call(a,'check',410,token=old)
        old=code(sid)
        call(admin,'session',action='pause',id=sid)
        call(a,'check',410,token=old)
        call(admin,'session',action='resume',id=sid)
        call(a,'check',410,token=old)
        token=code(sid)
        ticket=call(a,'scan-start',token=token)['ticket']
        call(b,'check',410,ticket=ticket)
        self.clock+=61
        call(b,'scan-start',410,token=token)
        token=code(sid)
        call(c,'check',403,token=token)
        call(a,'check',ticket=ticket,student=3,lat=23.56789,lng=74.01234)
        call(a,'check',409,token=token)
        self.assertFalse(call(b,'state')['days'])
        call(a,'logout',action='logout')
        call(a,'login',login='b',password=pw)
        call(a,'check',403,token=token)
        call(b,'check',token=token)
        call(a,'logout',action='logout')
        call(a,'login',login='a',password=pw)
        after=start('after')
        call(a,'check',token=code(after))
        r=next(r for r in call(a,'state')['days'] if r['day']==day)
        self.assertEqual((r['before'],r['after']),(1,1))
        call(admin,'session',action='stop',id=sid)
        call(b,'check',410,token=token)
        replacement=start('before')
        call(admin,'attendance',team='art',day=day,action='one',student=2,period='before',present=0)
        call(a,'check',409,token=code(replacement))
        call(admin,'attendance',team='art',action='finish',day=day)
        self.assertEqual(call(b,'state')['days'][0]['after'],0)
        task=dict(action='create',title='Decor',description='Build',team='art',priority='Normal',start=day,deadline=day,status='Not Started',assigned='2')
        call(admin,'task',400,**dict(task,assigned='4'))
        call(lead,'task',403,**task)
        tid=call(admin,'task',**task,file=(io.BytesIO(b'%PDF-1.4 test'),'ref.pdf'))['id']
        self.assertEqual(len(call(lead,'state')['tasks']),1)
        for client in (b,c):
            self.assertEqual(call(client,'state')['tasks'],[])
            call(client,'file/1',403)
            call(client,'work',403,id=tid,status='Under Review',version=1,previous=0,notes='x')
        call(a,'file/1')
        update=dict(id=tid,version=1,previous=0,student=3,notes='my work',status='Under Review')
        call(a,'work',400,**dict(update,status='Completed'))
        call(a,'work',**update,file=(io.BytesIO(b'%PDF-1.4 test'),'work.pdf'))
        call(c,'file/2',403)
        call(admin,'file/2')
        call(admin,'work',**dict(update,student=2,status='In Progress',previous=1))
        call(a,'work',**dict(update,previous=2))
        call(admin,'work',**dict(update,student=2,status='Completed',previous=3))
        state=call(admin,'state')
        self.assertEqual(state['stats']['art'],[1,1])
        self.assertGreaterEqual(len(state['alerts']),3)
        self.assertEqual(state['tasks'][0]['progress'],100)
        self.assertTrue(call(admin,'report.pdf?mode=history').startswith(b'%PDF'))
        call(lead,'report.pdf',403)
        call(admin,'work',**dict(update,student=2,status='In Progress',previous=4))
        call(admin,'task',**dict(task,action='edit',assigned='',id=tid,team='fashion'))
        self.assertFalse(call(a,'state')['tasks'])
        self.assertEqual(call(c,'state')['tasks'][0]['progress'],0)
        call(admin,'task',action='delete',id=tid)
        self.assertFalse(call(c,'state')['tasks'])
        call(admin,'account',action='access',id=3)
        call(b,'check',401,token=token)
if __name__=='__main__':unittest.main()
