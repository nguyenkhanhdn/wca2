import json
import os
import re
import unicodedata
import urllib.error
import urllib.request
from typing import Any, Dict, List, Optional, Tuple


GENERIC_STOPWORDS = {
    'le', 'phi', 'bieu', 'bao', 'nhieu', 'tien', 'mat', 'lau', 'ngay', 'thoi', 'han',
    'hoan', 'thanh', 'giay', 'to', 'ho', 'so', 'mau', 'don', 'khai', 'lam', 'sao',
    'nhu', 'the', 'nao', 'can', 'gi', 'cho', 'cua', 'nay', 'thu', 'tuc', 'nop',
    'dau', 'ban', 'xin', 'hoi', 've', 'va', 'hoac', 'hay', 'duoc', 'khong', 'co',
    'phai', 'cach', 'thuc', 'cac', 'buoc', 'quy', 'trinh', 'dinh', 'cu', 'phap',
    'ly', 'nguoi', 'muon', 'biet', 'chi', 'gium', 'chau', 'bac', 'em', 'anh', 'voi',
    'trong', 'tai', 'phuong', 'ubnd', 'tra', 'ket', 'qua', 'la', 'het', 'nhung',
}

EXTERNAL_PROCEDURE_PATTERNS = [
    'cap so do', 'lam so do', 'so hong', 'sang ten dat', 'tach thua',
    'bien dong dat dai', 'chuyen muc dich su dung dat', 'giay chung nhan quyen su dung dat',
    'lam can cuoc', 'cap can cuoc', 'doi can cuoc', 'cap lai cccd', 'lam the cccd', 'lam cccd',
    'lam the can cuoc', 'cap the can cuoc', 'doi the can cuoc', 'cap lai the can cuoc',
    'ho chieu', 'passport', 'visa', 'xuat nhap canh',
    'bang lai xe', 'giay phep lai xe', 'dang ky xe', 'bien so xe', 'sang ten xe',
    'dang ky tam tru', 'lam tam tru', 'xin tam tru', 'dang ky thuong tru', 'tach ho khau', 'nhap khau',
    'xac nhan cu tru', 'xac nhan thong tin cu tru',
    'ly lich tu phap', 'bao hiem that nghiep', 'tro cap that nghiep', 'thai san', 'che do om dau',
    'thue thu nhap', 'quyet toan thue', 'thanh lap cong ty', 'khoi kien', 'toa an',
]

EXPLICIT_OUTSIDE_SYSTEM_PATTERNS = [
    'ngoai quy dinh', 'ngoai danh muc', 'ngoai he thong', 'ngoai thu tuc',
]

EXTRA_OUT_OF_SYSTEM_PATTERNS = EXPLICIT_OUTSIDE_SYSTEM_PATTERNS + [
    'truong hop dac biet', 'ngoai le', 'chua ket hon', 'chua dang ky ket hon',
    'khong co giay chung sinh', 'mat giay chung sinh', 'mat ban chinh',
    'nguoi nuoc ngoai', 'yeu to nuoc ngoai', 'uy quyen tu xa',
    'ly than', 'tai san chung', 'tai san rieng', 'tranh chap',
]


def remove_vietnamese_tones(text: str) -> str:
    if not text:
        return ''
    nfd = unicodedata.normalize('NFD', text)
    stripped = ''.join(c for c in nfd if unicodedata.category(c) != 'Mn')
    stripped = stripped.replace('đ', 'd').replace('Đ', 'D')
    return stripped.lower().strip()


def _clean_officer_title(officer_raw: str) -> str:
    return re.sub(r'[Đđ]/c\.?\s*', 'đồng chí ', officer_raw or 'Cán bộ phụ trách')


def _clean_service_name(raw_name: str) -> str:
    return re.sub(r'^thủ\s+tục\s+', '', raw_name or '', flags=re.IGNORECASE).strip()


def _format_number_ranges_for_speech(text: str) -> str:
    if not text:
        return ''
    return re.sub(r'(\d+)\s*[-–]\s*(\d+)', r'từ \1 đến \2', text)


def _detect_focus(norm_query: str) -> str:
    if re.search(r'(mau don|form|to khai|bieu mau|mau gi|giay to|ho so|mang gi|chuan bi gi)', norm_query):
        return 'forms'
    if re.search(r'(bieu phi|le phi|muc thu|bao nhieu tien|mat phi|mien phi|bao lau|may ngay|thoi han|hoan thanh)', norm_query):
        return 'fee_duration'
    if re.search(r'(o dau|o nao|ban nao|ban so|ai tiep nhan|can bo nao|gap ai|noi nao|quay nao)', norm_query):
        return 'counter'
    if re.search(r'(tra ket qua|nhan ket qua)', norm_query):
        return 'fee_duration'
    if re.search(r'(cach thuc|cac buoc|quy trinh|lam sao|nhu the nao|truc tuyen|online)', norm_query):
        return 'steps'
    if re.search(r'(quy dinh|can cu|phap ly|luat|nghi dinh|thong tu|quyet dinh)', norm_query):
        return 'legal'
    return 'general'


def _has_built_in_ward_anchor(norm_query: str, services: List[Dict[str, Any]]) -> bool:
    if re.search(
        r'(khai sinh|sinh con|chau moi sinh|ket hon|lay vo|lay chong|khai tu|nguoi mat|qua doi|mai tang|bao tu|'
        r'chung thuc|sao y|cong chung|chu ky|so yeu ly lich|uy quyen|xac nhan hon nhan|tinh trang hon nhan|doc than|'
        r'ton giao|tin nguong|le hoi|ho kinh doanh|mo quan|tap hoa|an toan thuc pham|attp|ve sinh thuc pham|'
        r'70 tuoi|75 tuoi|80 tuoi|nguoi gia|nguoi cao tuoi|tro cap xa hoi|huu tri|luong huu|nghi huu|so huu|tien huu|'
        r'bao hiem xa hoi|bhxh|vssid|khuyet tat|tan tat|da cam|hoc phi|mien giam|thuoc la|ban le ruou|ban ruou|ruou bia|'
        r'vneid|vi en ai di|dinh danh muc 2|dinh danh dien tu|nop ho so truc tuyen|dich vu cong truc tuyen)',
        norm_query,
    ):
        return True
    return any((s.get('code') or '').lower() in norm_query for s in services if s.get('code'))


