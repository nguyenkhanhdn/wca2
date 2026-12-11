import React, { useState, useEffect } from 'react';
import {
  X,
  Users,
  Smartphone,
  MapPin,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Clock,
  ShieldCheck,
  Save
} from 'lucide-react';
import { ResidentialGroup, Ward } from '../types';
import { WardDigitalMap } from './WardDigitalMap';

interface ResidentialGroupModalProps {
  isOpen: boolean;
  initialGroup: ResidentialGroup | null;
  isNew: boolean;
  wards: Ward[];
  existingWardGroups: ResidentialGroup[];
  onClose: () => void;
  onSave: (group: ResidentialGroup) => void;
}

const SCHEDULE_PRESETS = [
  'Trực tiếp tại Nhà văn hóa 18h00 - 20h00 (Thứ 3, 5, 7) hoặc hỗ trợ tại nhà khi gọi',
  'Hỗ trợ người cao tuổi từ 08h00 - 17h00 hằng ngày qua Zalo/SMS',
  'Đến nhà hỗ trợ người cao tuổi, người khó khăn đi lại trong vòng 30 phút',
  'Hỗ trợ kiểm tra trước giấy tờ mỗi sáng Thứ 2, 4, 6 tại Nhà văn hóa'
];

const ROLE_OPTIONS = [
  'Tổ trưởng Tổ dân phố',
  'Khối trưởng',
  'Trưởng thôn',
  'Quyền Tổ trưởng Tổ dân phố',
  'Phó Tổ trưởng phụ trách'
];

const normalizePhoneDigits = (val: string) => val.replace(/\D/g, '');
const isValidPhone = (val: string) => {
  const digits = normalizePhoneDigits(val);
  return digits.length >= 9 && digits.length <= 11 && digits.startsWith('0');
};

