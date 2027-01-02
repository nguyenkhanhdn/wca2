import {House, Users, Siren, Radio, Mic} from 'lucide-react';
import {useApp} from '../context/AppContext';
import {primeAudioPlayback} from '../utils/speech';

export function MobileBar(){
  const {currentScreen,setCurrentScreen,openSosScreen,setIsAIAssistantOpen,stopAudio}=useApp();
  const items=[
    ['standby','Trang chủ',House],
    ['tdp_connect','Liên hệ',Users],
    ['sos_emergency','SOS',Siren],
    ['civic_report','Phản ánh',Radio],
    ['assistant','Trợ lý',Mic],
  ] as const;
  return <nav aria-label="Điều hướng nhanh" className="mobile-bar fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 sm:hidden print:hidden bg-white border-t border-slate-200">
    {items.map(([screen,label,Icon])=>{
      const sos=screen==='sos_emergency';
      const active=currentScreen===screen;
      return <button key={screen} type="button" aria-current={active?'page':undefined}
        className={'flex flex-col gap-1 justify-center items-center rounded-2xl text-[11px] leading-tight font-semibold '+(sos?'bg-red-700 text-white shadow-md':active?'bg-sky-50 text-[#163a5f]':'text-slate-600')}
        onClick={()=>{
          if(screen==='assistant') { primeAudioPlayback(); return setIsAIAssistantOpen(true); }
          if(active) return window.scrollTo(0,0);
          stopAudio();
          if(sos) openSosScreen(); else setCurrentScreen(screen);
          window.scrollTo(0,0);
        }}>
        <Icon size={sos?24:21} aria-hidden="true"/>{label}
      </button>
    })}
  </nav>;
}
