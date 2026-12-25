import os,threading,subprocess
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from urllib.parse import parse_qs,urlparse
from playwright.sync_api import sync_playwright
fixture=subprocess.Popen(['node','tests/fixture.mjs'],stdout=subprocess.PIPE,text=True)
try:
 for line in fixture.stdout:
  if 'Test database ready' in line:break
 else:raise Exception('Startup failed')
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--disable-gpu','--disable-dev-shm-usage'])
  url='http://127.0.0.1:3710/'
  def page():
   x=b.new_page(viewport={'width':1440,'height':900})
   x.set_default_timeout(13000)
   x.on('pageerror',lambda e:print(e))
   x.on("response",lambda r:print(r.status,r.url) if r.status>=400 else None)
   x.goto(url,wait_until='networkidle')
   return x
  def login(x,email):
   x.get_by_text("Create a free account").click()
   x.fill('[name=email]',email+'@test.invalid')
   x.fill('[name=password]','testonly')
   x.get_by_text('Create account',exact=True).click()
  x=page()
  if os.getenv("ORBIT_SHOT"):x.screenshot(path=os.environ["ORBIT_SHOT"])
  redirect=x.request.get(url+'api/orbit?op=google',max_redirects=0)
  target=urlparse(redirect.headers['location'])
  assert target.hostname=='accounts.google.com'
  q=parse_qs(target.query)
  assert q['redirect_uri']==[url+'api/orbit?op=callback'] and q['state']
  print('Google redirect and state passed')
  x.goto(url)
  login(x,'a')
  x.locator('.empty .primary').click()
  x.locator('dialog input').fill('Final project')
  x.locator('dialog .primary').click()
  x.locator('.banner').click()
  link=x.locator('dialog input').input_value()
  x.keyboard.press("Escape")
  y=page()
  y.goto(link)
  login(y,'b')
  y.locator('dialog .primary').click()
  for source,target,message in [(x,y,'Hello from A'),(y,x,'Reply from B')]:
   source.locator('textarea').fill(message)
   source.locator('textarea').press('Enter')
   target.get_by_text(message,exact=True).wait_for()
  y.reload()
  y.get_by_text('Hello from A',exact=True).wait_for()
  print('Two isolated sessions, invite, two-way messages and reload passed')
  def rpc(page,op,**fields):
   result=page.request.post(url+'api/orbit',data={'op':op,'p':fields})
   assert result.ok,(op,result.text())
   return result.json()
  meta=rpc(x,'sync')
  room=meta['rooms'][0]['id']
  ids=[m['id'] for m in meta['people']]
  assert len(ids)==2
  for page,key in [(x,'peerA'),(y,'peerB')]:
   rpc(page,'pulse',room=room,key=key,voice='Lounge')
  rpc(x,'signal',key='peerA',room=room,to='peerB',sdp={'type':'offer','sdp':'fixture'})
  events=rpc(y,'pulse',room=room,key='peerB',voice='Lounge')['events']
  assert events[0]['from']=='peerA'
  rpc(x,'send',room=room,channel='general',body='',filename='test.txt',file='data:text/plain;base64,SGVsbG8=')
  file=rpc(y,'sync',room=room,channel='general')['posts'][-1]['file']
  path=url+'api/orbit?op=file&id='+file
  assert y.request.get(path).body()==b'Hello'
  rpc(y,'logout')
  assert y.request.get(path).status==401
  rpc(y,'login',email='b@test.invalid',password='testonly')
  assert y.request.get(path).body()==b'Hello'
  print('Signaling, attachment, logout, login and access control passed')
  b.close()
finally:
 fixture.terminate()
 fixture.wait(timeout=15)
