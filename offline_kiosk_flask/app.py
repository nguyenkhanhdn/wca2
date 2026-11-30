#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Trợ lý Dịch vụ công Một cửa & Bản đồ số Phường Sơn Trà
Phiên bản Offline Standalone cho Windows (Flask + SQLite + Tailwind)
Không phụ thuộc internet, hoạt động độc lập trên máy Kiosk.
"""

import os
import json
import mimetypes
from flask import Flask, render_template, request, jsonify, redirect, url_for, send_file
import database
from ai_assistant import analyze_citizen_speech

# Sửa lỗi Windows Registry gán .js là text/plain khiến trình duyệt chặn <script type="module">
mimetypes.init()
mimetypes.add_type('application/javascript', '.js', strict=False)
mimetypes.add_type('application/javascript', '.mjs', strict=False)
mimetypes.add_type('text/css', '.css', strict=False)

app = Flask(__name__)
app.config['SECRET_KEY'] = 'sontra-kiosk-offline-secret-key-2026'

@app.after_request
def ensure_static_mimetypes(response):
    path = (request.path or '').lower()
    if path.endswith('.js') or path.endswith('.mjs'):
        response.headers['Content-Type'] = 'application/javascript; charset=utf-8'
    elif path.endswith('.css'):
        response.headers['Content-Type'] = 'text/css; charset=utf-8'
    return response

# Khởi tạo cơ sở dữ liệu SQLite khi khởi động
database.init_db()

SAMPLE_FORMS_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'data', 'sample_forms.json')

def load_sample_forms():
    """Đọc dữ liệu mẫu tờ khai minh họa chuẩn cho 15 thủ tục"""
    try:
        with open(SAMPLE_FORMS_PATH, 'r', encoding='utf-8') as f:
            data = json.load(f)
            return data if isinstance(data, dict) else {}
    except Exception:
        return {}

SAMPLE_FORMS = load_sample_forms()

@app.context_processor
def inject_global_data():
    """Cung cấp dữ liệu dùng chung (Phường Sơn Trà) cho mọi template"""
    ward = database.get_ward('ward-sontra') or {
        'id': 'ward-sontra',
        'name': 'Phường Sơn Trà',
        'district': 'Thành phố Đà Nẵng',
        'city': 'Thành phố Đà Nẵng',
        'address': 'Số 06 Nguyễn Phan Vinh, phường Sơn Trà, thành phố Đà Nẵng',
        'hotline': '0913 415 457',
        'working_hours': 'Sáng 07h30 - 11h30 | Chiều 13h30 - 17h00'
    }
    global_services = database.get_services('ward-sontra')
    global_counters = database.get_counters('ward-sontra')
    return dict(
        current_ward=ward,
        global_services=global_services,
        global_counters=global_counters
    )

# --- Trang giao diện Kiosk ---

@app.route('/')
def standby_screen():
    """Màn hình chờ Kiosk"""
    counters = database.get_counters('ward-sontra')
    services = database.get_services('ward-sontra')
    return render_template('standby.html', counters=counters, services=services)

@app.route('/citizen')
def citizen_home():
    """Trang tra cứu thủ tục cho người dân và người cao tuổi"""
    category = request.args.get('category', 'all')
    search = request.args.get('search', '').strip().lower()

    services = database.get_services('ward-sontra')
    counters = database.get_counters('ward-sontra')
    counter_map = {c['id']: c for c in counters}

    filtered_services = []
    for s in services:
        if category != 'all' and s.get('category') != category:
            continue
        if search:
            name = s.get('name', '').lower()
            code = s.get('code', '').lower()
            summary = s.get('summary', '').lower()
            keywords = ' '.join(s.get('searchKeywords', [])).lower()
            if search not in name and search not in code and search not in summary and search not in keywords:
                continue
        s['counter'] = counter_map.get(s.get('counterId'))
        filtered_services.append(s)

    return render_template(
        'citizen.html',
        services=filtered_services,
        selected_category=category,
        search_query=search,
        counters=counters
    )

@app.route('/service/<service_id>')
def service_detail(service_id):
    """Trang chi tiết quy trình, hồ sơ, lệ phí và hướng dẫn in phiếu"""
    service = database.get_service(service_id)
    if not service:
        return redirect(url_for('citizen_home'))

    counter = database.get_counter(service.get('counterId'))
    officer = None
    if counter and counter.get('officerId'):
        officer = database.get_officer(counter.get('officerId'))

    # Các thủ tục liên quan cùng ô
    all_services = database.get_services('ward-sontra')
    related_services = [s for s in all_services if s.get('counterId') == service.get('counterId') and s['id'] != service_id]

    # Mẫu tờ khai minh họa tương ứng với thủ tục
    sample_form = SAMPLE_FORMS.get(service_id)

    return render_template(
        'service_detail.html',
        service=service,
        counter=counter,
        officer=officer,
        related_services=related_services,
        sample_form=sample_form
    )

@app.route('/mindmap')
def mindmap_view():
    """Sơ đồ tiếp nhận 8 ô và chuyên viên phụ trách"""
    counters = database.get_counters('ward-sontra')
    officers = database.get_officers('ward-sontra')
    services = database.get_services('ward-sontra')
    return render_template('mindmap.html', counters=counters, officers=officers, services=services)

@app.route('/admin')
def admin_panel():
    """Bảng quản trị cho cán bộ ủy ban phường"""
    counters = database.get_counters('ward-sontra')
    officers = database.get_officers('ward-sontra')
    services = database.get_services('ward-sontra')
    ward = database.get_ward('ward-sontra')
    return render_template('admin.html', counters=counters, officers=officers, services=services, ward=ward)

# --- API Endpoints ---

@app.route('/api/ai-assistant', methods=['POST'])
def api_ai_assistant():
    """API nhận diện giọng nói và câu hỏi của công dân (hỗ trợ cả offline SQLite & ngữ cảnh hỏi tiếp)"""
    data = request.get_json() or {}
    query = (data.get('query') or data.get('question') or '').strip()
    active_service_id = (data.get('activeServiceId') or '').strip() or None
    history = data.get('history') if isinstance(data.get('history'), list) else []

    services = database.get_services('ward-sontra')
    counters = database.get_counters('ward-sontra')
    officers = database.get_officers('ward-sontra')
    ward = database.get_ward('ward-sontra')

    result = analyze_citizen_speech(
        query,
        services,
        counters,
        officers,
        ward,
        active_service_id=active_service_id,
        history=history,
    )
    return jsonify(result)

@app.route('/api/services', methods=['GET'])
def api_get_services():
    services = database.get_services('ward-sontra')
    return jsonify(services)

@app.route('/api/services/<service_id>', methods=['GET'])
def api_get_service(service_id):
    service = database.get_service(service_id)
    if not service:
        return jsonify({'error': 'Thủ tục không tồn tại'}), 404
    return jsonify(service)

@app.route('/api/services/<service_id>', methods=['PUT', 'POST'])
def api_update_service(service_id):
    data = request.get_json() or {}
    database.update_service(service_id, data)
    return jsonify({'success': True, 'message': 'Cập nhật thủ tục thành công!'})

@app.route('/api/reset', methods=['POST'])
def api_reset_db():
    database.init_db(force_reseed=True)
    return jsonify({'success': True, 'message': 'Đã khôi phục dữ liệu mặc định thành công!'})

@app.route('/api/backup', methods=['GET'])
def api_export_backup():
    data = {
        'wards': database.get_wards(),
        'counters': database.get_counters('ward-sontra'),
        'officers': database.get_officers('ward-sontra'),
        'services': database.get_services('ward-sontra')
    }
    return jsonify(data)

if __name__ == '__main__':
    # Chạy trên port 5000 để độc lập, hỗ trợ mọi thiết bị trong mạng LAN/Kiosk
    print("=" * 65)
    print("UBND PHƯỜNG SƠN TRÀ - TRỢ LÝ DỊCH VỤ CÔNG MỘT CỬA")
    print("Phiên bản Offline Standalone cho Windows")
    print("Đang chạy máy chủ tại: http://localhost:5000")
    print("=" * 65)
    app.run(host='0.0.0.0', port=5000, debug=False)
