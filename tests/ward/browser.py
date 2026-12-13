from playwright.sync_api import sync_playwright
import json,uuid,time
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import threading
class H(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def __init__(self,*a,**kw): super().__init__(*a,directory="dist",**kw)
s=ThreadingHTTPServer(('127.0.0.1',0),H)
threading.Thread(target=s.serve_forever,daemon=True).start()
feed=[];groups=[];sockets=[];reports=[];support=[]
def send(ws,m):ws.send(json.dumps([m.get(k) for k in ['join_ref','ref','topic','event','payload']]))
def notify(t):
 for ws,topic in list(sockets):
  try: send(ws,dict(topic=topic,event="postgres_changes",ref=None,payload={"ids":[1 if t in ('wca_groups','wca_support_events') else 2],"data":{"type":"INSERT","schema":"public","table":t,"record":{},"columns":[],"old_record":{}}}))
  except:pass
def socket(ws):
 def on(msg):
  m=dict(zip(['join_ref','ref','topic','event','payload'],json.loads(msg)))
  if m['event']=='phx_join':
   sockets.append((ws,m['topic']))
   params=m['payload']['config']['postgres_changes']
   send(ws,{**m,'event':'phx_reply','payload':{'status':'ok','response':{'postgres_changes':[dict(v,id=i+1) for i,v in enumerate(params)]}}})
 ws.on_message(on)
sos=[]
def rest(route):
 r=route.request
 t=r.url.split('?')[0].split('/')[-1]
 data=[]
 if r.method=='OPTIONS':pass
 elif t=='wca_sos_ready':data=True
 elif t=='wca_sos_send':
  body=r.post_data_json
  assert 'lat' not in body['details']
  data=str(uuid.uuid4())
  sos.append(dict(id=str(uuid.uuid4()),role='ward',revision=0,stage='new',ward=body['w'],team=None,kind=body['k'],info=body['details'],created='2026-12-13T10:00:00Z',routed='2026-12-13T10:00:00Z',history=[]))
 elif t=='wca_sos_list':data=sos
 elif t=='wca_sos_act':
  assert r.post_data_json['op']=='accept'
  sos[0].update(stage='accepted',accepted='2026-12-13T10:01:00Z')
 elif t=='wca_support_send':
  item=r.post_data_json;data=item['request_key']
  support.append(dict(id=data,team=item['g'],ward=item['w'],details=item['body'],contact=item['contact_info'],unread=True,history=[],created='2026-12-12T10:00:00Z',stage='new',result=''))
  notify('wca_support_events')
 elif t=='wca_support_list':data=support
 elif t=='wca_support_act':
  action=r.post_data_json
  support[0].update(stage=action['action'],unread=False,result=action['note'])
  support[0]['history'].append(dict(stage=action['action'],role='ward',at='2026-12-12T10:10:00Z',note=action['note']))
  notify('wca_support_events')
 elif t=='wca_feed':data=feed
 elif t=='wca_groups':
  if r.method=='POST':
   data=r.post_data_json;groups[:]=[data];notify(t)
  else:data=groups
 elif t=='wca_submit':
  data=str(uuid.uuid4());report=r.post_data_json['report'];feed.append(dict(id=data,status='moi_tiep_nhan',ward=report['wardId']))
  reports.append(dict(**feed[0],created='2026-12-12T10:00:00Z',payload=report));notify('wca_feed')
 elif t=='wca_change':
  action=r.post_data_json['new_status']
  row=reports[0]
  row['status']='tdp_dang_xu_ly' if action in ('start','contact') else action
  row['payload'].setdefault('statusLogs',[]).append(dict(action=action,actor='Tester',actorId='abc123',status=row['status'],timestamp='2026-12-12T10:10:00Z'))
  notify('wca_feed')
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
 admin=page();admin.locator('[title="Đăng nhập cán bộ quản trị"]').click();admin.locator('input[placeholder="Tên đăng nhập hoặc email"]').fill('admin@example.org');admin.locator('input[type=password]').fill('test');admin.locator('button[type=submit]').last.click()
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
 admin.get_by_text('Phản ánh & hỗ trợ').first.click()
 admin.get_by_text('Phản ánh rác thử nghiệm 999',exact=True).first.wait_for()
 from urllib.parse import parse_qs,urlparse
 link=admin.get_by_role('link',name='Mở Google Maps')
 assert link.get_attribute('target')=='_blank'
 assert link.get_attribute('href')=='https://www.google.com/maps/search/?api=1&query=16.08375%2C108.2338'
 fallback=admin.get_by_role('link',name='Tìm theo địa chỉ').get_attribute('href')
 assert parse_qs(urlparse(fallback).query)['query'][0].startswith('Ngõ 1 & 2, ')
 assert not two.locator('section').filter(has_text="Bảng theo dõi phản ánh").locator('a[href*="google.com/maps"]').count()
 print('admin map OK')
 admin.get_by_text('Hiệu quả xử lý phản ánh',exact=False).first.click()
 admin.get_by_role('button',name='Nhận xử lý',exact=True).first.click()
 admin.get_by_text('Tester · abc123',exact=True).wait_for()
 admin.once('dialog',lambda dialog:dialog.accept())
 admin.get_by_role('button',name='Đã liên hệ người dân').first.click()
 admin.get_by_role('button',name='Đã liên hệ người dân').first.wait_for(state='hidden')
 admin.get_by_label('Trạng thái phản ánh').first.select_option('da_hoan_thanh')
 admin.get_by_text('Phản ánh rác thử nghiệm 999',exact=True).first.wait_for(state='hidden')
 with admin.expect_download() as dl:
  admin.get_by_text('Xuất báo cáo CSV').click()
 csv=dl.value.path().read_text()
 assert 'Tester · abc123' in csv and '10 phút' in csv and '999' not in csv
 print('report performance OK')
 phone=page()
 phone.get_by_text('GỌI TỔ TRƯỞNG TDP & TỔ CÔNG NGHỆ SỐ',exact=True).first.click()
 admin.get_by_role('button',name='Tổ dân phố',exact=True).click()
 admin.get_by_text('Cập nhật',exact=True).first.click()
 admin.locator('input[type=tel]').first.fill('0900000001')
 admin.get_by_text('Lưu thông tin Tổ & CNSCĐ').click()
 admin.wait_for_timeout(300)
 assert len(groups)==1
 phone.locator('a[href="tel:0900000001"]').first.wait_for(timeout=2000)
 print('phone OK')
 phone.locator('#tdp-citizen-phone').fill('Người gửi thử 0900000002')
 phone.get_by_text('Gửi yêu cầu trực tiếp lên hệ thống',exact=True).click()
 phone.get_by_text('Mã yêu cầu ·',exact=False).wait_for()
 assert len(support)==1 and support[0]['team']=='tdp-st-01'
 admin.get_by_text('1 chưa đọc',exact=True).wait_for()
 admin.get_by_text('1 chưa đọc',exact=True).click()
 admin.get_by_text('Tiếp nhận',exact=True).click()
 admin.get_by_placeholder('Nhập kết quả hỗ trợ để hoàn thành').fill('Đã hỗ trợ thành công')
 admin.get_by_role('button',name='Hoàn thành',exact=True).click()
 admin.get_by_text('Đã hỗ trợ thành công',exact=False).wait_for()
 admin.get_by_text('Thử với dữ liệu demo').click()
 admin.get_by_text('Gửi thử tới tổ đã chọn').click()
 admin.get_by_text('Có yêu cầu mẫu mới',exact=False).wait_for()
 assert len(support)==1 and support[0]['stage']=='done'
 print('support OK')
 admin.get_by_label('Vai trò demo').select_option('leader')
 admin.get_by_text('Tiếp nhận',exact=True).first.click()
 admin.get_by_label('Vai trò demo').select_option('digital')
 assert admin.locator('article').first.get_by_text('Đánh dấu đã đọc').is_visible()
 admin.locator('article').first.locator('textarea').fill('Đã hỗ trợ mô phỏng')
 admin.locator('article').first.get_by_role('button',name='Hoàn thành').click()
 admin.get_by_label('Vai trò demo').select_option('ward')
 admin.get_by_text('Đã hỗ trợ mô phỏng',exact=False).wait_for()
 assert len(support)==1 and support[0]['result']=='Đã hỗ trợ thành công'
 staff=page()
 staff.route('**/rest/v1/wca_admins*',lambda r:r.fulfill(json=[],headers={'access-control-allow-origin':'*','access-control-allow-headers':'*'}))
 staff.route('**/rpc/wca_support_roles',lambda r:r.fulfill(json=[{'ward':'ward-sontra','team':'tdp-st-01','duty':'digital'}],headers={'access-control-allow-origin':'*','access-control-allow-headers':r.request.headers.get('access-control-request-headers','*')}))
 staff.locator('[title="Đăng nhập cán bộ quản trị"]').click()
 staff.locator('input[placeholder="Tên đăng nhập hoặc email"]').fill('staff@example.org')
 staff.locator('input[type=password]').fill('test')
 staff.locator('button[type=submit]').last.click()
 staff.get_by_text('Theo dõi hỗ trợ tổ dân phố').wait_for()
 assert not staff.get_by_text('Phân công nhận thông báo',exact=False).count()
 assert not staff.get_by_text('Về quản trị',exact=True).count()
 print('role switch, staff restrictions and demo verified')
 feed[:]=[dict(id=str(i),status='moi_tiep_nhan',ward='ward-sontra',summary=f'Tin số {i}',created=f'2026-12-{28-i:02d}T18:00:00Z') for i in range(25)]
 kiosk=page()
 news=kiosk.get_by_role('button',name='Xem thêm phản ánh của người dân')
 news.wait_for()
 assert 'Tin số 9' in news.inner_text() and 'Tin số 10' not in news.inner_text()
 kiosk.get_by_role('button',name='Tạm dừng',exact=True).click()
 for w in [1440,375]:
  kiosk.set_viewport_size({'width':w,'height':900})
  assert news.bounding_box()['width']<=w
  news.click()
  assert kiosk.locator('dialog[open] li').count()==20
  kiosk.locator('dialog[open] button').last.click()
  assert kiosk.locator('dialog[open] li').count()==25
  kiosk.keyboard.press('Escape')
 print('kiosk news OK')

 citizen=page()
 citizen.get_by_text('SOS KHẨN CẤP · 113 / 114 / 115',exact=True).click()
 citizen.locator('#sos-location-label').fill('Vị trí mô phỏng')
 citizen.get_by_text('Gửi SOS',exact=True).first.click()
 citizen.get_by_text('Gửi ngay lập tức').click()
 citizen.get_by_text('Đã lưu SOS · Chờ cán bộ xác nhận').wait_for()
 admin.get_by_text('Về quản trị',exact=True).click()
 assert not admin.get_by_text('Sao lưu',exact=True).count()
 admin.get_by_role('button',name='Cảnh báo',exact=True).click()
 admin.get_by_role('button',name='SOS',exact=True).last.click()
 admin.get_by_text('Tiếp nhận',exact=True).first.wait_for(timeout=8000)
 admin.get_by_text('Tiếp nhận',exact=True).first.click()
 admin.locator('article').get_by_text('Đã tiếp nhận',exact=True).first.wait_for()
 print('SOS browser OK')
