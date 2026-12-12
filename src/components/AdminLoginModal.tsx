import { db } from '../context/wardSync';
import React, { useState } from 'react';
import { Lock, X, ShieldAlert, ArrowRight, User } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const AdminLoginModal: React.FC = () => {
  const { 
    isAdminLoginModalOpen, 
    setIsAdminLoginModalOpen, 
    loginAdmin, 
    selectedWard 
  } = useApp();

  const [username, setUsername] = useState(db?'':'admin');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isAdminLoginModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const success = await loginAdmin(password,username);
    if (success) {
      setPassword('');
      setErrorMessage(null);
    } else {
      setErrorMessage('Vui lòng kiểm tra tài khoản, mật khẩu và quyền quản trị.');
    }
  };

  const handleClose = () => {
    setIsAdminLoginModalOpen(false);
    setPassword('');
    setErrorMessage(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in">
      <div 
        className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-[#152c44] via-[#1c3d5e] to-[#152c44] text-white flex items-center justify-between border-b-2 border-amber-400">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
              <Lock className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h2 className="text-base font-black tracking-tight uppercase">
                ĐĂNG NHẬP CÁN BỘ &amp; QUẢN TRỊ
              </h2>
              <p className="text-[11px] text-amber-100">
                UBND {selectedWard.name} · Tổ dân phố · Chi hội · MTTQ
              </p>
            </div>
          </div>

          <button
            onClick={handleClose}
            className="w-8 h-8 rounded-full hover:bg-white/20 flex items-center justify-center text-white transition-colors"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <p className="text-xs text-slate-600 leading-relaxed">
            Khu vực dành riêng cho Cán bộ Phường, Tổ trưởng Tổ dân phố, các Chi hội đoàn thể (Phụ nữ...) và Mặt trận Tổ quốc để quản lý dữ liệu hộ dân, thăm hỏi, dạy nghề, điều phối SOS và dịch vụ công.
          </p>

          {errorMessage && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0 text-red-600" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Tài khoản quản trị:
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <User className="w-4 h-4" />
              </div>
              <input
                type="text"
                value={username}
                onChange={e => setUsername(e.target.value)}
                required
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-800 bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#163a5f] focus:border-[#163a5f]"
                placeholder={db?'Email quản trị':'Tên đăng nhập'}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Mật khẩu:
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <Lock className="w-4 h-4" />
              </div>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                autoFocus
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-800 bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#163a5f] focus:border-[#163a5f]"
                placeholder="Nhập mật khẩu"
              />
            </div>
          </div>

          {!db && (
          <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 flex items-center justify-between">
            <span>Tài khoản: <strong>admin</strong></span>
            <span>·</span>
            <span>Mật khẩu: <strong>admin123</strong></span>
            <button
              type="button"
              onClick={() => setPassword('admin123')}
              className="text-[10px] font-bold text-[#163a5f] hover:underline"
            >
              Điền nhanh
            </button>
          </div>)}

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 text-xs font-semibold rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-bold rounded-xl bg-[#163a5f] hover:bg-[#102c48] text-white shadow-sm flex items-center gap-1.5 transition-colors"
            >
              <span>Đăng nhập</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