def _is_explicit_external_procedure(norm_query: str, services: List[Dict[str, Any]]) -> bool:
    if _has_built_in_ward_anchor(norm_query, services):
        strict_external = bool(
            re.search(
                r'(cap so do|lam so do|sang ten dat|tach thua|bien dong dat dai|'
                r'lam can cuoc|cap can cuoc|doi can cuoc|cap lai cccd|lam the cccd|'
                r'lam the can cuoc|cap the can cuoc|doi the can cuoc|ho chieu|passport|bang lai xe|giay phep lai xe)',
                norm_query,
            )
            and not re.search(
                r'(khai sinh|ket hon|khai tu|chung thuc|sao y|cong chung|chu ky|xac nhan hon nhan|doc than|'
                r'ton giao|ho kinh doanh|an toan thuc pham|nguoi cao tuoi|huu tri|luong huu|khuyet tat|hoc phi|thuoc la|ban le ruou)',
                norm_query,
            )
        )
        return strict_external
    return (
        any(p in norm_query for p in EXTERNAL_PROCEDURE_PATTERNS)
        or bool(re.search(r'\b(so do|the can cuoc|thuong tru|tam tru|ly hon|thua ke|di chuc)\b', norm_query))
    )


def _find_matching_faq(norm_query: str, services: List[Dict[str, Any]]) -> Optional[Tuple[Dict[str, Any], Dict[str, str]]]:
    query_tokens = [t for t in norm_query.split() if len(t) > 1 and t not in GENERIC_STOPWORDS]
    if len(query_tokens) < 2:
        return None

    best_ratio = 0.0
    best_pair: Optional[Tuple[Dict[str, Any], Dict[str, str]]] = None

    for srv in services:
        for item in (srv.get('faq') or []):
            q_text = item.get('question') or ''
            a_text = item.get('answer') or ''
            if not q_text or not a_text:
                continue
            norm_faq = remove_vietnamese_tones(q_text)
            if norm_faq == norm_query or (len(norm_query) > 10 and norm_query in norm_faq):
                return srv, {'question': q_text, 'answer': a_text}
            faq_tokens = [t for t in norm_faq.split() if len(t) > 1 and t not in GENERIC_STOPWORDS]
            if not faq_tokens:
                continue
            overlap = sum(1 for t in query_tokens if t in faq_tokens)
            ratio = overlap / max(len(faq_tokens), len(query_tokens))
            if overlap >= 3 and ratio >= 0.55 and ratio > best_ratio:
                best_ratio = ratio
                best_pair = (srv, {'question': q_text, 'answer': a_text})

    return best_pair


