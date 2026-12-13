import { createClient } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';
import type { CivicIssueReport, CivicIssueStatus, ResidentialGroup } from '../types';
import { INITIAL_RESIDENTIAL_GROUPS } from '../data/residentialData';

// Public client configuration. Access is enforced by database roles and admin checks.
const url = import.meta.env.VITE_WCA_SUPABASE_URL || 'https://knnkzcseqrwgkpxhmvcx.supabase.co';
const key = import.meta.env.VITE_WCA_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_rWwZl6D9h1UtSQIus9Mtgw_RrD1YhP6';
if(Boolean(import.meta.env.VITE_WCA_SUPABASE_URL)!==Boolean(import.meta.env.VITE_WCA_SUPABASE_PUBLISHABLE_KEY)
   || !key.startsWith('sb_publishable_')) {
  throw new Error('WCA requires both a Supabase URL and a publishable key.');
}
export const db = url && key ? createClient(url, key, {
  auth: { persistSession: false, detectSessionInUrl: false }
}) : null;
export type Ticket = {id:string; status:CivicIssueStatus; ward:string; created:string; summary:string};
export const statusNames:Record<CivicIssueStatus,string> = {
  moi_tiep_nhan:'Mới tiếp nhận', tdp_dang_xu_ly:'Tổ dân phố đang xử lý',
  da_chuyen_phuong:'Đã chuyển phường', da_hoan_thanh:'Đã hoàn thành'
};

export async function saveGroup(id:string, payload:ResidentialGroup|null) {
  if (!db) return false;
  const {error,data} = await db.from('wca_groups').upsert({id,payload}).select('id').single();
  if (error || !data) {
    window.alert('Chưa lưu được danh bạ. Hãy kiểm tra kết nối và quyền quản trị.');
    return false;
  }
  return true;
}

export function useWardSync(ward:string, admin:boolean) {
  const [groups,setGroups] = useState<ResidentialGroup[]>(()=>INITIAL_RESIDENTIAL_GROUPS.filter(g=>g.wardId!=='ward-sontra'));
  const [tickets,setTickets] = useState<Ticket[]>([]);
  const [reports,setReports] = useState<CivicIssueReport[]>([]);
  const [message,setMessage] = useState(db?'Đang kết nối…':'Chưa cấu hình đồng bộ. Dữ liệu chỉ có trên máy này.');
  const [version,refresh] = useState(0);
  const reload = () => refresh(n=>n+1);
  useEffect(()=>{
    const client=db;
    if (!client) return;
    let stopped=false, running=false, queued=false, live=false, retry=false;
    // Reconcile a snapshot on reconnect. Coalesce changes during a slow request.
    async function sync() {
      if (!client || stopped) return;
      if (running) { queued=true; return; }
      running=true;
      try {
        const directory = new Map(INITIAL_RESIDENTIAL_GROUPS.map(g=>[g.id,g]));
        for(let start=0;;start+=500){
          const {data,error}=await client.from('wca_groups').select('id,payload').order('id').range(start,start+499);
          if(error) throw error;
          for(const row of data) {
            if(row.payload) directory.set(row.id,row.payload);
            else directory.delete(row.id);
          }
          if(data.length<500) break;
        }
        if(stopped) return;
        const current = [...directory.values()];
        const hasNewDirectory=current.some(g=>g.id.startsWith('st26-'));
        setGroups(current.filter(g=>!hasNewDirectory || !/^tdp-st-0[1-4]$/.test(g.id)));
        const {data,error}=await client.from('wca_feed').select('id,status,ward,created,summary')
          .eq('ward',ward).order('created',{ascending:false}).order('id').limit(500);
        if(error) throw error;
        if(stopped) return;
        setTickets(data);
        if(admin) {
          const details:CivicIssueReport[]=[];
          for(let start=0;;start+=250){
            const result=await client.rpc('wca_inbox',{ward_id:ward,page_start:start});
            if(result.error) throw result.error;
            if(stopped) return;
            for(const r of result.data) details.push({...r.payload,id:r.id,wardId:r.ward,status:r.status,createdAt:r.created});
            if(result.data.length<250) break;
          }
          setReports(details);
        } else setReports([]);
        retry=false;
        setMessage(live?'':'Đang kết nối lại, tự cập nhật mỗi 5 giây.');
      } catch {
        retry=true;
        if(!stopped) setMessage('Mất kết nối đồng bộ. Dữ liệu có thể chưa mới nhất. Đang thử lại…');
      } finally {
        running=false;
        if(queued && !stopped){queued=false;void sync();}
      }
    }
    const channel=client.channel('wca-'+Math.random().toString(36).slice(2))
      .on('postgres_changes',{event:'*',schema:'public',table:'wca_groups'},sync)
      .on('postgres_changes',{event:'*',schema:'public',table:'wca_feed'},sync)
      .subscribe(state=>{live=state==='SUBSCRIBED';void sync();});
    void sync();
    let ticks=0;
    const timer=setInterval(()=>{
      // Recover missed events even if the socket never reported a disconnect.
      if(!document.hidden && (!live || retry || ++ticks>=12)){ticks=0;void sync();}
    },5000);
    window.addEventListener('online',sync);
    window.addEventListener('focus',sync);
    return ()=>{stopped=true;clearInterval(timer);window.removeEventListener('online',sync);
      window.removeEventListener('focus',sync);void client.removeChannel(channel);};
  },[ward,admin,version]);
  return {groups,tickets:tickets.filter(t=>t.ward===ward),reports:admin?reports:[],message,reload};
}
