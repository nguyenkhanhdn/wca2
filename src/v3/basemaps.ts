import type * as Leaflet from 'leaflet'

export function basemaps(L:typeof Leaflet,map:Leaflet.Map){
 const osm='© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
 const streets=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
  maxZoom:19,
  attribution:osm
 })
 const key=import.meta.env.VITE_ARCGIS_API_KEY?.trim()
 const satellite=key
  ?L.tileLayer('https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}?token='+encodeURIComponent(key),{
   maxZoom:19,
   attribution:'<a href="https://www.esri.com/">Powered by Esri</a> · Esri, Maxar, Earthstar Geographics, GIS User Community'
  })
  :L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{
   maxZoom:19,
   maxNativeZoom:18,
   attribution:'Tiles © Esri · Esri, Maxar, Earthstar Geographics, GIS User Community'
  })
 const topo=L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',{
  maxZoom:19,
  maxNativeZoom:17,
  attribution:osm+' · SRTM · © <a href="https://opentopomap.org">OpenTopoMap</a> (CC BY-SA)'
 })
 const tiles=[streets,satellite,topo]
 const labels=['Đường phố','Vệ tinh','Địa hình']

 const control=new L.Control({position:'topright'})
 const box=L.DomUtil.create('div','wca-base')
 L.DomEvent.disableClickPropagation(box)
 L.DomEvent.disableScrollPropagation(box)

 const select=document.createElement('select')
 select.setAttribute('aria-label','Bản đồ nền')
 labels.forEach((label,i)=>select.add(new Option(label,String(i))))

 const info=document.createElement('div')
 info.className='wca-base-note'
 info.setAttribute('role','status')
 info.setAttribute('aria-live','polite')

 box.append(select,info)
 control.onAdd=()=>box
 control.addTo(map)

 let current=-1,loadedCount=0,errorCount=0

 function hasAnyLoadedTile(layer:Leaflet.TileLayer){
  const el=layer.getContainer()
  return Boolean(el&&el.querySelector('img.leaflet-tile-loaded'))
 }

 function activate(index:number,notice=''){
  const safeIndex=index===1||index===2?index:0
  if(current>=0&&current!==safeIndex){
   map.removeLayer(tiles[current])
  }
  current=safeIndex
  loadedCount=0
  errorCount=0
  select.selectedIndex=safeIndex
  info.textContent=notice
  try{sessionStorage.setItem('wca-base',String(safeIndex))}catch{}
  if(!map.hasLayer(tiles[safeIndex])){
   tiles[safeIndex].addTo(map)
  }
 }

 select.onchange=()=>activate(select.selectedIndex)

 tiles.forEach((layer,i)=>{
  layer.on('loading',()=>{
   if(i!==current)return
   loadedCount=0
   errorCount=0
  })
  layer.on('tileload',()=>{
   if(i!==current)return
   loadedCount+=1
   if(info.textContent&&i===current)info.textContent=''
  })
  layer.on('tileerror',()=>{
   if(i!==current)return
   errorCount+=1
  })
  layer.on('load',()=>{
   if(i!==current||errorCount===0||loadedCount>0||hasAnyLoadedTile(layer))return
   if(i!==0){
    setTimeout(()=>{
     if(map.hasLayer(layer)&&current===i&&errorCount>0&&loadedCount===0&&!hasAnyLoadedTile(layer)){
      activate(0,'Không tải được lớp đã chọn. Đã về đường phố.')
     }
    },120)
   }else{
    info.textContent=info.textContent||'Không tải được nền. Kiểm tra mạng.'
   }
  })
 })

 let choice=0
 try{choice=Number(sessionStorage.getItem('wca-base'))}catch{}
 activate(choice===1||choice===2?choice:0)
}