def _format_structured_from_service(
    srv: Dict[str, Any],
    counters: List[Dict[str, Any]],
    officers: List[Dict[str, Any]],
    focus: str = 'general',
    faq_override: Optional[Dict[str, str]] = None,
) -> Dict[str, Any]:
    matched_counter = next(
        (c for c in counters if c.get('id') == srv.get('counterId')),
        counters[0] if counters else {},
    )
    matched_officer = next(
        (o for o in officers if o.get('counterId') == matched_counter.get('id')),
        None,
    )
    if not matched_officer:
        matched_officer = next(
            (o for o in officers if o.get('name') == matched_counter.get('officerName')),
            None,
        )

    officer_raw = matched_counter.get('officerName', 'Cán bộ phụ trách')
    spoken_officer = _clean_officer_title(officer_raw)
    clean_name = _clean_service_name(srv.get('name', ''))
    counter_code = matched_counter.get('code', 'Ô tiếp nhận')
    pos_num = matched_counter.get('positionNumber', 1)
    counter_name = matched_counter.get('name', '')

    docs = srv.get('requiredDocuments', []) or []
    required_forms_and_docs: List[str] = []
    for d in docs:
        d_name = (d.get('name') or '').strip()
        if not d_name:
            continue
        parts = [d_name]
        if d.get('sampleFormName'):
            parts.append(f"(Mẫu: {d['sampleFormName']})")
        tag = 'Bắt buộc' if d.get('isRequired') else 'Nếu có'
        orig = 'Bản chính' if d.get('isOriginal') else 'Bản sao/photo'
        parts.append(f"[{tag}, {orig}]")
        if d.get('note'):
            parts.append(f"— {d['note']}")
        required_forms_and_docs.append(' '.join(parts))

    if not required_forms_and_docs:
        required_forms_and_docs = ['Mang theo Căn cước công dân gắn chip bản chính để cán bộ đối chiếu.']

    required_forms_and_docs.append(
        'Hỗ trợ miễn phí tại phường: Bác có thể bấm "In mẫu tờ khai chuẩn" ngay hoặc ghé Quầy Hướng dẫn (Đ/c Phạm Duy Đại) để được phát mẫu, viết hộ và Khu Tiện ích (Đ/c Mai Thị Thanh Tâm) photo miễn phí.'
    )

    steps = srv.get('steps', []) or []
    step_by_step = [
        f"Bước {st.get('stepNumber', idx + 1)}: {st.get('title', '')} — {st.get('description', '')}".strip()
        for idx, st in enumerate(steps)
    ]
    if not step_by_step:
        step_by_step = [
            'Bước 1: Lấy số thứ tự tại Quầy Hướng dẫn (Đ/c Phạm Duy Đại).',
            f'Bước 2: Nộp hồ sơ tại {counter_code} (Bàn số {pos_num}) gặp {officer_raw}.',
            'Bước 3: Nhận giấy hẹn và nhận kết quả đúng thời hạn quy định.',
        ]

    legal_regs = srv.get('legalBasis') or [
        'Luật và Nghị định hiện hành áp dụng tại Bộ phận Một cửa UBND Phường Sơn Trà',
    ]

    fee_raw = (srv.get('fee') or 'Theo quy định hiện hành').strip()
    duration_raw = (srv.get('processingDuration') or 'Theo quy định').strip()
    fee_spoken = _format_number_ranges_for_speech(fee_raw)
    duration_spoken = _format_number_ranges_for_speech(duration_raw)
    fee_and_duration = f'Biểu phí: {fee_raw} · Thời gian hoàn thành: {duration_raw}'

    top_docs_spoken = ', '.join([d.get('name', '') for d in docs[:3] if d.get('name')])
    forms_list = [d.get('sampleFormName') for d in docs if d.get('sampleFormName')]

    if faq_override:
        answer = (
            f"Dạ thưa Bác, theo thông tin giải đáp trong hệ thống cho thủ tục {clean_name}: {faq_override['answer']} "
            f"Thủ tục này tiếp nhận tại {counter_code}, Bàn số {pos_num} gặp {spoken_officer}, "
            f"thời hạn giải quyết {duration_spoken}, mức phí là {fee_spoken}."
        )
        spoken_summary = f"{faq_override['answer']} Bác nộp tại {counter_code}, Bàn số {pos_num} gặp {spoken_officer}."
    elif focus == 'forms':
        forms_text = '; '.join(forms_list) if forms_list else 'cán bộ lập phiếu điện tử trực tiếp trên hệ thống'
        answer = (
            f'Dạ thưa Bác, hồ sơ giấy tờ cho thủ tục {clean_name} gồm: {top_docs_spoken or "CCCD gắn chip"}. '
            f'Biểu mẫu sử dụng: {forms_text}. '
            f'Bác có thể bấm nút In mẫu tờ khai chuẩn ngay trên màn hình hoặc đến Quầy Hướng dẫn gặp đồng chí Phạm Duy Đại để được phát mẫu và viết hộ miễn phí, '
            f'sau đó nộp tại {counter_code}, Bàn số {pos_num} gặp {spoken_officer} ạ.'
        )
        spoken_summary = f'Thủ tục {clean_name} dùng biểu mẫu {forms_text}, tiếp nhận tại {counter_code} gặp {spoken_officer}.'
    elif focus == 'fee_duration':
        fee_phrase = (
            f"{fee_spoken[0].lower() + fee_spoken[1:]}"
            if re.match(r'^miễn\s+phí', fee_spoken, flags=re.IGNORECASE)
            else f"mức phí là {fee_spoken}"
        )
        answer = (
            f'Dạ thưa Bác, theo biểu phí và thời hạn niêm yết trong hệ thống cho thủ tục {clean_name}: '
            f'thời gian hoàn thành là {duration_spoken}, {fee_phrase}. '
            f'Bác nộp hồ sơ tại {counter_code}, Bàn số {pos_num} gặp {spoken_officer} ạ.'
        )
        spoken_summary = f'Thủ tục {clean_name} có thời gian hoàn thành {duration_spoken}, {fee_phrase}, nộp tại {counter_code}.'
    elif focus == 'steps':
        first_steps = '; '.join([f"Bước {st.get('stepNumber', i + 1)}: {st.get('title', '')}" for i, st in enumerate(steps[:3])])
        answer = (
            f'Dạ thưa Bác, quy trình thực hiện thủ tục {clean_name} gồm các bước: {_format_number_ranges_for_speech(first_steps)}. '
            f'Thời gian giải quyết {duration_spoken}, mức phí {fee_spoken}. Bác đến {counter_code}, Bàn số {pos_num} gặp {spoken_officer} ạ.'
        )
        spoken_summary = f'Quy trình {clean_name}: {_format_number_ranges_for_speech(first_steps)}. Nộp tại {counter_code}.'
    elif focus == 'legal':
        answer = (
            f'Dạ thưa Bác, thủ tục {clean_name} trong hệ thống căn cứ theo các quy định: {"; ".join(legal_regs)}. '
            f'Nơi tiếp nhận: {counter_code}, Bàn số {pos_num} gặp {spoken_officer}, thời hạn {duration_spoken}, lệ phí {fee_spoken}.'
        )
        spoken_summary = f'Thủ tục {clean_name} thực hiện theo {legal_regs[0]}.'
    elif focus == 'counter':
        answer = (
            f'Dạ thưa Bác, thủ tục {clean_name} được tiếp nhận tại {counter_code}, Bàn số {pos_num} gặp {spoken_officer}. '
            f'Thời hạn giải quyết {duration_spoken}, lệ phí {fee_spoken}.'
        )
        spoken_summary = f'Bác đến {counter_code}, Bàn số {pos_num} gặp {spoken_officer} để làm thủ tục {clean_name} ạ.'
    else:
        fee_phrase = (
            f"và được {fee_spoken[0].lower() + fee_spoken[1:]}"
            if re.match(r'^miễn\s+phí', fee_spoken, flags=re.IGNORECASE)
            else f"với lệ phí là {fee_spoken}"
        )
        answer = (
            f'Dạ thưa Bác! Với thủ tục {clean_name}, Bác vui lòng đến {counter_code}, '
            f'Bàn số {pos_num} gặp {spoken_officer} để được tiếp nhận. '
            f'Thời gian hoàn thành là {duration_spoken} {fee_phrase}. '
            f'Bác chuẩn bị các giấy tờ chính gồm: {top_docs_spoken or "Căn cước công dân"}. '
            f'Bác có thể bấm nút In mẫu tờ khai chuẩn ngay bên dưới ạ.'
        )
        spoken_summary = f'Thủ tục {clean_name} tiếp nhận tại {counter_code}, Bàn số {pos_num} gặp {spoken_officer}. Thời hạn {duration_spoken}, lệ phí {fee_spoken}.'

    follow_ups = [
        f'Hồ sơ giấy tờ & mẫu đơn của {clean_name}?',
        f'Thời gian hoàn thành & biểu phí {clean_name}?',
        f'Quy trình các bước thực hiện {clean_name}?',
    ]

    return {
        'mode': 'offline_sqlite',
        'answer': answer,
        'spokenSummary': spoken_summary,
        'spokenResponse': answer,
        'matchedServiceId': srv.get('id', ''),
        'counterInfo': f'{counter_code} · Bàn số {pos_num} ({counter_name}) · {officer_raw}',
        'requiredFormsAndDocs': required_forms_and_docs,
        'stepByStepGuide': step_by_step,
        'feeAndDuration': fee_and_duration,
        'legalRegulations': legal_regs,
        'followUpSuggestions': follow_ups,
        'service': srv,
        'counter': matched_counter,
        'officer': matched_officer,
        'isConfirmation': False,
        'suggestedQuestions': follow_ups,
    }


