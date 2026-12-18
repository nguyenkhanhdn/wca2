import type {Row} from './cloud'
export const policies:Record<string,string>={gia_dinh_chinh_sach:'Hộ chính sách',ho_ngheo:'Hộ nghèo',ho_can_ngheo:'Hộ cận nghèo',nguoi_co_cong:'Người có công',phu_nu_kho_khan:'Phụ nữ khó khăn',nguoi_cao_tuoi_neo_don:'Cao tuổi neo đơn'}
export const flags:Record<string,string>={merit:'Người có công',benefit:'Bảo trợ xã hội',alone:'Neo đơn',disabled:'Khuyết tật',medical:'Phụ thuộc thiết bị y tế',livelihood:'Phụ nữ cần hỗ trợ sinh kế'}
export const ages=(p:any)=>p.year?new Date().getFullYear()-Number(p.year):-1
export const valid=(p:any)=>Number.isFinite(p?.lat)&&Number.isFinite(p?.lng)&&Math.abs(p.lat)<=90&&Math.abs(p.lng)<=180&&(p.lat!==0||p.lng!==0)
export function inside(h:Row,z:Row){
 if(!valid(h))return false
 const a=z.geometry.coordinates[0]
 let hit=false
 for(let i=0,j=a.length-1;i<a.length;j=i++){
  const [x,y]=a[i],[u,v]=a[j]
  if((y>h.lat)!==(v>h.lat)&&h.lng<(u-x)*(h.lat-y)/(v-y)+x)hit=!hit
 }
 return hit
}
export function enrich(h:Row,zones:Row[]){
 const hazards=zones.filter(z=>inside(h,z)).map(z=>z.hazard)
 const people:any[]=h.members||[]
 const vulnerable=people.some(p=>p.medical||p.disabled||p.alone)||h.policyCategories.includes('nguoi_cao_tuoi_neo_don')
 const priority=hazards.length&&vulnerable?0:vulnerable||hazards.length?1:h.needsSupportTags.length||people.some(p=>ages(p)>=60||p.benefit)||!valid(h)?2:3
 return {...h,hazards,priority,vulnerable} as Row
}
export const levels=['Khẩn cấp','Cao','Theo dõi','Bình thường']
export const palette=['#bb1430','#c25710','#997000','#087663']
export const metrics:[string,(h:Row)=>number][]=[
 ['Tổng hộ',()=>1],['Nhân khẩu',h=>+h.memberCount],
 ...(['Thường trú','Tạm trú'] as const).map(t=>[t,(h:Row)=>h.members?.filter((p:any)=>p.residence===t).length||0] as [string,(h:Row)=>number]),
 ...Object.entries(policies).slice(1,3).concat([['gia_dinh_chinh_sach','Hộ chính sách']]).map(([k,t])=>[t,(h:Row)=>+h.policyCategories.includes(k)] as [string,(h:Row)=>number]),
 ...['merit','benefit','elder','alone','disabled','medical','child','livelihood'].map(k=>[flags[k]|| (k==='elder'?'Từ 60 tuổi':'Dưới 6 tuổi'),(h:Row)=>h.members?.filter((p:any)=>k==='elder'?ages(p)>=60:k==='child'?ages(p)>=0&&ages(p)<6:k==='alone'?p.alone&&ages(p)>=60:p[k]).length||0] as [string,(h:Row)=>number]),
 ['Kinh doanh / trọ',h=>+!!h.business],['Vùng ngập',h=>+h.hazards.includes('Ngập')],['Vùng sạt lở',h=>+h.hazards.includes('Sạt lở')],['Khẩn cấp',h=>+(h.priority===0)],['Còn cần sơ tán',h=>+['Chờ hỗ trợ','Đang di chuyển'].includes(h.evac)],['Đã an toàn',h=>+(h.evac==='An toàn')]
]
export async function exportBook(name:string,rows:(string|number)[][]){
 const {Workbook}=await import('exceljs')
 const book=new Workbook(),sheet=book.addWorksheet('WCA',{views:[{state:'frozen',ySplit:1,xSplit:1}]})
 sheet.addRows(rows)
 sheet.columns.forEach(c=>c.width=24)
 sheet.getRow(1).font={bold:true,color:{argb:'FFFFFFFF'}}
 sheet.getRow(1).fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF163A5F'}}
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([await book.xlsx.writeBuffer()]));a.download=name+'.xlsx';a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
export const empty=(w:string,g:string)=>({id:crypto.randomUUID(),wardId:w,groupId:g,headOfHousehold:'',houseCode:'',address:'',memberCount:1,elderlyCount:0,femaleCount:0,needsSupportTags:[],policyCategories:[],visitLogs:[],members:[],notes:'',directionsHint:'',mapX:50,mapY:50,lat:null,lng:null} as Row)
