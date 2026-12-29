import {MobileBar} from './components/MobileBar';
import { SupportDesk } from './components/SupportDesk';
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/Navbar';
import { StandbyScreen } from './components/StandbyScreen';
import { CitizenHome } from './components/CitizenHome';
import { ServiceDetailScreen } from './components/ServiceDetailScreen';
import { WardMindmapView } from './components/WardMindmapView';
import { PrecheckDocumentScreen } from './components/PrecheckDocumentScreen';
import { TdpConnectScreen } from './components/TdpConnectScreen';
import { CivicReportScreen } from './components/CivicReportScreen';
import { WardGisMapScreen } from './components/WardGisMapScreen';
import { EmergencySosScreen } from './components/EmergencySosScreen';
import { UrgentNotificationCenter } from './components/UrgentNotificationCenter';
import { CommunityRiseScreen } from './components/CommunityRiseScreen';
import { AdminPanel } from './components/AdminPanel';
import { AdminLoginModal } from './components/AdminLoginModal';
import { AIAssistantFloatingButton } from './components/AIAssistantFloatingButton';
import { AIAssistantModal } from './components/AIAssistantModal';
import { VisitPlanModal } from './components/VisitPlanModal';
import { SampleFormModal } from './components/SampleFormModal';
import { PrintableGuideModal } from './components/PrintableGuideModal';
import { SAMPLE_FORMS_BY_SERVICE } from './data/sampleForms';
import { Lock, ShieldCheck } from 'lucide-react';

