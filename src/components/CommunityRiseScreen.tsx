import React, { useState, useMemo, useRef } from 'react';
import {
  ArrowLeft,
  HeartHandshake,
  GraduationCap,
  HandHeart,
  UserPlus,
  Users,
  Gift,
  Briefcase,
  MapPin,
  Volume2,
  VolumeX,
  CheckCircle2,
  Calendar,
  Send,
  Lock,
  Sparkles
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CommunityActionType, CommunityProgram } from '../types';
import {
  COMMUNITY_ACTION_META,
  COMMUNITY_PROGRAM_CATEGORY_LABELS
} from '../data/communityData';

const ACTION_ORDER: CommunityActionType[] = [
  'hoc_nghe_ho_tro',
  'de_nghi_giup',
  'bao_nguoi_can_giup',
  'dang_ky_tinh_nguyen',
  'dong_gop',
  'tuyen_dung'
];

function ActionIcon({ type, className = 'w-6 h-6' }: { type: CommunityActionType; className?: string }) {
  switch (type) {
    case 'hoc_nghe_ho_tro':
      return <GraduationCap className={className} />;
    case 'de_nghi_giup':
      return <HandHeart className={className} />;
    case 'bao_nguoi_can_giup':
      return <UserPlus className={className} />;
    case 'dang_ky_tinh_nguyen':
      return <Users className={className} />;
    case 'dong_gop':
      return <Gift className={className} />;
    case 'tuyen_dung':
      return <Briefcase className={className} />;
  }
}

