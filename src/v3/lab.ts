import template from './lab.html?raw'
import groups from './sample.json'
import {metrics,enrich} from './model'

// Only synthetic rows and public sample labels cross the opaque frame boundary.
export function laboratory(){
 const zones=Array.from({length:10},(_,i)=>{
  const x=108.04+i*.006,y=16.11
  return {id:'Z'+i,wardId:'lab',hazard:i%2?'Ngập':'Sạt lở',geometry:{coordinates:[[[x,y],[x+.003,y],[x+.003,y+.02],[x,y+.02],[x,y]]]}}
 })
 const homes=Array.from({length:1450},(_,i)=>{
  const team=i%29,n=i<650?4:3
  const members=Array.from({length:n},(_,j)=>({year:new Date().getFullYear()-[30+i%50,26,4+i%12,10][j],residence:i%6?'Thường trú':'Tạm trú',merit:!j&&i%57===0,benefit:!j&&i<150,medical:!j&&i%32===0,disabled:!j&&i%49===0,livelihood:!j&&i<100}))
  const h=enrich({id:'LAB-'+(i+1),wardId:'lab',memberCount:n,members,policyCategories:i<150?['gia_dinh_chinh_sach',i%2?'ho_ngheo':'ho_can_ngheo']:[],needsSupportTags:[],business:i%9===0,evac:i<60?i%3?'Chờ hỗ trợ':'An toàn':'',lat:16.111+team*.0008,lng:108.041+Math.floor(i/29)*.0012},zones)
  return {team,id:h.id,n,zone:h.hazards.join(', '),values:metrics.map(([,fn])=>fn(h))}
 })
 return template.replace('__FIXTURES__',()=>JSON.stringify({homes,labels:metrics.map(([l])=>l),groups:groups.map(g=>g[1])}).replaceAll('<','\\u003c'))
}
