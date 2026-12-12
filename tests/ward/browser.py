from playwright.sync_api import sync_playwright
import json,uuid,time
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import threading
class H(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def __init__(self,*a,**kw): super().__init__(*a,directory="dist",**kw)
s=ThreadingHTTPServer(('127.0.0.1',0),H)
threading.Thread(target=s.serve_forever,daemon=True).start()
feed=[];groups=[];sockets=[];reports=[]
def send(ws,m):ws.send(json.dumps([m.get(k) for k in ['join_ref','ref','topic','event','payload']]))
def notify(t):
 for ws,topic in list(sockets):
  try: send(ws,dict(topic=topic,event="postgres_changes",ref=None,payload={"ids":[1 if t=='wca_groups' else 2],"data":{"type":"INSERT","schema":"public","table":t,"record":{},"columns":[],"old_record":{}}}))
  except:pass
def socket(ws):
 def on(msg):
  m=dict(zip(['join_ref','ref','topic','event','payload'],json.loads(msg)))
  if m['event']=='phx_join':
   sockets.append((ws,m['topic']))
   params=m['payload']['config']['postgres_changes']
   send(ws,{**m,'event':'phx_reply','payload':{'status':'ok','response':{'postgres_changes':[dict(v,id=i+1) for i,v in enumerate(params)]}}})
 ws.on_message(on)
def rest(route):
 r=route.request
 t=r.url.split('?')[0].split('/')[-1]
 data=[]
 if r.method=='OPTIONS':pass
 elif t=='wca_feed':data=feed
 elif t=='wca_groups':
  if r.method=='POST':
   data=r.post_data_json;groups[:]=[data];notify(t)
  else:data=groups
 elif t=='wca_submit':
  data=str(uuid.uuid4());report=r.post_data_json['report'];feed.append(dict(id=data,status='tdp_dang_xu_ly',ward=report['wardId']))
  reports.append(dict(**feed[0],created='2026-12-12T10:00:00Z',payload=report));notify('wca_feed')
 elif t=='wca_admins':data={'uid':'admin'}
 elif t=='wca_inbox':
  data=[{**r,'payload':{**r['payload'],'lat':16.08375,'lng':108.2338}} for r in reports]
  if reports:
   data.append({**reports[0],'id':'no-gps','payload':{**reports[0]['payload'],'lat':None,'lng':None,'locationLabel':'Ngõ 1 & 2'}})
 elif t=='token':data={'access_token':'test','refresh_token':'test','expires_in':3600,'user':{'id':'admin'}}
 route.fulfill(json=data,headers={'access-control-allow-origin':'*','access-control-allow-methods':'GET,POST,OPTIONS,PATCH','access-control-allow-headers':r.headers.get('access-control-request-headers','*')})
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=__import__('os').environ.get('CHROMIUM'),args=['--no-sandbox'])
 def page():
  a=b.new_page();a.set_default_timeout(3000);a.on("pageerror",lambda e: print('ERR',str(e)[:120]));a.route('https://**',lambda r:r.abort());a.route('https://mock.supabase.co/**',rest);a.route_web_socket('wss://mock.supabase.co/**',socket)
  a.route('**/api/gemini/**',lambda r:r.fulfill(status=503,json={'error':'AI offline'}))
  a.goto('http://127.0.0.1:'+str(s.server_port));return a
 admin=page();admin.locator('[title="Đăng nhập cán bộ quản trị"]').click();admin.locator('input[placeholder="Email quản trị"]').fill('admin@example.org');admin.locator('input[type=password]').fill('test');admin.locator('button[type=submit]').last.click()
 admin.wait_for_timeout(500)
 one=page();two=page()
 for a in [one,two]:a.get_by_text('GHI ÂM PHẢN ÁNH KHU DÂN CƯ',exact=True).first.click()
 one.locator('textarea').first.fill('Phản ánh rác thử nghiệm 999')
 one.get_by_text('Gửi phản ánh lên Tổ trưởng / Phường').click()
 one.get_by_text('Phân loại nhanh tại chỗ & Gửi ngay').click()
 one.wait_for_timeout(500);print('ws',len(sockets),'feed',feed)
 two.get_by_text(feed[0]['id'],exact=True).wait_for(timeout=2000)
 assert 'thử nghiệm 999' not in two.locator('body').inner_text()
 print('public OK')
 admin.get_by_text('Phản ánh & Hỗ trợ TDP').first.click()
 admin.get_by_text('Phản ánh rác thử nghiệm 999',exact=True).first.wait_for()
 from urllib.parse import parse_qs,urlparse
 link=admin.get_by_role('link',name='Mở Google Maps')
 assert link.get_attribute('target')=='_blank'
 assert link.get_attribute('href')=='https://www.google.com/maps/search/?api=1&query=16.08375%2C108.2338'
 fallback=admin.get_by_role('link',name='Tìm theo địa chỉ').get_attribute('href')
 assert parse_qs(urlparse(fallback).query)['query'][0].startswith('Ngõ 1 & 2, ')
 assert not two.locator('section').filter(has_text="Bảng theo dõi phản ánh").locator('a[href*="google.com/maps"]').count()
 print('admin map OK')
 phone=page()
 phone.get_by_text('GỌI TỔ TRƯỞNG TDP & TỔ CÔNG NGHỆ SỐ',exact=True).first.click()
 admin.get_by_text('Tổ trưởng & CNSCĐ').first.click()
 admin.get_by_text('Cập nhật',exact=True).first.click()
 admin.locator('input[type=tel]').first.fill('0900000001')
 admin.get_by_text('Lưu thông tin Tổ & CNSCĐ').click()
 admin.wait_for_timeout(300)
 assert len(groups)==1
 phone.locator('a[href="tel:0900000001"]').first.wait_for(timeout=2000)
 print('phone OK')