const AppContent: React.FC = () => {
  const {
    syncMessage,
    supportOnly,
    openAdminTab,
    currentScreen,
    setCurrentScreen,
    isAdminLoggedIn,
    setIsAdminLoginModalOpen,
    isAIAssistantOpen,
    setIsAIAssistantOpen,
    selectedWard,
    currentWardCounters,
    currentWardOfficers,
    currentWardGroups,
    sampleFormModalState,
    closeSampleFormModal,
    printableGuideState,
    closePrintableGuideModal,
    readText,
    stopAudio,
    isSpeaking
  } = useApp();

  useEffect(()=>{
    function handle(kind:string|null){
      if(kind==='report' && (!isAdminLoggedIn || supportOnly)){
        setCurrentScreen('standby');
        window.scrollTo(0,0);
        return;
      }
      if(kind==='sos'||kind==='support'||kind==='report'){
        openAdminTab(kind==='sos'?'sos_alerts':kind==='support'?'support':'reports');
      }
    }
    const onPush=(event:MessageEvent)=>handle(event.data?.wcaKind);
    navigator.serviceWorker?.addEventListener('message',onPush);
    if(location.hash.startsWith('#wca-')){
      handle(location.hash.slice(5));
      history.replaceState(null,'',location.pathname+location.search);
    }
    return ()=>navigator.serviceWorker?.removeEventListener('message',onPush);
  },[openAdminTab,isAdminLoggedIn,supportOnly]);

  useEffect(() => {
    document.body.classList.toggle('printing-modal-only', Boolean(printableGuideState));
    return () => {
      document.body.classList.remove('printing-modal-only');
    };
  }, [printableGuideState]);

  const activeSampleForm = sampleFormModalState
    ? SAMPLE_FORMS_BY_SERVICE[
        sampleFormModalState.service.templateServiceId || sampleFormModalState.service.id
      ]
    : null;
  const activeSampleCounter = sampleFormModalState
    ? currentWardCounters.find((c) => c.id === sampleFormModalState.service.counterId) ||
      currentWardCounters[0]
    : undefined;

  const printableCounter = printableGuideState
    ? currentWardCounters.find((c) => c.id === printableGuideState.service.counterId) ||
      currentWardCounters[0]
    : undefined;
  const printableOfficer = printableCounter
    ? currentWardOfficers.find((o) => o.counterId === printableCounter.id) ||
      currentWardOfficers.find((o) => o.name === printableCounter.officerName)
    : undefined;

  return (
    <>
      <div
        id="app-main-shell"
        className={`min-h-screen w-full max-w-full overflow-x-clip flex flex-col bg-[#f4f6f9] text-slate-900 ${
          sampleFormModalState || printableGuideState ? 'print:hidden' : ''
        }`}
      >
        {/* Show Navbar on all screens except Standby */}
        {currentScreen !== 'standby' && <Navbar />}

        {/* Urgent TDP/Ward Notifications (Banner on inner pages, live toast & drawer across citizen screens) */}
        <UrgentNotificationCenter />

        {syncMessage && ['admin','tdp_connect','civic_report','gis_map'].includes(currentScreen) &&
          <div role="status" className="bg-amber-50 text-amber-950 text-sm text-center p-2">{syncMessage}</div>}
        {/* Screen Router */}
        <main className="flex-1 min-w-0">
          {currentScreen === 'standby' && <StandbyScreen />}
          {currentScreen === 'citizen_home' && <CitizenHome />}
          {currentScreen === 'service_detail' && <ServiceDetailScreen />}
          {currentScreen === 'mindmap_view' && <WardMindmapView />}
          {currentScreen === 'precheck_guide' && <PrecheckDocumentScreen />}
          {currentScreen === 'tdp_connect' && <TdpConnectScreen />}
          {currentScreen === 'civic_report' && <CivicReportScreen />}
          {currentScreen === 'gis_map' && <WardGisMapScreen />}
          {currentScreen === 'sos_emergency' && <EmergencySosScreen />}
          {currentScreen === 'community_rise' && <CommunityRiseScreen />}
          {isAdminLoggedIn && <SupportDesk>{currentScreen === 'admin' && <AdminPanel />}</SupportDesk>}
        </main>

        {/* Global Citizen-Facing Government Footer */}
        {currentScreen !== 'standby' && currentScreen !== 'admin' && (
          <footer className="bg-white border-t border-slate-200 py-3.5 px-4 sm:px-8 shadow-xs mt-auto">
            <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-3">
              <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3 text-center sm:text-left">
                <span className="flex items-center gap-1.5 font-bold text-slate-700">
                  <ShieldCheck className="w-4 h-4 text-[#163a5f]" />
                  UBND {selectedWard.name} · Trung tâm Phục vụ Hành chính công
                </span>
                <span className="hidden sm:inline">·</span>
                <span className="text-slate-500">
                  Hotline hỗ trợ: <strong className="text-slate-700">{selectedWard.hotline}</strong>
                </span>
              </div>

              <div className="flex items-center gap-4">
                <button
                  onClick={() => setCurrentScreen('standby')}
                  className="text-slate-600 hover:text-slate-900 font-semibold transition-colors cursor-pointer"
                >
                  Màn hình chờ 1 chạm
                </button>
                <span>·</span>
                <button
                  onClick={() => {
                    if (isAdminLoggedIn) {
                      setCurrentScreen('admin');
                    } else {
                      setIsAdminLoginModalOpen(true);
                    }
                  }}
                  className="flex items-center gap-1.5 text-slate-500 hover:text-[#163a5f] font-semibold transition-colors cursor-pointer"
                  title="Đăng nhập tài khoản cán bộ quản trị"
                >
                  <Lock className="w-3.5 h-3.5 text-slate-400" />
                  <span>{isAdminLoggedIn ? 'Bảng quản trị (Đã đăng nhập)' : 'Đăng nhập quản trị'}</span>
                </button>
              </div>
            </div>
          </footer>
        )}

        {/* Admin Login Dialog Modal */}
        <AdminLoginModal />

        {/* Floating AI Assistant Robot Button for Citizens */}
        {currentScreen !== 'admin' && (
          <>
          <MobileBar />
          <div className="hidden sm:block print:hidden">
            <AIAssistantFloatingButton
              onClick={() => setIsAIAssistantOpen(true)}
              isOpen={isAIAssistantOpen}
            />
          </div>
          </>
        )}

        {/* Interactive AI Assistant Voice & Step Guidance Modal */}
        <AIAssistantModal
          isOpen={isAIAssistantOpen}
          onClose={() => setIsAIAssistantOpen(false)}
        />

        {/* Pre-Visit Consolidated Planner Modal */}
        <VisitPlanModal />
      </div>

      {/* Global Large-Print Guidance Sheet Modal */}
      {printableGuideState && (
        <PrintableGuideModal
          isOpen={true}
          onClose={closePrintableGuideModal}
          service={printableGuideState.service}
          counter={printableCounter}
          officer={printableOfficer}
          ward={selectedWard}
          allCounters={currentWardCounters}
          residentialGroups={currentWardGroups}
          checkedDocs={printableGuideState.checkedDocs}
          largePrintDefault={printableGuideState.largePrintDefault ?? true}
        />
      )}

      {/* Global Statutory Sample & Blank Printable Form Modal */}
      {sampleFormModalState && activeSampleForm && (
        <div id="sample-form-modal-root">
          <SampleFormModal
            isOpen={true}
            onClose={closeSampleFormModal}
            form={activeSampleForm}
            serviceName={sampleFormModalState.service.name}
            serviceCode={sampleFormModalState.service.code}
            ward={selectedWard}
            counter={activeSampleCounter}
            initialMode={sampleFormModalState.mode}
            onReadText={readText}
            onStopAudio={stopAudio}
            isSpeaking={isSpeaking}
          />
        </div>
      )}
    </>
  );
};

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