def _try_gemini_if_configured(
    query_text: str,
    history: List[Dict[str, str]],
    services: List[Dict[str, Any]],
    counters: List[Dict[str, Any]],
    ward: Dict[str, Any],
) -> Optional[Dict[str, Any]]:
    api_key = (os.environ.get('GEMINI_API_KEY') or '').strip()
    if not api_key:
        return None

    counter_map = {c.get('id'): c for c in counters if c.get('id')}
    services_lines = []
    for s in services[:30]:
        c = counter_map.get(s.get('counterId'), {})
        docs_text = '; '.join(
            f"{d.get('name', '')}" + (f" [Mẫu: {d.get('sampleFormName')}]" if d.get('sampleFormName') else '')
            for d in (s.get('requiredDocuments') or [])[:6]
        )
        services_lines.append(
            f"ID:{s.get('id')} | Mã:{s.get('code')} | Tên:{s.get('name')} | "
            f"Ô:{c.get('code', '')} Bàn {c.get('positionNumber', '')} ({c.get('officerName', '')}) | "
            f"Thời hạn:{s.get('processingDuration')} | Lệ phí:{s.get('fee')} | Giấy tờ:{docs_text}"
        )

    history_block = '\n'.join(
        f"{'Công dân' if h.get('role') == 'user' else 'Trợ lý'}: {(h.get('text') or '')[:400]}"
        for h in history[-4:]
        if isinstance(h, dict) and h.get('text')
    )

    prompt = (
        f"Bạn là Trợ lý AI Hướng dẫn Thủ tục Hành chính Công thân thiện cho người cao tuổi tại UBND {ward.get('name', 'Phường Sơn Trà')} "
        f"({ward.get('address', '')}, Hotline: {ward.get('hotline', '')}).\n"
        f"Vai trò chuyên biệt: Hệ thống chỉ gọi bạn khi người dân hỏi thêm thông tin MỞ RỘNG hoặc các thủ tục, quy định NGOÀI danh mục 15 thủ tục chuẩn đã có sẵn.\n"
        f"Luôn xưng 'cháu', gọi 'Bác', văn bản thuần KHÔNG Markdown (không **, *, #), ghi khoảng số bằng chữ 'từ ... đến ...'.\n"
        f"Dữ liệu thủ tục sẵn có tại phường:\n" + '\n'.join(services_lines) + "\n\n"
        + (f"Lịch sử hỏi đáp:\n{history_block}\n\n" if history_block else '')
        + f"Câu hỏi hiện tại của Bác: {query_text}\n"
        "Trả về đúng 1 JSON object có các khóa: answer (string), spokenSummary (string), matchedServiceId (string), "
        "counterInfo (string), requiredFormsAndDocs (array of strings), stepByStepGuide (array of strings), "
        "feeAndDuration (string), legalRegulations (array of strings), followUpSuggestions (array of strings)."
    )

    payload = {
        'contents': [{'parts': [{'text': prompt}]}],
        'generationConfig': {
            'responseMimeType': 'application/json',
        },
    }

    url = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-4-hydrogen:generateContent'
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode('utf-8'),
        headers={
            'Content-Type': 'application/json',
            'x-goog-api-key': api_key,
        },
        method='POST',
    )

    try:
        with urllib.request.urlopen(req, timeout=8) as resp:
            raw = json.loads(resp.read().decode('utf-8'))
        text = raw['candidates'][0]['content']['parts'][0]['text']
        parsed = json.loads(text)
        matched_id = (parsed.get('matchedServiceId') or '').strip()
        matched_srv = next((s for s in services if s.get('id') == matched_id), None)
        matched_counter = counter_map.get(matched_srv.get('counterId')) if matched_srv else None

        return {
            'mode': 'gemini_online',
            'answer': (parsed.get('answer') or '').strip(),
            'spokenSummary': (parsed.get('spokenSummary') or parsed.get('answer') or '').strip(),
            'spokenResponse': (parsed.get('answer') or '').strip(),
            'matchedServiceId': matched_id,
            'counterInfo': (parsed.get('counterInfo') or '').strip(),
            'requiredFormsAndDocs': parsed.get('requiredFormsAndDocs') or [],
            'stepByStepGuide': parsed.get('stepByStepGuide') or [],
            'feeAndDuration': (parsed.get('feeAndDuration') or '').strip(),
            'legalRegulations': parsed.get('legalRegulations') or [],
            'followUpSuggestions': parsed.get('followUpSuggestions') or [],
            'service': matched_srv,
            'counter': matched_counter,
            'officer': None,
            'isConfirmation': False,
            'suggestedQuestions': parsed.get('followUpSuggestions') or [],
        }
    except (urllib.error.URLError, urllib.error.HTTPError, TimeoutError, KeyError, ValueError, OSError):
        return None