export const ResidentialGroupModal: React.FC<ResidentialGroupModalProps> = ({
  isOpen,
  initialGroup,
  isNew,
  wards,
  existingWardGroups,
  onClose,
  onSave
}) => {
  const [form, setForm] = useState<ResidentialGroup | null>(initialGroup);
  const [leaderZaloSame, setLeaderZaloSame] = useState(true);
  const [digitalZaloSame, setDigitalZaloSame] = useState(true);
  const [newMemberName, setNewMemberName] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<'all' | 'map'>('all');

  useEffect(() => {
    if (initialGroup) {
      setForm({
        ...initialGroup,
        leaderRole: initialGroup.leaderRole || 'Tổ trưởng Tổ dân phố',
        digitalTeamZaloPhone: initialGroup.digitalTeamZaloPhone || initialGroup.digitalTeamPhone,
        digitalTeamMembers: initialGroup.digitalTeamMembers || [],
        isActive: initialGroup.isActive !== false
      });
      setLeaderZaloSame(
        !initialGroup.leaderZaloPhone ||
          normalizePhoneDigits(initialGroup.leaderZaloPhone) ===
            normalizePhoneDigits(initialGroup.leaderPhone)
      );
      setDigitalZaloSame(
        !initialGroup.digitalTeamZaloPhone ||
          normalizePhoneDigits(initialGroup.digitalTeamZaloPhone) ===
            normalizePhoneDigits(initialGroup.digitalTeamPhone)
      );
      setValidationError(null);
      setNewMemberName('');
      setActiveSection('all');
    }
  }, [initialGroup]);

  if (!isOpen || !form) return null;

  const targetWard = wards.find((w) => w.id === form.wardId) || wards[0];

  const handleAddMember = () => {
    const clean = newMemberName.trim();
    if (!clean) return;
    const current = form.digitalTeamMembers || [];
    if (current.includes(clean)) {
      setNewMemberName('');
      return;
    }
    setForm({ ...form, digitalTeamMembers: [...current, clean] });
    setNewMemberName('');
  };

  const handleRemoveMember = (index: number) => {
    const current = form.digitalTeamMembers || [];
    setForm({
      ...form,
      digitalTeamMembers: current.filter((_, idx) => idx !== index)
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (!form.name.trim()) {
      setValidationError('Vui lòng nhập tên Tổ dân phố / Khối phố.');
      return;
    }
    if (!form.leaderName.trim()) {
      setValidationError('Vui lòng nhập họ tên Tổ trưởng Tổ dân phố.');
      return;
    }
    if (!isValidPhone(form.leaderPhone)) {
      setValidationError(
        'Số điện thoại Tổ trưởng chưa hợp lệ (cần gồm 10–11 chữ số, bắt đầu bằng số 0).'
      );
      return;
    }
    const finalLeaderZalo = leaderZaloSame ? form.leaderPhone : form.leaderZaloPhone;
    if (!isValidPhone(finalLeaderZalo)) {
      setValidationError('Số Zalo của Tổ trưởng chưa hợp lệ (cần bắt đầu bằng số 0, gồm 10–11 số).');
      return;
    }
    if (form.deputyLeaderPhone?.trim() && !isValidPhone(form.deputyLeaderPhone)) {
      setValidationError('Số điện thoại Tổ phó / người thay thế chưa hợp lệ.');
      return;
    }
    if (!form.digitalTeamLeader.trim()) {
      setValidationError('Vui lòng nhập tên đầu mối / Tổ trưởng Tổ Công nghệ số cộng đồng.');
      return;
    }
    if (!isValidPhone(form.digitalTeamPhone)) {
      setValidationError(
        'Số điện thoại Tổ Công nghệ số cộng đồng chưa hợp lệ (cần bắt đầu bằng số 0, gồm 10–11 số).'
      );
      return;
    }
    const finalDigitalZalo = digitalZaloSame
      ? form.digitalTeamPhone
      : form.digitalTeamZaloPhone || form.digitalTeamPhone;
    if (!isValidPhone(finalDigitalZalo)) {
      setValidationError('Số Zalo Tổ Công nghệ số cộng đồng chưa hợp lệ.');
      return;
    }

    onSave({
      ...form,
      name: form.name.trim(),
      areaDescription: form.areaDescription.trim(),
      meetingPoint: form.meetingPoint.trim(),
      leaderName: form.leaderName.trim(),
      leaderRole: form.leaderRole?.trim() || 'Tổ trưởng Tổ dân phố',
      leaderPhone: form.leaderPhone.trim(),
      leaderZaloPhone: finalLeaderZalo.trim(),
      deputyLeaderName: form.deputyLeaderName?.trim() || '',
      deputyLeaderPhone: form.deputyLeaderPhone?.trim() || '',
      digitalTeamName: form.digitalTeamName.trim() || `Tổ Công nghệ số ${form.name.trim()}`,
      digitalTeamLeader: form.digitalTeamLeader.trim(),
      digitalTeamPhone: form.digitalTeamPhone.trim(),
      digitalTeamZaloPhone: finalDigitalZalo.trim(),
      digitalTeamMembers: form.digitalTeamMembers || [],
      supportSchedule:
        form.supportSchedule.trim() || 'Hỗ trợ người cao tuổi từ 08h00 - 17h00 hằng ngày',
      verifiedBy: form.verifiedBy?.trim() || `UBND ${targetWard?.name || 'Phường'}`,
      isActive: form.isActive !== false
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-sm overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-4 max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-[#0c4a6e] to-[#0369a1] text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
              <Users className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h3 className="font-black text-base sm:text-lg">
                {isNew
                  ? 'Thêm mới Tổ dân phố & Tổ Công nghệ số cộng đồng'
                  : `Cập nhật thông tin: ${form.name}`}
              </h3>
              <p className="text-xs text-sky-100">
                Đảm bảo số điện thoại, Zalo, người phụ trách và vị trí Nhà văn hóa chính xác để công dân liên hệ 1 chạm
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-white/15 text-white cursor-pointer"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sub-view switcher for fast navigation on smaller screens */}
        <div className="px-6 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveSection('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                activeSection === 'all'
                  ? 'bg-sky-700 text-white shadow-2xs'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              Thông tin Tổ trưởng &amp; Tổ CNSCĐ
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('map')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                activeSection === 'map'
                  ? 'bg-sky-700 text-white shadow-2xs'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>Ghim vị trí trên Bản đồ số ({form.mapX}%, {form.mapY}%)</span>
            </button>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={form.isActive !== false}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
              className="w-4 h-4 accent-emerald-600 rounded"
            />
            <span className={form.isActive !== false ? 'text-emerald-700' : 'text-amber-700'}>
              {form.isActive !== false ? 'Đang hoạt động hỗ trợ' : 'Tạm ngưng / Đang kiện toàn'}
            </span>
          </label>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
          {validationError && (
            <div className="p-3.5 rounded-2xl bg-red-50 border border-red-300 text-red-900 font-bold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{validationError}</span>
            </div>
          )}

          {activeSection === 'all' && (
            <>
              {/* Section 1: Basic Ward & Neighborhood Info */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <h4 className="font-black text-slate-900 text-sm flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#163a5f]" />
                  <span>1. Thông tin Tổ dân phố / Khối phố &amp; Điểm sinh hoạt</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Phường / Xã trực thuộc:</label>
                    <select
                      value={form.wardId}
                      onChange={(e) => setForm({ ...form, wardId: e.target.value })}
                      className="w-full p-2.5 rounded-xl border border-slate-300 bg-white font-bold text-slate-900"
                    >
                      {wards.map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="font-bold text-slate-700 block mb-1">
                      Tên Tổ dân phố / Khối phố <span className="text-red-600">*</span>:
                    </label>
                    <input
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="Ví dụ: Tổ dân phố 12 - Mân Thái"
                      className="w-full p-2.5 rounded-xl border border-slate-300 bg-white font-bold text-slate-900"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      Khu vực / Các tuyến đường, kiệt phụ trách:
                    </label>
                    <input
                      type="text"
                      required
                      value={form.areaDescription}
                      onChange={(e) => setForm({ ...form, areaDescription: e.target.value })}
                      placeholder="Ví dụ: Đường Nguyễn Phan Vinh, kiệt 08 và kiệt 14"
                      className="w-full p-2.5 rounded-xl border border-slate-300 bg-white"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      Nhà văn hóa / Điểm tiếp dân cố định:
                    </label>
                    <input
                      type="text"
                      required
                      value={form.meetingPoint}
                      onChange={(e) => setForm({ ...form, meetingPoint: e.target.value })}
                      placeholder="Ví dụ: Nhà văn hóa Tổ 12 (Kiệt 14 Nguyễn Phan Vinh)"
                      className="w-full p-2.5 rounded-xl border border-slate-300 bg-white"
                    />
                  </div>
                </div>
              </div>

              {/* Section 2: Tổ trưởng & Tổ phó */}
              <div className="p-4 rounded-2xl bg-sky-50/60 border border-sky-200 space-y-3">
                <h4 className="font-black text-[#152c44] text-sm flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#163a5f]" />
                  <span>2. Thông tin Tổ trưởng / Khối trưởng &amp; Người dự phòng</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Chức danh:</label>
                    <select
                      value={form.leaderRole || 'Tổ trưởng Tổ dân phố'}
                      onChange={(e) => setForm({ ...form, leaderRole: e.target.value })}
                      className="w-full p-2.5 rounded-xl border border-slate-300 bg-white font-semibold"
                    >
                      {ROLE_OPTIONS.map((role) => (
                        <option key={role} value={role}>
                          {role}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      Họ và tên Tổ trưởng <span className="text-red-600">*</span>:
                    </label>
                    <input
                      type="text"
                      required
                      value={form.leaderName}
                      onChange={(e) => setForm({ ...form, leaderName: e.target.value })}
                      placeholder="Ví dụ: Bác Nguyễn Văn Hòa"
                      className="w-full p-2.5 rounded-xl border border-slate-300 bg-white font-bold"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      Số điện thoại Gọi &amp; SMS <span className="text-red-600">*</span>:
                    </label>
                    <input
                      type="tel"
                      required
                      value={form.leaderPhone}
                      onChange={(e) => {
                        const val = e.target.value;
                        setForm({
                          ...form,
                          leaderPhone: val,
                          leaderZaloPhone: leaderZaloSame ? val : form.leaderZaloPhone
                        });
                      }}
                      placeholder="0905xxxxxx"
                      className="w-full p-2.5 rounded-xl border border-slate-300 bg-white font-mono font-bold text-[#163a5f]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                  <div>
                    <label className="inline-flex items-center gap-2 font-bold text-slate-700 cursor-pointer py-2">
                      <input
                        type="checkbox"
                        checked={leaderZaloSame}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setLeaderZaloSame(checked);
                          if (checked) {
                            setForm({ ...form, leaderZaloPhone: form.leaderPhone });
                          }
                        }}
                        className="w-4 h-4 accent-[#0068ff] rounded"
                      />
                      <span>Số Zalo trùng với số ĐT trên</span>
                    </label>
                    {!leaderZaloSame && (
                      <input
                        type="tel"
                        required
                        value={form.leaderZaloPhone}
                        onChange={(e) => setForm({ ...form, leaderZaloPhone: e.target.value })}
                        placeholder="Nhập số Zalo riêng của Tổ trưởng"
                        className="w-full p-2.5 rounded-xl border border-blue-300 bg-white font-mono font-bold text-[#0068ff]"
                      />
                    )}
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      Tổ phó / Người hỗ trợ thay thế (nếu có):
                    </label>
                    <input
                      type="text"
                      value={form.deputyLeaderName || ''}
                      onChange={(e) => setForm({ ...form, deputyLeaderName: e.target.value })}
                      placeholder="Ví dụ: Chú Lê Văn Tám"
                      className="w-full p-2.5 rounded-xl border border-slate-300 bg-white"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      SĐT Tổ phó / Dự phòng:
                    </label>
                    <input
                      type="tel"
                      value={form.deputyLeaderPhone || ''}
                      onChange={(e) => setForm({ ...form, deputyLeaderPhone: e.target.value })}
                      placeholder="09xxxxxxxx"
                      className="w-full p-2.5 rounded-xl border border-slate-300 bg-white font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Section 3: Tổ Công nghệ số cộng đồng */}
              <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200 space-y-3">
                <h4 className="font-black text-emerald-950 text-sm flex items-center gap-2">
                  <Smartphone className="w-4 h-4 text-emerald-700" />
                  <span>3. Thông tin Tổ Công nghệ số cộng đồng (CNSCĐ)</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      Tên Tổ Công nghệ số <span className="text-red-600">*</span>:
                    </label>
                    <input
                      type="text"
                      required
                      value={form.digitalTeamName}
                      onChange={(e) => setForm({ ...form, digitalTeamName: e.target.value })}
                      placeholder="Ví dụ: Tổ Công nghệ số cộng đồng số 04"
                      className="w-full p-2.5 rounded-xl border border-slate-300 bg-white font-semibold"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      Tổ trưởng / Đầu mối CNSCĐ <span className="text-red-600">*</span>:
                    </label>
                    <input
                      type="text"
                      required
                      value={form.digitalTeamLeader}
                      onChange={(e) => setForm({ ...form, digitalTeamLeader: e.target.value })}
                      placeholder="Ví dụ: Chị Trần Thị Mỹ Linh"
                      className="w-full p-2.5 rounded-xl border border-slate-300 bg-white font-bold"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      SĐT Gọi &amp; SMS CNSCĐ <span className="text-red-600">*</span>:
                    </label>
                    <input
                      type="tel"
                      required
                      value={form.digitalTeamPhone}
                      onChange={(e) => {
                        const val = e.target.value;
                        setForm({
                          ...form,
                          digitalTeamPhone: val,
                          digitalTeamZaloPhone: digitalZaloSame
                            ? val
                            : form.digitalTeamZaloPhone
                        });
                      }}
                      placeholder="0914xxxxxx"
                      className="w-full p-2.5 rounded-xl border border-slate-300 bg-white font-mono font-bold text-emerald-800"
                    />
                  </div>
                </div>

                <div>
                  <label className="inline-flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={digitalZaloSame}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setDigitalZaloSame(checked);
                        if (checked) {
                          setForm({ ...form, digitalTeamZaloPhone: form.digitalTeamPhone });
                        }
                      }}
                      className="w-4 h-4 accent-[#0068ff] rounded"
                    />
                    <span>Số Zalo Tổ Công nghệ số trùng với số ĐT trên</span>
                  </label>
                  {!digitalZaloSame && (
                    <input
                      type="tel"
                      required
                      value={form.digitalTeamZaloPhone || ''}
                      onChange={(e) =>
                        setForm({ ...form, digitalTeamZaloPhone: e.target.value })
                      }
                      placeholder="Nhập số Zalo riêng của Tổ CNSCĐ"
                      className="mt-2 w-full sm:w-1/2 p-2.5 rounded-xl border border-blue-300 bg-white font-mono font-bold text-[#0068ff]"
                    />
                  )}
                </div>

                {/* Digital Team Members */}
                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Thành viên phối hợp trong Tổ Công nghệ số (Đoàn viên, Hội PN, Tình nguyện viên):
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newMemberName}
                      onChange={(e) => setNewMemberName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddMember();
                        }
                      }}
                      placeholder="Nhập họ tên & vai trò (VD: Anh Phạm Bảo - Đoàn TN) rồi bấm Thêm"
                      className="flex-1 p-2.5 rounded-xl border border-slate-300 bg-white"
                    />
                    <button
                      type="button"
                      onClick={handleAddMember}
                      className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Thêm</span>
                    </button>
                  </div>
                  {(form.digitalTeamMembers || []).length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2.5">
                      {(form.digitalTeamMembers || []).map((member, idx) => (
                        <span
                          key={`${member}-${idx}`}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-emerald-300 text-emerald-950 font-semibold"
                        >
                          <span>{member}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveMember(idx)}
                            className="text-slate-400 hover:text-red-600 cursor-pointer"
                            title="Bỏ thành viên"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Support Schedule + Presets */}
                <div>
                  <label className="font-bold text-slate-700 block mb-1 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Lịch trực &amp; hình thức hỗ trợ công dân:</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={form.supportSchedule}
                    onChange={(e) => setForm({ ...form, supportSchedule: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-300 bg-white font-medium"
                  />
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {SCHEDULE_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setForm({ ...form, supportSchedule: preset })}
                        className="px-2.5 py-1 rounded-lg bg-white hover:bg-emerald-100 border border-emerald-200 text-[11px] font-semibold text-emerald-900 cursor-pointer transition-colors"
                      >
                        + {preset.slice(0, 44)}...
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Verification Attribution */}
              <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-amber-950 font-bold">
                  <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0" />
                  <span>Đơn vị / Người rà soát xác nhận thông tin:</span>
                </div>
                <input
                  type="text"
                  value={form.verifiedBy || ''}
                  onChange={(e) => setForm({ ...form, verifiedBy: e.target.value })}
                  placeholder={`Ví dụ: UBND ${targetWard?.name || 'Phường'} / Tổ trưởng xác nhận`}
                  className="sm:w-72 p-2 rounded-xl border border-amber-300 bg-white font-semibold text-slate-900"
                />
              </div>
            </>
          )}

          {activeSection === 'map' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-2xl bg-sky-50 border border-sky-200 text-sky-950 flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
                <div>
                  <p className="font-black">Chạm trực tiếp lên bản đồ {targetWard?.name} bên dưới để chọn vị trí Nhà văn hóa / Điểm sinh hoạt Tổ dân phố</p>
                  <p className="text-[11px] text-sky-800 mt-0.5">
                    Hệ thống dùng tọa độ này để chức năng &ldquo;Tìm Tổ gần tôi&rdquo; định vị đúng Tổ dân phố cho người dân.
                  </p>
                </div>
              </div>

              {targetWard && (
                <WardDigitalMap
                  ward={targetWard}
                  groups={existingWardGroups.filter((g) => g.id !== form.id)}
                  selectedPin={{ x: form.mapX, y: form.mapY }}
                  interactivePinMode={true}
                  onSelectMapPoint={(x, y, lat, lng) =>
                    setForm({ ...form, mapX: x, mapY: y, lat, lng })
                  }
                  heightClass="h-[320px]"
                />
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Tọa độ ngang X (%):</label>
                  <input
                    type="number"
                    min={5}
                    max={95}
                    step={0.1}
                    value={form.mapX}
                    onChange={(e) => setForm({ ...form, mapX: Number(e.target.value) })}
                    className="w-full p-2 rounded-xl border border-slate-300 bg-white font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Tọa độ dọc Y (%):</label>
                  <input
                    type="number"
                    min={5}
                    max={95}
                    step={0.1}
                    value={form.mapY}
                    onChange={(e) => setForm({ ...form, mapY: Number(e.target.value) })}
                    className="w-full p-2 rounded-xl border border-slate-300 bg-white font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Vĩ độ (Lat):</label>
                  <input
                    type="number"
                    step={0.0001}
                    value={form.lat}
                    onChange={(e) => setForm({ ...form, lat: Number(e.target.value) })}
                    className="w-full p-2 rounded-xl border border-slate-300 bg-white font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Kinh độ (Lng):</label>
                  <input
                    type="number"
                    step={0.0001}
                    value={form.lng}
                    onChange={(e) => setForm({ ...form, lng: Number(e.target.value) })}
                    className="w-full p-2 rounded-xl border border-slate-300 bg-white font-mono"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Footer Buttons */}
          <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Thay đổi sẽ cập nhật ngay trên màn hình Gọi Tổ dân phố &amp; Phiếu hướng dẫn chữ to</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-sky-700 hover:bg-sky-800 text-white font-black flex items-center gap-2 shadow-sm cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>Lưu thông tin Tổ &amp; CNSCĐ</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
