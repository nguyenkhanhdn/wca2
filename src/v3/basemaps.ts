import type * as Leaflet from 'leaflet'

export function basemaps(L:typeof Leaflet,map:Leaflet.Map){
 const osm='© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
 const streets=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:osm})
 const topo=L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',{
  maxZoom:19,maxNativeZoom:17,attribution:osm+' · SRTM · © <a href="https://opentopomap.org">OpenTopoMap</a> (CC BY-SA)'
 })
 const key=import.meta.env.VITE_ARCGIS_API_KEY?.trim()
 const satellite=key?L.tileLayer('https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}?token='+encodeURIComponent(key),{
  maxZoom:19,attribution:'<a href="https://www.esri.com/">Powered by Esri</a> · Esri, Maxar, Earthstar Geographics, GIS User Community'
 }):L.tileLayer.wms('https://titiler.terrascope.be/wms',{
  layers:'esa-worldcover-s2rgbnir-10m-2021-v2_tcc',format:'image/png',version:'1.1.1',uppercase:true,
  maxNativeZoom:14,maxZoom:19,attribution:'<a href="https://esa-worldcover.org/en/data-access">ESA WorldCover · Sentinel-2 · 2021 · 10 m</a> © ESA WorldCover consortium'
 })
 const tiles=[streets,satellite,topo]
 const control=new L.Control({position:'topright'})
 const box=L.DomUtil.create('div','wca-base')
 L.DomEvent.disableClickPropagation(box)
 L.DomEvent.disableScrollPropagation(box)
 const select=document.createElement('select')
 select.setAttribute('aria-label','Bản đồ nền')
 ;['Đường phố',key?'Vệ tinh · Esri':'Vệ tinh · 2021','Địa hình'].forEach((label,i)=>select.add(new Option(label,String(i))))
 const info=document.createElement('div')
 info.setAttribute('role','status')
 box.append(select,info)
 control.onAdd=()=>box
 control.addTo(map)
 let current=0,loaded=false,failed=false
 function activate(index:number,notice=''){
  map.removeLayer(tiles[current])
  current=index
  loaded=failed=false
  select.selectedIndex=index
  info.textContent=notice
  try{sessionStorage.setItem('wca-base',String(index))}catch{}
  tiles[index].addTo(map)
 }
 select.onchange=()=>activate(select.selectedIndex)
 tiles.forEach((layer,i)=>{
  layer.on('loading',()=>{loaded=failed=false})
  layer.on('tileload',()=>{loaded=true})
  layer.on('tileerror',()=>{failed=true})
  layer.on('load',()=>{
   if(i!==current||!failed||loaded)return
   if(i)setTimeout(()=>{if(map.hasLayer(layer)&&current===i&&failed&&!loaded)activate(0,'Không tải được lớp đã chọn. Đã về đường phố.')},0)
   else info.textContent=info.textContent||'Không tải được nền. Kiểm tra mạng.'
  })
 })
 let choice=0
 try{choice=Number(sessionStorage.getItem('wca-base'))}catch{}
 activate(choice===1||choice===2?choice:0)
}