def _offline_external_fallback(norm_query: str, services: List[Dict[str, Any]]) -> Dict[str, Any]:
    if any(w in norm_query for w in ['lam can cuoc', 'cap can cuoc', 'doi can cuoc', 'cap lai cccd', 'lam the cccd', 'lam cccd', 'the can cuoc']):
        msg = (
            'Dạ thưa Bác, thủ tục cấp mới, cấp đổi hoặc cấp lại thẻ Căn cước và tài khoản định danh VNeID mức 2 '
            'thuộc thẩm quyền của cơ quan Công an (Công an phường hoặc điểm cấp Căn cước Công an thành phố), '
            'không tiếp nhận tại Bộ phận Một cửa UBND phường ạ. '
            'Nếu Bác cần cài đặt, kích hoạt hoặc hướng dẫn nộp hồ sơ trực tuyến bằng VNeID tại phường, '
            'Bác có thể đến Quầy Hướng dẫn gặp đồng chí Phạm Duy Đại hoặc Ô số 6 gặp đồng chí Phạm Thị Thái Nguyên để được giúp đỡ miễn phí ạ.'
        )
        return {
            'mode': 'offline_sqlite',
            'answer': msg,
            'spokenSummary': 'Thưa Bác, cấp đổi thẻ Căn cước do cơ quan Công an thực hiện. Tại phường có hỗ trợ cài đặt VNeID và nộp hồ sơ trực tuyến miễn phí.',
            'spokenResponse': msg,
            'matchedServiceId': 'srv-ho-tro-vneid-dvc',
            'counterInfo': 'Thẩm quyền cấp thẻ Căn cước: Cơ quan Công an · Hỗ trợ VNeID tại phường: Quầy Hướng dẫn (Đ/c Phạm Duy Đại)',
            'requiredFormsAndDocs': [
                'Mang theo Căn cước công dân cũ (nếu cấp đổi) hoặc số định danh cá nhân.',
                'Đến trụ sở Công an phường hoặc điểm tiếp nhận hồ sơ Căn cước của Công an.',
            ],
            'stepByStepGuide': [
                'Bước 1: Bác mang giấy tờ tùy thân đến Công an phường hoặc đặt lịch trên ứng dụng VNeID.',
                'Bước 2: Thu nhận vân tay, chụp ảnh chân dung và xác nhận thông tin tại cơ quan Công an.',
                'Bước 3: Nếu cần hướng dẫn thao tác VNeID trên điện thoại, ghé Quầy Hướng dẫn UBND phường để cán bộ hỗ trợ miễn phí.',
            ],
            'feeAndDuration': 'Theo quy định của Bộ Công an và Thông tư 59/2019/TT-BTC (người cao tuổi thuộc diện được miễn/giảm theo quy định).',
            'legalRegulations': [
                'Luật Căn cước số 26/2023/QH15',
                'Nghị định 70/2024/NĐ-CP quy định chi tiết Luật Căn cước',
            ],
            'followUpSuggestions': [
                'Hỗ trợ cài đặt VNeID và nộp hồ sơ trực tuyến',
                'Chứng thực bản sao căn cước công dân',
                'Thủ tục trợ cấp người cao tuổi',
            ],
            'service': next((s for s in services if s.get('id') == 'srv-ho-tro-vneid-dvc'), None),
            'counter': None,
            'officer': None,
            'isConfirmation': False,
            'suggestedQuestions': [],
        }

    if any(w in norm_query for w in ['so do', 'cap so do', 'lam so do', 'so hong', 'sang ten dat', 'tach thua', 'bien dong dat dai', 'giay chung nhan quyen su dung dat']):
        msg = (
            'Dạ thưa Bác, thủ tục cấp Giấy chứng nhận quyền sử dụng đất (Sổ đỏ) lần đầu hoặc đăng ký biến động, sang tên nhà đất '
            'thuộc thẩm quyền tiếp nhận của Văn phòng Đăng ký đất đai / Chi nhánh Văn phòng Đăng ký đất đai khu vực và cơ quan có thẩm quyền theo Luật Đất đai 2024. '
            'Tại UBND phường sẽ hỗ trợ Bác phần chứng thực bản sao giấy tờ, chứng thực chữ ký hợp đồng hoặc xác nhận tình trạng hôn nhân để bổ sung hồ sơ nhà đất ạ.'
        )
        return {
            'mode': 'offline_sqlite',
            'answer': msg,
            'spokenSummary': 'Thưa Bác, hồ sơ cấp sổ đỏ và sang tên nhà đất nộp tại Văn phòng Đăng ký đất đai. Phường hỗ trợ chứng thực giấy tờ và xác nhận tình trạng hôn nhân.',
            'spokenResponse': msg,
            'matchedServiceId': 'srv-xac-nhan-hon-nhan',
            'counterInfo': 'Cơ quan tiếp nhận chính: Văn phòng Đăng ký đất đai / Chi nhánh khu vực · UBND phường hỗ trợ chứng thực & xác nhận hôn nhân (Ô số 1)',
            'requiredFormsAndDocs': [
                'Giấy chứng nhận quyền sử dụng đất (bản gốc), CCCD các bên, hợp đồng chuyển nhượng/tặng cho công chứng.',
                'Giấy xác nhận tình trạng hôn nhân hoặc Giấy đăng ký kết hôn (có thể xin cấp tại Ô số 1 UBND phường).',
            ],
            'stepByStepGuide': [
                'Bước 1: Chuẩn bị bản sao chứng thực giấy tờ và Giấy xác nhận tình trạng hôn nhân (làm tại Ô số 1 UBND phường nếu cần).',
                'Bước 2: Nộp hồ sơ tại Bộ phận Một cửa cấp khu vực hoặc Văn phòng Đăng ký đất đai.',
                'Bước 3: Thực hiện nghĩa vụ tài chính theo thông báo của cơ quan thuế và nhận kết quả.',
            ],
            'feeAndDuration': 'Phí thẩm định và lệ phí trước bạ theo quy định của Luật Đất đai 2024 và HĐND thành phố.',
            'legalRegulations': [
                'Luật Đất đai năm 2024 (Luật số 31/2024/QH15)',
                'Nghị định 101/2024/NĐ-CP về điều tra cơ bản đất đai và đăng ký cấp Giấy chứng nhận',
            ],
            'followUpSuggestions': [
                'Cấp Giấy xác nhận tình trạng hôn nhân',
                'Chứng thực bản sao giấy tờ',
                'Chứng thực chữ ký',
            ],
            'service': next((s for s in services if s.get('id') == 'srv-xac-nhan-hon-nhan'), None),
            'counter': None,
            'officer': None,
            'isConfirmation': False,
            'suggestedQuestions': [],
        }

    fallback_msg = (
        'Dạ thưa Bác! Nội dung Bác hỏi nằm ngoài danh mục 15 thủ tục và quy định sẵn có của phường '
        '(và máy Kiosk đang chạy chế độ Offline chưa kết nối mạng tới Gemini AI). '
        'Bác vui lòng ghé Quầy Hướng dẫn (đồng chí Phạm Duy Đại) để được cán bộ chỉ dẫn trực tiếp đúng cơ quan có thẩm quyền, '
        'hoặc chạm vào một trong các thủ tục sẵn có của phường bên dưới ạ.'
    )
    return {
        'mode': 'offline_sqlite',
        'answer': fallback_msg,
        'spokenSummary': fallback_msg,
        'spokenResponse': fallback_msg,
        'matchedServiceId': '',
        'counterInfo': 'Quầy Hướng dẫn (Đ/c Phạm Duy Đại) hỗ trợ chỉ dẫn miễn phí',
        'requiredFormsAndDocs': [],
        'stepByStepGuide': [],
        'feeAndDuration': '',
        'legalRegulations': [],
        'followUpSuggestions': [
            'Làm giấy khai sinh cho cháu cần giấy tờ và mẫu đơn gì?',
            'Thủ tục trợ cấp hàng tháng cho người cao tuổi từ 70 đến 80 tuổi',
            'Đăng ký kết hôn nộp ở đâu và mất bao lâu?',
            'Chứng thực bản sao căn cước công dân hết bao nhiêu tiền?',
            'Đăng ký hộ kinh doanh quán ăn, cửa hàng cần gì?',
        ],
        'service': None,
        'counter': None,
        'officer': None,
        'isConfirmation': False,
        'suggestedQuestions': [],
    }