export const CommunityRiseScreen: React.FC = () => {
  const {
    selectedWard,
    currentWardGroups,
    currentWardCommunityPrograms,
    currentWardCommunitySubmissions,
    addCommunitySubmission,
    setCurrentScreen,
    openAdminTab,
    isAdminLoggedIn,
    readText,
    stopAudio,
    isSpeaking
  } = useApp();

  const formSectionRef = useRef<HTMLElement | null>(null);
  const [selectedAction, setSelectedAction] = useState<CommunityActionType>('hoc_nghe_ho_tro');
  const [formGroupId, setFormGroupId] = useState<string>(currentWardGroups[0]?.id || '');
  const [formProgramId, setFormProgramId] = useState<string>('');
  const [applicantName, setApplicantName] = useState<string>('');
  const [applicantPhone, setApplicantPhone] = useState<string>('');
  const [targetPersonName, setTargetPersonName] = useState<string>('');
  const [targetAddress, setTargetAddress] = useState<string>('');
  const [formTitle, setFormTitle] = useState<string>('');
  const [formDetails, setFormDetails] = useState<string>('');
  const [contributionOrJobMeta, setContributionOrJobMeta] = useState<string>('');
  const [submitSuccessMsg, setSubmitSuccessMsg] = useState<string | null>(null);

  const activePrograms = useMemo(
    () => currentWardCommunityPrograms.filter((p) => p.isActive),
    [currentWardCommunityPrograms]
  );

  const publicJobsAndContributions = useMemo(
    () =>
      currentWardCommunitySubmissions.filter(
        (s) => s.actionType === 'tuyen_dung' || s.actionType === 'dong_gop'
      ),
    [currentWardCommunitySubmissions]
  );

  const handleChooseActionCard = (action: CommunityActionType, program?: CommunityProgram) => {
    setSelectedAction(action);
    if (program) {
      setFormProgramId(program.id);
      if (program.groupId) setFormGroupId(program.groupId);
      setFormTitle(`Đăng ký: ${program.title}`);
    } else {
      if (action !== 'hoc_nghe_ho_tro') setFormProgramId('');
      setFormTitle('');
    }
    setSubmitSuccessMsg(null);
    setTimeout(() => {
      formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handleSubmitCommunityForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applicantName.trim() || !formTitle.trim()) return;
    const grp = currentWardGroups.find((g) => g.id === formGroupId);
    const prog = currentWardCommunityPrograms.find((p) => p.id === formProgramId);

    const receipt=await addCommunitySubmission({
      id: `csub-${Date.now()}`,
      wardId: selectedWard.id,
      groupId: grp?.id,
      groupName: grp?.name || `Toàn ${selectedWard.name}`,
      actionType: selectedAction,
      programId: prog?.id,
      programTitle: prog?.title,
      applicantName: applicantName.trim(),
      applicantPhone: applicantPhone.trim() || undefined,
      targetPersonName: targetPersonName.trim() || undefined,
      targetAddress: targetAddress.trim() || undefined,
      title: formTitle.trim(),
      details: formDetails.trim() || COMMUNITY_ACTION_META[selectedAction].subtitle,
      contributionOrJobMeta: contributionOrJobMeta.trim() || undefined,
      status: 'moi_tiep_nhan',
      createdAt: new Date().toISOString()
    });

    if(!receipt)return;
    const msg = `Mã ${receipt}. Đã ghi nhận "${COMMUNITY_ACTION_META[selectedAction].shortTitle}" của ${applicantName.trim()}. Tổ dân phố, Chi hội và Mặt trận Tổ quốc phường sẽ liên hệ kết nối sớm nhất!`;
    setSubmitSuccessMsg(msg);
    readText(msg);

    setApplicantName('');
    setApplicantPhone('');
    setTargetPersonName('');
    setTargetAddress('');
    setFormTitle('');
    setFormDetails('');
    setContributionOrJobMeta('');
  };

  return (
    <div className="min-h-screen bg-[#f4f6f9] pb-16">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#152c44] via-[#1c3d5e] to-[#152c44] text-white border-b-4 border-[#ca8a04] px-4 sm:px-6 py-4 shadow-sm">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setCurrentScreen('standby')}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-black/25 hover:bg-black/35 text-white font-bold text-sm flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 text-amber-300" />
              <span>Màn hình chờ</span>
            </button>
            <div>
              <h1 className="text-lg sm:text-xl font-extrabold tracking-tight text-white flex items-center gap-2">
                <HeartHandshake className="w-6 h-6 text-amber-300 shrink-0" />
                <span>CHUNG TAY VƯƠN LÊN · KẾT NỐI CỘNG ĐỒNG</span>
              </h1>
              <p className="text-xs sm:text-sm text-amber-100">
                UBND {selectedWard.name} · Học nghề, Đề nghị giúp đỡ, Báo người cần quan tâm, Tình nguyện, Đóng góp &amp; Tuyển dụng
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => openAdminTab('community')}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white font-bold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer"
              title="Dành riêng cho Cán bộ Tổ dân phố, UBND Phường, các Chi hội và Mặt trận Tổ quốc"
            >
              <Lock className="w-4 h-4 text-amber-300" />
              <span>
                {isAdminLoggedIn
                  ? 'Hộ dân theo Tổ & Chi hội (Cán bộ)'
                  : 'Cán bộ TDP · Phường · Chi hội · MTTQ'}
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                isSpeaking
                  ? stopAudio()
                  : readText(
                      `Chuyên mục Chung tay vươn lên tại ${selectedWard.name}. Bác có thể chạm vào một trong sáu ô bên dưới để đăng ký học nghề, đề nghị được giúp, báo hàng xóm cần quan tâm, đăng ký tình nguyện, đóng góp hoặc đăng tuyển dụng việc làm.`
                    )
              }
              className={`min-h-[44px] px-4 py-2 rounded-xl font-bold text-sm flex items-center gap-2 cursor-pointer ${
                isSpeaking ? 'bg-amber-600 text-white' : 'bg-emerald-600 hover:bg-emerald-700 text-white'
              }`}
            >
              {isSpeaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              <span>{isSpeaking ? 'Dừng đọc' : 'Nghe hướng dẫn'}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-6">
        {/* 6 Direct Action Cards */}
        <section className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#163a5f] block">
              Kết nối cộng đồng 1 chạm
            </span>
            <h2 className="text-base sm:text-lg font-bold text-slate-950">
              Bác hoặc gia đình muốn tham gia nội dung nào?
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {ACTION_ORDER.map((action) => {
              const meta = COMMUNITY_ACTION_META[action];
              const isActive = selectedAction === action;
              return (
                <button
                  key={action}
                  type="button"
                  onClick={() => handleChooseActionCard(action)}
                  className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-start gap-3 ${
                    meta.cardClass
                  } ${isActive ? 'ring-3 ring-[#163a5f]/40 shadow-md scale-[1.01]' : 'shadow-2xs'}`}
                >
                  <div className="w-11 h-11 rounded-xl bg-white/90 border border-current/20 flex items-center justify-center shrink-0">
                    <ActionIcon type={action} className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <span className="text-sm sm:text-base font-black block leading-tight">
                      {meta.shortTitle}
                    </span>
                    <span className="text-xs opacity-90 block leading-snug">{meta.subtitle}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Interactive Participation Form + Active Vocational/Support Programs */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Submission Form */}
          <section
            ref={formSectionRef}
            className="lg:col-span-6 bg-white rounded-3xl p-5 sm:p-6 border-2 border-[#163a5f]/25 shadow-sm space-y-4"
          >
            <div className="pb-3 border-b border-slate-100">
              <span
                className={`inline-block px-2.5 py-0.5 rounded-lg text-[11px] font-black uppercase ${COMMUNITY_ACTION_META[selectedAction].badgeClass}`}
              >
                {COMMUNITY_ACTION_META[selectedAction].shortTitle}
              </span>
              <h2 className="text-lg font-black text-slate-950 mt-1">
                {COMMUNITY_ACTION_META[selectedAction].label}
              </h2>
            </div>

            <form onSubmit={handleSubmitCommunityForm} className="space-y-3.5 text-xs sm:text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1 text-xs">
                    Tổ dân phố / Khối phố:
                  </label>
                  <select
                    value={formGroupId}
                    onChange={(e) => setFormGroupId(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white font-semibold text-slate-900"
                  >
                    <option value="">Toàn {selectedWard.name}</option>
                    {currentWardGroups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedAction === 'hoc_nghe_ho_tro' && (
                  <div>
                    <label className="font-bold text-slate-700 block mb-1 text-xs">
                      Chọn lớp học nghề / chương trình:
                    </label>
                    <select
                      value={formProgramId}
                      onChange={(e) => {
                        setFormProgramId(e.target.value);
                        const p = activePrograms.find((x) => x.id === e.target.value);
                        if (p && !formTitle.trim()) {
                          setFormTitle(`Đăng ký: ${p.title}`);
                        }
                      }}
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white font-semibold text-slate-900"
                    >
                      <option value="">-- Đăng ký nhu cầu khác --</option>
                      {activePrograms.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1 text-xs">
                    {selectedAction === 'tuyen_dung'
                      ? 'Tên cơ sở / Người tuyển dụng:'
                      : selectedAction === 'dong_gop'
                        ? 'Tên nhà hảo tâm / Đơn vị đóng góp:'
                        : 'Họ tên người đăng ký / người báo:'}{' '}
                    <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={applicantName}
                    onChange={(e) => setApplicantName(e.target.value)}
                    placeholder="Ví dụ: Cô Nguyễn Thị Lan..."
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-slate-900 font-semibold"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1 text-xs">
                    Số điện thoại liên hệ:
                  </label>
                  <input
                    type="tel"
                    value={applicantPhone}
                    onChange={(e) => setApplicantPhone(e.target.value)}
                    placeholder="0905..."
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-slate-900 font-mono"
                  />
                </div>
              </div>

              {(selectedAction === 'bao_nguoi_can_giup' ||
                selectedAction === 'de_nghi_giup' ||
                selectedAction === 'tuyen_dung') && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {selectedAction === 'bao_nguoi_can_giup' && (
                    <div>
                      <label className="font-bold text-slate-700 block mb-1 text-xs">
                        Tên người / hộ cần được quan tâm:
                      </label>
                      <input
                        type="text"
                        value={targetPersonName}
                        onChange={(e) => setTargetPersonName(e.target.value)}
                        placeholder="Ví dụ: Bà Sáu sống neo đơn..."
                        className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-slate-900"
                      />
                    </div>
                  )}
                  <div className={selectedAction === 'bao_nguoi_can_giup' ? '' : 'sm:col-span-2'}>
                    <label className="font-bold text-slate-700 block mb-1 text-xs">
                      Địa chỉ cụ thể / Nơi làm việc:
                    </label>
                    <input
                      type="text"
                      value={targetAddress}
                      onChange={(e) => setTargetAddress(e.target.value)}
                      placeholder="Số nhà, kiệt/hẻm, tuyến đường..."
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-slate-900"
                    />
                  </div>
                </div>
              )}

              {(selectedAction === 'dong_gop' || selectedAction === 'tuyen_dung') && (
                <div>
                  <label className="font-bold text-slate-700 block mb-1 text-xs">
                    {selectedAction === 'tuyen_dung'
                      ? 'Mức lương / Quyền lợi / Thời gian làm việc:'
                      : 'Vật phẩm / Kinh phí dự kiến đóng góp:'}
                  </label>
                  <input
                    type="text"
                    value={contributionOrJobMeta}
                    onChange={(e) => setContributionOrJobMeta(e.target.value)}
                    placeholder={
                      selectedAction === 'tuyen_dung'
                        ? 'Ví dụ: 7 triệu/tháng, nhận làm bán thời gian hoặc tại nhà'
                        : 'Ví dụ: 100kg gạo hoặc 02 máy may hỗ trợ Chi hội Phụ nữ'
                    }
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-slate-900"
                  />
                </div>
              )}

              <div>
                <label className="font-bold text-slate-700 block mb-1 text-xs">
                  Tiêu đề tóm tắt nội dung: <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder={
                    selectedAction === 'hoc_nghe_ho_tro'
                      ? 'Ví dụ: Đăng ký học cắt may / làm bánh bán online'
                      : selectedAction === 'dang_ky_tinh_nguyen'
                        ? 'Ví dụ: Tình nguyện hỗ trợ sửa điện nước hoặc dạy kèm trẻ'
                        : 'Ghi ngắn gọn điều Bác muốn gửi...'
                  }
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-slate-900 font-bold"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1 text-xs">
                  Mô tả hoàn cảnh / Chi tiết thêm:
                </label>
                <textarea
                  rows={3}
                  value={formDetails}
                  onChange={(e) => setFormDetails(e.target.value)}
                  placeholder="Ghi rõ thời gian thuận tiện, hoàn cảnh hoặc yêu cầu cụ thể..."
                  className="w-full p-3 rounded-xl border border-slate-300 text-slate-900"
                />
              </div>

              <button
                type="submit"
                className="w-full min-h-[52px] px-5 py-3 rounded-2xl bg-[#0f6b58] hover:bg-[#0c5647] text-white font-black text-sm sm:text-base flex items-center justify-center gap-2 shadow-md cursor-pointer"
              >
                <Send className="w-5 h-5 text-amber-300" />
                <span>Gửi thông tin tới Tổ dân phố, Chi hội &amp; MTTQ</span>
              </button>

              {submitSuccessMsg && (
                <div className="p-3.5 rounded-2xl bg-emerald-50 border-2 border-emerald-400 text-xs sm:text-sm font-bold text-emerald-950 flex items-start gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                  <span>{submitSuccessMsg}</span>
                </div>
              )}
            </form>
          </section>

          {/* Right: Active Women's Union & Vocational Programs + Open Jobs/Contributions */}
          <div className="lg:col-span-6 space-y-5">
            <section className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-3.5">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                <div>
                  <h2 className="text-base sm:text-lg font-black text-slate-950 flex items-center gap-2">
                    <GraduationCap className="w-5 h-5 text-pink-700" />
                    <span>Lớp Dạy nghề &amp; Hỗ trợ đang mở ({activePrograms.length})</span>
                  </h2>
                  <p className="text-xs text-slate-600">
                    Chạm 1 nút để đăng ký tham gia chương trình của Chi hội Phụ nữ, MTTQ &amp; Phường
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {activePrograms.map((prog) => {
                  const remaining = Math.max(0, prog.slotsTotal - prog.slotsRegistered);
                  return (
                    <article
                      key={prog.id}
                      className="p-4 rounded-2xl bg-pink-50/50 border border-pink-200 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] font-bold">
                        <span className="px-2 py-0.5 rounded bg-pink-100 text-pink-900">
                          {COMMUNITY_PROGRAM_CATEGORY_LABELS[prog.category]}
                        </span>
                        <span className="text-emerald-800">
                          {prog.groupName || `Toàn ${selectedWard.name}`} · Còn {remaining}/{prog.slotsTotal} suất
                        </span>
                      </div>
                      <h3 className="text-sm sm:text-base font-black text-slate-950">{prog.title}</h3>
                      <p className="text-xs font-semibold text-slate-700">
                        Đơn vị tổ chức: {prog.organizer}
                      </p>
                      <div className="text-xs text-slate-600 space-y-0.5">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-pink-700 shrink-0" />
                          <span>{prog.schedule}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#163a5f] shrink-0" />
                          <span>{prog.location}</span>
                        </div>
                      </div>
                      <p className="text-xs text-emerald-900 bg-white/80 p-2 rounded-xl border border-pink-200">
                        <strong>Quyền lợi:</strong> {prog.supportBenefits}
                      </p>
                      <button
                        type="button"
                        onClick={() => handleChooseActionCard('hoc_nghe_ho_tro', prog)}
                        className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-pink-700 hover:bg-pink-800 text-white font-black text-xs sm:text-sm cursor-pointer transition-colors"
                      >
                        Đăng ký tham gia lớp / chương trình này
                      </button>
                    </article>
                  );
                })}
              </div>
            </section>

            {/* Recent Jobs & Contributions */}
            {publicJobsAndContributions.length > 0 && (
              <section className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-3">
                <h2 className="text-base font-black text-slate-950 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-indigo-700" />
                  <span>Tin Tuyển dụng &amp; Đóng góp cộng đồng tại {selectedWard.name}</span>
                </h2>
                <div className="space-y-2.5">
                  {publicJobsAndContributions.slice(0, 4).map((item) => (
                    <div
                      key={item.id}
                      className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`px-2 py-0.5 rounded font-black text-[10px] uppercase ${COMMUNITY_ACTION_META[item.actionType].badgeClass}`}
                        >
                          {COMMUNITY_ACTION_META[item.actionType].shortTitle}
                        </span>
                        <span className="text-slate-500">{item.groupName}</span>
                      </div>
                      <div className="font-black text-sm text-slate-950">{item.title}</div>
                      <p className="text-slate-700">{item.details}</p>
                      {item.contributionOrJobMeta && (
                        <div className="font-bold text-indigo-900">{item.contributionOrJobMeta}</div>
                      )}
                      <div className="text-slate-600 font-semibold">
                        Liên hệ: {item.applicantName}
                        {item.applicantPhone ? ` · ${item.applicantPhone}` : ''}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
