# Integration test using the production build and a local Supabase stub.
import os, json, threading
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
class H(SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
 def __init__(self,*args,**kwargs): super().__init__(*args,directory='dist',**kwargs)
server=ThreadingHTTPServer(('127.0.0.1',0),H)
threading.Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:'+str(server.server_port)
w='ward-haivan'
records=[]
sample=json.load(open('src/v3/sample.json'))
def rest(route):
 r=route.request;t=r.url.split('?')[0].split('/')[-1];out=[]
 if r.method!='OPTIONS':
  if t=='wca3_catalog':out=[dict(kind='ward',id=k,rev=1,data=dict(id=k,name=n,address='',hotline='')) for k,n in [('ward-sontra','Phường Sơn Trà'),(w,'Phường Hải Vân')]]
  if t=='wca_groups':out=[dict(id=g,payload=dict(id=g,wardId=w,name=n,areaDescription=a,leaderName='',leaderPhone='',digitalTeamMembers=[])) for g,n,a,*_ in sample]
  if t=='wca3_private':out={'docs':records}
  if t=='wca3_save':
   a=r.post_data_json;records.append(dict(id=a['i'],kind=a['k'],rev=1,data=a['b']));out=1
  if t=='token':out={'access_token':'test','refresh_token':'test','expires_in':3600,'user':{'id':'admin'}}
  if t=='wca_admins':out={'uid':'admin'}
 route.fulfill(json=out,headers={'access-control-allow-origin':'*','access-control-allow-methods':'GET,POST,OPTIONS','access-control-allow-headers':r.headers.get('access-control-request-headers','*')})
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ['CHROMIUM'],args=['--no-sandbox'])
 a=browser.new_page(viewport={'width':390,'height':840})
 a.set_default_timeout(4500)
 errors=[]
 a.on('pageerror',lambda e: errors.append(str(e)))
 a.route('https://**',lambda r:r.abort())
 a.route('https://*.supabase.co/**',rest)
 a.route_web_socket('wss://**',lambda ws:None)
 a.goto(url)
 a.locator('select').first.select_option(w)
 a.get_by_text('Tổ dân phố của tôi',exact=False).first.click()
 a.locator('dialog[open]').get_by_text('Báo cáo cộng đồng').wait_for()
 a.locator('dialog[open]').get_by_text('Đóng').click()
 a.locator('[title="Đăng nhập cán bộ quản trị"]').click()
 a.locator('input[placeholder="Tên đăng nhập hoặc email"]').fill('admin@example.org')
 a.locator('input[type=password]').fill('test')
 a.locator('button[type=submit]').last.click()
 a.get_by_text('WCA 3.0.1 · Dân cư').click()
 a.get_by_text('Dữ liệu dân cư',exact=True).click()
 lab=a.frame_locator('iframe[title="Diễn tập cách ly"]')
 lab.get_by_text('1450 hộ · 5000 nhân khẩu',exact=False).wait_for()
 assert lab.locator('tbody tr').count()==21
 assert lab.locator('tbody tr').nth(19).locator('td').last.inner_text()=='40'
 assert lab.locator('tbody tr').nth(20).locator('td').last.inner_text()=='20'
 lab.get_by_text('SOS',exact=True).click()
 lab.get_by_text('Điều phối thử').first.click()
 lab.get_by_text('Hoàn thành').first.click()
 lab.get_by_text('Đã xử lý').first.wait_for()
 assert not records
 frame=next(f for f in a.frames if f.url=='about:srcdoc')
 assert frame.evaluate("async()=>{try{await fetch('https://example.invalid/');return false}catch{return true}}")
 assert frame.evaluate("()=>{try{return !parent.document}catch{return true}}")
 a.get_by_text('Trở về dữ liệu thực tế').click()
 a.get_by_text('+ Thêm hộ').click()
 a.get_by_label('Mã hộ',exact=True).fill('HVX')
 a.get_by_label('Chủ hộ',exact=True).fill('Kiểm thử')
 a.get_by_text('Giữ nháp trong phiên',exact=True).click()
 assert not records
 a.get_by_text('Mở nháp · HVX',exact=True).click()
 assert a.get_by_label('Chủ hộ',exact=True).input_value()=='Kiểm thử'
 a.get_by_text('Tiếp theo',exact=True).click()
 a.get_by_label('Địa chỉ',exact=True).fill('Số 1')
 a.get_by_text('7. Xác nhận').click()
 a.get_by_text('Xác nhận và gửi').click()
 a.get_by_text('HVX · Kiểm thử').wait_for()
 assert records[0]['data']['wardId']==w
 for title in ['Thống kê','Bản đồ','Đội ứng cứu','Nguy cơ','Đồng hành','Nhập dữ liệu','Nhật ký']:
  a.locator('aside').get_by_title(title,exact=True).click()
  if title=='Thống kê':assert a.locator('.workspace tbody tr').count()==21
  if title=='Bản đồ':
   selector=a.get_by_label('Bản đồ nền',exact=True)
   selector.wait_for()
   a.route('https://*.tile.opentopomap.org/**',lambda r:r.fulfill(content_type='image/svg+xml',body='<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"/>'))
   selector.select_option('2')
   a.locator('.leaflet-tile-loaded').first.wait_for()
   assert selector.input_value()=='2'
   selector.select_option('1')
   a.get_by_text('Đã về đường phố.',exact=False).wait_for()
   assert selector.input_value()=='0'
 a.set_viewport_size({'width':1366,'height':850})
 a.get_by_text('Quản trị địa bàn',exact=True).click()
 nav=a.get_by_role('navigation',name='Quản trị')
 nav.get_by_label('Thu gọn menu').click()
 assert nav.bounding_box()['width']<=65
 nav.get_by_label('Thu gọn menu').click()
 assert nav.bounding_box()['width']>=215
 assert not errors,errors
 print('Mobile WCA 3, private submission, 21 metrics, GIS and menus passed')
 browser.close()