def analyze_citizen_speech(
    query_text: str,
    services: List[Dict[str, Any]],
    counters: List[Dict[str, Any]],
    officers: List[Dict[str, Any]],
    ward: Dict[str, Any],
    active_service_id: Optional[str] = None,
    history: Optional[List[Dict[str, str]]] = None,
) -> Dict[str, Any]:
    norm_query = remove_vietnamese_tones(query_text)

    # 1. Kiểm tra xác nhận đã hiểu / cảm ơn
    confirmation_keywords = [
        'da ro', 'da hieu', 'hieu roi', 'cam on', 'cam on chau', 'cam on em',
        'biet roi', 'duoc roi', 'xong roi', 'khong can nua', 'thoi duoc roi',
    ]
    if any(k in norm_query for k in confirmation_keywords) and len(norm_query.split()) <= 10:
        msg = (
            'Dạ vâng, cháu rất vui vì đã hỗ trợ được Bác! '
            'Kính chúc Bác luôn dồi dào sức khỏe và một ngày thật nhiều niềm vui. '
            'Bác có thể bấm đóng cửa sổ hoặc hỏi tiếp bất cứ lúc nào ạ.'
        )
        return {
            'mode': 'offline_sqlite',
            'answer': msg,
            'spokenSummary': msg,
            'spokenResponse': msg,
            'matchedServiceId': '',
            'counterInfo': '',
            'requiredFormsAndDocs': [],
            'stepByStepGuide': [],
            'feeAndDuration': '',
            'legalRegulations': [],
            'followUpSuggestions': [
                'Làm giấy khai sinh cho cháu',
                'Thủ tục trợ cấp người cao tuổi',
                'Chứng thực bản sao căn cước',
            ],
            'service': None,
            'counter': None,
            'officer': None,
            'isConfirmation': True,
            'suggestedQuestions': [],
        }

    # 2. Khớp trực tiếp Câu hỏi thường gặp (FAQ) lưu trong hệ thống -> trả lời từ SQLite, KHÔNG dùng Gemini
    faq_pair = _find_matching_faq(norm_query, services)
    if faq_pair:
        srv, faq_item = faq_pair
        return _format_structured_from_service(srv, counters, officers, focus='faq', faq_override=faq_item)

    # 3. Các thủ tục NGOÀI danh mục hệ thống (Sổ đỏ, Căn cước mới, Hộ chiếu, Bằng lái xe, Tạm trú...)
    # -> Chỉ gọi Gemini AI nếu KHÔNG gắn với thủ tục sẵn có tại phường
    if _is_explicit_external_procedure(norm_query, services):
        gemini_result = _try_gemini_if_configured(
            query_text=query_text,
            history=history or [],
            services=services,
            counters=counters,
            ward=ward,
        )
        if gemini_result and gemini_result.get('answer'):
            return gemini_result
        return _offline_external_fallback(norm_query, services)

    # 4. Đối chiếu toàn bộ 15 thủ tục trong SQLite (hồ sơ giấy tờ, biểu phí, thời gian hoàn thành, quy trình, quy định)
    focus = _detect_focus(norm_query)
    tokens = [t for t in norm_query.split() if len(t) > 1 and t not in GENERIC_STOPWORDS]
    best_match: Optional[Dict[str, Any]] = None
    highest_score = 0

    for srv in services:
        score = 0
        norm_name = remove_vietnamese_tones(srv.get('name', ''))
        norm_summary = remove_vietnamese_tones(srv.get('summary', ''))
        keywords = srv.get('searchKeywords', [])
        norm_keywords = ' '.join(remove_vietnamese_tones(k) for k in keywords)
        norm_docs = ' '.join(remove_vietnamese_tones(d.get('name', '')) for d in (srv.get('requiredDocuments') or []))
        code = (srv.get('code') or '').lower()

        if len(norm_query) >= 4 and norm_query in norm_name:
            score += 45
        if len(norm_query) >= 4 and norm_query in norm_keywords:
            score += 35
        if len(norm_query) >= 6 and norm_query in norm_summary:
            score += 20
        if code and code in norm_query:
            score += 60

        for tok in tokens:
            if tok in norm_name:
                score += 6
            if tok in norm_keywords:
                score += 5
            if tok in norm_summary:
                score += 2
            if tok in norm_docs:
                score += 1

        srv_id = srv.get('id', '')
        if re.search(r'(khai sinh|sinh con|chau moi sinh|giay khai sinh|lam khai sinh|giay chung sinh)', norm_query) and srv_id == 'srv-khai-sinh':
            score += 65
        if re.search(r'(ket hon|lay vo|lay chong|dang ky ket hon)', norm_query) and srv_id == 'srv-ket-hon':
            score += 65
        if re.search(r'(khai tu|nguoi mat|nguoi chet|qua doi|mai tang|chung tu|bao tu|xoa thuong tru)', norm_query) and srv_id == 'srv-khai-tu':
            score += 65
        if re.search(r'(cong chung|sao y|sao i|photo cong chung|chung thuc ban sao|ban sao tu ban chinh)', norm_query) and srv_id == 'srv-chung-thuc-ban-sao':
            score += 65
        if re.search(r'(chu ky|so yeu ly lich|uy quyen|chung thuc chu ky|giay cam ket)', norm_query) and srv_id == 'srv-chung-thuc-chu-ky':
            score += 70
        if re.search(r'(doc than|tinh trang hon nhan|xac nhan hon nhan)', norm_query) and srv_id == 'srv-xac-nhan-hon-nhan':
            score += 65
        if re.search(r'(ton giao|tin nguong|le hoi|sinh hoat tap trung|chua|nha tho)', norm_query) and srv_id == 'srv-ton-giao-sinh-hoat':
            score += 65
        if re.search(r'(ho kinh doanh|mo quan|tap hoa|buon ban|cua hang|kinh doanh ca the|giay phep kinh doanh|dang ky kinh doanh)', norm_query) and srv_id == 'srv-ho-kinh-doanh-moi':
            score += 65
        if re.search(r'(an toan thuc pham|attp|ve sinh quan an|ve sinh thuc pham|bep an|du dieu kien an toan)', norm_query) and srv_id == 'srv-an-toan-thuc-pham':
            score += 65
        if re.search(r'(70 tuoi|75 tuoi|80 tuoi|nguoi gia|tro cap xa hoi|nguoi cao tuoi|tro cap nguoi cao)', norm_query) and srv_id == 'srv-tro-cap-nguoi-cao-tuoi':
            score += 70
        if re.search(r'(huu tri|luong huu|che do huu tri|tro cap huu tri|nghi huu|so huu|tien huu|bao hiem xa hoi|bhxh|vssid|tuat)', norm_query) and srv_id == 'srv-huu-tri':
            score += 20 if re.search(r'(chu ky|uy quyen)', norm_query) else 75
        if re.search(r'(khuyet tat|tan tat|da cam|muc do khuyet tat|giam dinh y khoa)', norm_query) and srv_id == 'srv-tro-cap-khuyet-tat':
            score += 65
        if re.search(r'(hoc phi|mien giam|sinh vien|chi phi hoc tap|ho ngheo di hoc)', norm_query) and srv_id == 'srv-mien-giam-hoc-phi':
            score += 65
        if re.search(r'(thuoc la|ban le ruou|ban ruou|ruou bia|do uong co con)', norm_query) and srv_id == 'srv-ban-le-thuoc-la-ruou':
            score += 65
        if re.search(r'(vneid|vi en ai di|dinh danh muc 2|dinh danh dien tu|cai dat vneid|kich hoat vneid|nop ho so online|nop truc tuyen|dich vu cong truc tuyen|tro giup so)', norm_query) and srv_id == 'srv-ho-tro-vneid-dvc':
            score += 55

        if score > highest_score:
            highest_score = score
            best_match = srv

    # Hỗ trợ câu hỏi nối tiếp về cùng thủ tục đang trao đổi
    if active_service_id and focus != 'general' and (not best_match or highest_score < 20):
        active_srv = next((s for s in services if s.get('id') == active_service_id), None)
        if active_srv:
            best_match = active_srv
            highest_score = max(highest_score, 30)

    if best_match and highest_score >= 12:
        explicit_outside = any(p in norm_query for p in EXPLICIT_OUTSIDE_SYSTEM_PATTERNS)
        asks_extra = explicit_outside or (
            any(p in norm_query for p in EXTRA_OUT_OF_SYSTEM_PATTERNS)
            and focus not in {'fee_duration', 'forms', 'legal', 'counter'}
        )
        if asks_extra:
            gemini_result = _try_gemini_if_configured(
                query_text=query_text,
                history=history or [],
                services=services,
                counters=counters,
                ward=ward,
            )
            if gemini_result and gemini_result.get('answer'):
                return gemini_result
        # Truy vấn trực tiếp từ SQLite hệ thống, KHÔNG gọi Gemini
        return _format_structured_from_service(best_match, counters, officers, focus=focus)

    # 5. Quầy hướng dẫn / Khu tiện ích / Giờ làm việc phường -> Trả lời từ SQLite, KHÔNG gọi Gemini
    has_guide = bool(re.search(r'(so thu tu|viet don|viet ho|gap ai dau tien|huong dan)', norm_query))
    has_facility = bool(re.search(r'(photo|sao chup|nuoc uong|kinh lup)', norm_query))

    if has_guide and has_facility:
        guide_counter = next((c for c in counters if c.get('id') == 'counter-guide'), counters[0] if counters else {})
        msg = (
            'Dạ thưa Bác! Nếu mắt kém chưa viết được tờ khai, Bác ghé Quầy Hướng dẫn ngay cửa vào gặp đồng chí Phạm Duy Đại '
            'để được phát mẫu và viết hộ miễn phí; còn cần photocopy giấy tờ thì ghé Khu Tiện ích gặp đồng chí Mai Thị Thanh Tâm '
            'để được photo hoàn toàn miễn phí ạ!'
        )
        return {
            'mode': 'offline_sqlite',
            'answer': msg,
            'spokenSummary': msg,
            'spokenResponse': msg,
            'matchedServiceId': '',
            'counterInfo': 'Quầy Hướng dẫn (Đ/c Phạm Duy Đại) & Khu Tiện ích (Đ/c Mai Thị Thanh Tâm)',
            'requiredFormsAndDocs': ['Mang theo CCCD gắn chip hoặc giấy tờ bản chính để được viết hộ và photocopy miễn phí.'],
            'stepByStepGuide': [
                'Bước 1: Ghé Quầy Hướng dẫn (Đ/c Phạm Duy Đại) nhận mẫu đơn, viết hộ và lấy số thứ tự.',
                'Bước 2: Ghé Khu Tiện ích (Đ/c Mai Thị Thanh Tâm) photocopy miễn phí nếu cần.',
            ],
            'feeAndDuration': 'Hoàn toàn miễn phí tại Quầy Hướng dẫn & Khu Tiện ích.',
            'legalRegulations': ['Mô hình Bộ phận Một cửa thân thiện UBND Phường Sơn Trà'],
            'followUpSuggestions': [
                'Làm giấy khai sinh cho cháu cần giấy tờ gì?',
                'Thủ tục trợ cấp người cao tuổi (70 - 80 tuổi)',
                'Chứng thực bản sao căn cước công dân hết bao nhiêu tiền?',
            ],
            'service': None,
            'counter': guide_counter,
            'officer': None,
            'isConfirmation': False,
            'suggestedQuestions': [],
        }

    if has_guide:
        guide_counter = next((c for c in counters if c.get('id') == 'counter-guide'), counters[0] if counters else {})
        guide_officer = next((o for o in officers if o.get('counterId') == 'counter-guide'), None)
        msg = (
            'Dạ thưa Bác! Để lấy số thứ tự, nhận mẫu tờ khai theo quy định hoặc nhờ viết hộ đơn, '
            'Bác đến ngay Quầy Hướng dẫn ở cửa ra vào gặp đồng chí Phạm Duy Đại nhé ạ. '
            'Đồng chí Đại sẽ phát mẫu đơn, viết hộ miễn phí cho người cao tuổi và hướng dẫn Bác đến đúng ô chuyên môn ạ!'
        )
        return {
            'mode': 'offline_sqlite',
            'answer': msg,
            'spokenSummary': 'Thưa Bác, Quầy Hướng dẫn ở ngay cửa ra vào (đồng chí Phạm Duy Đại) phát mẫu tờ khai, viết hộ và lấy số thứ tự miễn phí cho Bác ạ.',
            'spokenResponse': msg,
            'matchedServiceId': '',
            'counterInfo': f"{guide_counter.get('code', 'Quầy Hướng dẫn')} · {guide_counter.get('officerName', 'Đ/c Phạm Duy Đại')}",
            'requiredFormsAndDocs': [
                'Mang theo Căn cước công dân gắn chip để cán bộ kiểm tra và điền thông tin chính xác.',
                'Không cần mua hay tự in mẫu đơn từ nhà, Quầy Hướng dẫn phát miễn phí.',
            ],
            'stepByStepGuide': [
                'Bước 1: Ghé Quầy Hướng dẫn ngay cửa vào gặp Đ/c Phạm Duy Đại.',
                'Bước 2: Nêu nhu cầu để được phát mẫu tờ khai, viết hộ (nếu cần) và bấm số thứ tự.',
            ],
            'feeAndDuration': 'Hỗ trợ hướng dẫn, viết hộ và lấy số hoàn toàn miễn phí.',
            'legalRegulations': ['Quy chế thực hiện cơ chế một cửa tại UBND Phường Sơn Trà'],
            'followUpSuggestions': [
                'Làm giấy khai sinh cho cháu',
                'Thủ tục trợ cấp người cao tuổi (70 - 80 tuổi)',
                'Chứng thực bản sao căn cước công dân',
            ],
            'service': None,
            'counter': guide_counter,
            'officer': guide_officer,
            'isConfirmation': False,
            'suggestedQuestions': [],
        }

    if has_facility:
        facility_counter = next((c for c in counters if c.get('id') == 'counter-facility'), counters[0] if counters else {})
        facility_officer = next((o for o in officers if o.get('counterId') == 'counter-facility'), None)
        msg = (
            'Dạ thưa Bác! UBND phường có bố trí máy photocopy miễn phí, kính lúp đọc chữ và nước uống nóng lạnh phục vụ bà con '
            'tại Khu Tiện ích, do đồng chí Mai Thị Thanh Tâm phụ trách. Bác cứ ghé qua photo giấy tờ mà không tốn tiền đâu ạ!'
        )
        return {
            'mode': 'offline_sqlite',
            'answer': msg,
            'spokenSummary': 'Thưa Bác, Khu Tiện ích (đồng chí Mai Thị Thanh Tâm) hỗ trợ photocopy, nước uống và kính lúp miễn phí cho người dân ạ.',
            'spokenResponse': msg,
            'matchedServiceId': '',
            'counterInfo': f"{facility_counter.get('code', 'Khu Tiện ích')} · {facility_counter.get('officerName', 'Đ/c Mai Thị Thanh Tâm')}",
            'requiredFormsAndDocs': ['Mang theo giấy tờ bản chính cần sao chụp.'],
            'stepByStepGuide': ['Ghé Khu Tiện ích gặp Đ/c Mai Thị Thanh Tâm để được photocopy miễn phí.'],
            'feeAndDuration': 'Hoàn toàn miễn phí phục vụ công dân.',
            'legalRegulations': ['Mô hình Bộ phận Một cửa thân thiện phục vụ nhân dân UBND Phường Sơn Trà'],
            'followUpSuggestions': [
                'Chứng thực bản sao căn cước công dân',
                'Làm giấy khai sinh cho cháu',
                'Đăng ký kết hôn',
            ],
            'service': None,
            'counter': facility_counter,
            'officer': facility_officer,
            'isConfirmation': False,
            'suggestedQuestions': [],
        }

    if re.search(r'(gio lam viec|may gio|mo cua|dong cua|dia chi|so dien thoai|hotline|thu bay|chu nhat)', norm_query) and not _has_built_in_ward_anchor(norm_query, services):
        msg = (
            f"Dạ thưa Bác! Bộ phận Một cửa UBND {ward.get('name', 'Phường Sơn Trà')} đặt tại {ward.get('address', '')}. "
            f"Giờ tiếp nhận hồ sơ: {ward.get('working_hours', 'Sáng 07h30 - 11h30 | Chiều 13h30 - 17h00')} (Thứ Bảy và Chủ Nhật nghỉ). "
            f"Đường dây nóng hỗ trợ: {ward.get('hotline', '0913 415 457')} ạ."
        )
        return {
            'mode': 'offline_sqlite',
            'answer': msg,
            'spokenSummary': msg,
            'spokenResponse': msg,
            'matchedServiceId': '',
            'counterInfo': f"{ward.get('address', '')} · Hotline: {ward.get('hotline', '')}",
            'requiredFormsAndDocs': [],
            'stepByStepGuide': [],
            'feeAndDuration': f"Giờ làm việc: {ward.get('working_hours', '')}",
            'legalRegulations': [],
            'followUpSuggestions': [
                'Làm giấy khai sinh cho cháu cần giấy tờ gì?',
                'Thủ tục trợ cấp người cao tuổi',
                'Chứng thực bản sao căn cước công dân',
            ],
            'service': None,
            'counter': None,
            'officer': None,
            'isConfirmation': False,
            'suggestedQuestions': [],
        }

    # 6. Không khớp thủ tục và quy định sẵn có -> Hỏi mở rộng Gemini AI (nếu có mạng & API key), không có thì fallback offline
    gemini_result = _try_gemini_if_configured(
        query_text=query_text,
        history=history or [],
        services=services,
        counters=counters,
        ward=ward,
    )
    if gemini_result and gemini_result.get('answer'):
        return gemini_result

    return _offline_external_fallback(norm_query, services)
