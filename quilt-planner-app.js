(() => {
"use strict";
const $ = id => document.getElementById(id);
const STORE_KEY = "quiltPlanner.stage1.blockStudio.v1";
const PROJECT_FORMAT = "quilt-planner-project";
const PROJECT_VERSION = 2;
const BLOCK_FORMAT = "quilt-planner-block";
const BLOCK_VERSION = 1;
const RECENT_KEY = "quiltPlanner.recentColors.v1";
const COLORS = ["#596448","#b9663c","#7d4145","#496579","#d9bd8b","#eee4d2","#263940","#b9a5b0"];
let activeTool = "paint", selectedPiece = null, rectangleStart = null, rectangleHover = null, history = [], future = [], recent = [];
let pieceDrag = null, pendingSaveMode = null;
let activeCategory = "All", selectedLibrary = null, currentBlock;
let quiltCategory = "All", quiltSelectedDefinition = null, quiltSelectedPosition = null;
let quiltClipboard = null, quiltMode = "block", quiltColorTarget = null;
let quiltHistory = [], quiltFuture = [], quiltDrag = null, suppressQuiltClick = false;
function blankQuilt(){
 return {rows:4,cols:4,positions:Array(16).fill(null),
  sashing:{enabled:false,width:1,color:"#d9bd8b"},
  cornerstones:{enabled:false,width:1,color:"#7d4145"},
  border:{enabled:false,width:2,color:"#596448"}};
}
let quilt = blankQuilt();
const uid = () => "p" + Math.random().toString(36).slice(2,9);
const clone = x => JSON.parse(JSON.stringify(x));
const piece = (points, fill, id=uid()) => ({id,points,fill});
const cell = (r,c,rows,cols,fill) => piece([[c/cols,r/rows],[(c+1)/cols,r/rows],[(c+1)/cols,(r+1)/rows],[c/cols,(r+1)/rows]],fill);
function calculateQuiltMeasurements(layout,block){
 const fw=parseInches(block.finishedSize);
 const fh=parseInches(block.finishedHeight||block.finishedSize);
 const seam=parseInches(block.seamAllowance);
 if(fw===null||fh===null||seam===null||fw<=0||fh<=0||seam<0||!layout)return null;
 const sash=layout.sashing.enabled?Math.max(0,Number(layout.sashing.width)||0):0;
 const border=layout.border.enabled?Math.max(0,Number(layout.border.width)||0):0;
 const finishedWidth=layout.cols*fw+Math.max(0,layout.cols-1)*sash+border*2;
 const finishedHeight=layout.rows*fh+Math.max(0,layout.rows-1)*sash+border*2;
 return {finishedWidth,finishedHeight,unfinishedWidth:finishedWidth+2*seam,unfinishedHeight:finishedHeight+2*seam,
  unfinishedBlockWidth:fw+2*seam,unfinishedBlockHeight:fh+2*seam,seam,blockWidth:fw,blockHeight:fh,
  populated:layout.positions.filter(Boolean).length,positions:layout.rows*layout.cols};
}
function reflowBlockGeometry(block,oldRows,oldCols,newRows,newCols){
 const pieces=block.pieces.map(p=>{
  const points=p.points.map(([x,y])=>[x*oldCols/newCols,y*oldRows/newRows]);
  return {...p,points:clipPolygonToBounds(points,{left:0,right:1,top:0,bottom:1})};
 });
 return pieces.filter(p=>p.points.length>=3&&polygonArea(p.points)>1e-8);
}
const tri = (r,c,rows,cols,fill,which) => {
  const x=c/cols,y=r/rows,w=1/cols,h=1/rows;
  return which==="down" ? piece([[x,y],[x+w,y],[x+w,y+h]],fill) : piece([[x,y],[x+w,y+h],[x,y+h]],fill);
};
const poly = (pts,fill) => piece(pts,fill);
function blankBlock(name="Untitled Block",rows=8,cols=8){return {id:uid(),name,rows,cols,finishedSize:"12",finishedHeight:"12",seamAllowance:"0.25",rotation:0,mirror:false,pieces:[],source:null};}
function addCell(b,r,c,color){b.pieces.push(cell(r,c,b.rows,b.cols,color));}
function addTriPair(b,r,c,color1,color2,dir="down"){
 const x=c/b.cols,y=r/b.rows,w=1/b.cols,h=1/b.rows;
 if(dir==="down"){
  b.pieces.push(poly([[x,y],[x+w,y],[x+w,y+h]],color1));
  b.pieces.push(poly([[x,y],[x+w,y+h],[x,y+h]],color2));
 } else {
  b.pieces.push(poly([[x,y],[x+w,y],[x,y+h]],color1));
  b.pieces.push(poly([[x+w,y],[x+w,y+h],[x,y+h]],color2));
 }
}
function makePattern(name,category,fn,rows=8,cols=8){
 const b=blankBlock(name,rows,cols);b.source=name;b.category=category;fn(b);return b;
}
const patterns = [
 makePattern("Four Patch","Simple",b=>{for(let r=0;r<2;r++)for(let c=0;c<2;c++)addCell(b,r*4,c*4,["#596448","#d9bd8b","#b9663c","#eee4d2"][r*2+c]);},8,8),
 makePattern("Nine Patch","Simple",b=>{for(let r=0;r<3;r++)for(let c=0;c<3;c++)addCell(b,r*2,c*2,(r+c)%2?"#eee4d2":"#596448");},6,6),
 makePattern("Rail Fence","Simple",b=>{for(let r=0;r<8;r++)for(let c=0;c<8;c++)addCell(b,r,c,["#596448","#d9bd8b","#b9663c","#eee4d2"][Math.floor((r+c)/2)%4]);}),
 makePattern("Checkerboard","Simple",b=>{for(let r=0;r<8;r++)for(let c=0;c<8;c++)addCell(b,r,c,(r+c)%2?"#eee4d2":"#263940");}),
 makePattern("Ohio Star","Stars",b=>{
  const dark="#496579",light="#d9bd8b",base="#eee4d2";
  for(let r=0;r<8;r++)for(let c=0;c<8;c++)addCell(b,r,c,base);
  // Corner and side star points
  [[0,0,"down"],[0,6,"up"],[6,0,"up"],[6,6,"down"],[2,2,"down"],[2,4,"up"],[4,2,"up"],[4,4,"down"]].forEach(([r,c,d],i)=>addTriPair(b,r,c,dark,light,d));
  for(let r=2;r<6;r++)for(let c=2;c<6;c++)addCell(b,r,c,(r>=3&&r<=4&&c>=3&&c<=4)?dark:light);
 },8,8),
 makePattern("Sawtooth Star","Stars",b=>{
  for(let r=0;r<8;r++)for(let c=0;c<8;c++)addCell(b,r,c,"#eee4d2");
  for(let i=0;i<4;i++){addTriPair(b,0,i*2,"#596448","#d9bd8b","down");addTriPair(b,6,i*2,"#596448","#d9bd8b","up");addTriPair(b,i*2,0,"#596448","#d9bd8b","up");addTriPair(b,i*2,6,"#596448","#d9bd8b","down");}
  for(let r=2;r<6;r++)for(let c=2;c<6;c++)addCell(b,r,c,(r+c)%2?"#b9663c":"#d9bd8b");
 }),
 makePattern("Friendship Star","Stars",b=>{
  for(let r=0;r<8;r++)for(let c=0;c<8;c++)addCell(b,r,c,"#eee4d2");
  addCell(b,3,3,"#b9663c");addCell(b,3,4,"#b9663c");addCell(b,4,3,"#b9663c");addCell(b,4,4,"#b9663c");
  addTriPair(b,1,3,"#496579","#d9bd8b","down");addTriPair(b,1,4,"#496579","#d9bd8b","up");
  addTriPair(b,5,3,"#496579","#d9bd8b","up");addTriPair(b,5,4,"#496579","#d9bd8b","down");
  addTriPair(b,3,1,"#496579","#d9bd8b","up");addTriPair(b,4,1,"#496579","#d9bd8b","down");
  addTriPair(b,3,5,"#496579","#d9bd8b","down");addTriPair(b,4,5,"#496579","#d9bd8b","up");
 }),
 makePattern("Lemoyne Star","Stars",b=>{
  const bg="#eee4d2",a="#7d4145",c="#d9bd8b";
  for(let r=0;r<8;r++)for(let col=0;col<8;col++)addCell(b,r,col,bg);
  b.pieces.push(poly([[.5,0],[1,.5],[.5,1],[0,.5]],c));
  b.pieces.push(poly([[.5,.08],[.92,.5],[.5,.92],[.08,.5]],a));
  b.pieces.push(poly([[.5,.2],[.8,.5],[.5,.8],[.2,.5]],bg));
  b.pieces.push(poly([[.5,.32],[.68,.5],[.5,.68],[.32,.5]],a));
 }),
 makePattern("Flying Geese","Triangles",b=>{
  for(let r=0;r<8;r++)for(let c=0;c<8;c++)addCell(b,r,c,"#eee4d2");
  for(let r=0;r<8;r+=2){addTriPair(b,r,0,"#496579","#d9bd8b","down");addTriPair(b,r,2,"#496579","#d9bd8b","down");addTriPair(b,r,4,"#496579","#d9bd8b","down");addTriPair(b,r,6,"#496579","#d9bd8b","down");}
 }),
 makePattern("Pinwheel","Triangles",b=>{
  const a="#b9663c",d="#596448",l="#d9bd8b",bg="#eee4d2";
  for(let r=0;r<8;r++)for(let c=0;c<8;c++)addCell(b,r,c,bg);
  b.pieces.push(poly([[.5,.5],[0,0],[.5,0]],a),poly([[.5,.5],[.5,0],[1,.5]],d),poly([[.5,.5],[1,.5],[.5,1]],l),poly([[.5,.5],[.5,1],[0,0]],"#496579"));
 }),
 makePattern("Hourglass","Triangles",b=>{
  const a="#496579",d="#d9bd8b";
  for(let r=0;r<8;r++)for(let c=0;c<8;c++)addCell(b,r,c,"#eee4d2");
  b.pieces.push(poly([[0,0],[1,0],[.5,.5]],a),poly([[1,0],[1,1],[.5,.5]],d),poly([[1,1],[0,1],[.5,.5]],a),poly([[0,1],[0,0],[.5,.5]],d));
 }),
 makePattern("Half-Square Triangle","Triangles",b=>{addTriPair(b,0,0,"#596448","#d9bd8b","down");},1,1),
 makePattern("Churn Dash","Traditional",b=>{
  for(let r=0;r<8;r++)for(let c=0;c<8;c++)addCell(b,r,c,"#eee4d2");
  for(let r=0;r<2;r++)for(let c=2;c<6;c++)addCell(b,r,c,"#496579");
  for(let r=6;r<8;r++)for(let c=2;c<6;c++)addCell(b,r,c,"#496579");
  for(let r=2;r<6;r++){for(let c=0;c<2;c++)addCell(b,r,c,"#496579");for(let c=6;c<8;c++)addCell(b,r,c,"#496579");}
  for(let r=2;r<6;r++)for(let c=2;c<6;c++)addCell(b,r,c,(r+c)%2?"#b9663c":"#d9bd8b");
 }),
 makePattern("Bear's Paw","Traditional",b=>{
  for(let r=0;r<8;r++)for(let c=0;c<8;c++)addCell(b,r,c,"#eee4d2");
  for(let r=0;r<4;r++)for(let c=0;c<4;c++)addCell(b,r,c,"#596448");
  [[0,4,"down"],[0,6,"down"],[2,4,"up"],[2,6,"up"],[4,0,"down"],[6,0,"down"],[4,2,"up"],[6,2,"up"]].forEach(([r,c,d])=>addTriPair(b,r,c,"#b9663c","#d9bd8b",d));
 }),
 makePattern("Basket","Traditional",b=>{
  for(let r=0;r<8;r++)for(let c=0;c<8;c++)addCell(b,r,c,"#eee4d2");
  for(let r=4;r<8;r++)for(let c=1;c<7;c++)addCell(b,r,c,(r+c)%2?"#b9663c":"#7d4145");
  b.pieces.push(poly([[.1,.5],[.9,.5],[.7,.25],[.3,.25]],"#596448"));
  b.pieces.push(poly([[.3,.25],[.5,.05],[.7,.25]],"#d9bd8b"));
 }),
 makePattern("Card Trick","Traditional",b=>{
  const colors=["#496579","#b9663c","#d9bd8b","#7d4145"];
  for(let r=0;r<8;r++)for(let c=0;c<8;c++)addCell(b,r,c,"#eee4d2");
  b.pieces.push(poly([[.5,0],[1,.5],[.5,1],[0,.5]],colors[0]));
  b.pieces.push(poly([[.5,0],[.75,.25],[.5,.5],[.25,.25]],colors[1]));
  b.pieces.push(poly([[1,.5],[.75,.75],[.5,.5],[.75,.25]],colors[2]));
  b.pieces.push(poly([[.5,1],[.25,.75],[.5,.5],[.75,.75]],colors[3]));
  b.pieces.push(poly([[0,.5],[.25,.25],[.5,.5],[.25,.75]],colors[1]));
 }),
 makePattern("Log Cabin","Strip-based",b=>{
  const cols=["#b9663c","#d9bd8b","#eee4d2","#596448"];
  for(let r=0;r<8;r++)for(let c=0;c<8;c++)addCell(b,r,c,"#eee4d2");
  for(let k=0;k<4;k++){
   for(let i=k;i<8-k;i++){addCell(b,k,i,cols[k%4]);addCell(b,7-k,i,cols[(k+2)%4]);}
   for(let i=k+1;i<7-k;i++){addCell(b,i,k,cols[(k+1)%4]);addCell(b,i,7-k,cols[(k+3)%4]);}
  }
 }),
 makePattern("Courthouse Steps","Strip-based",b=>{
  const cols=["#496579","#d9bd8b","#b9663c","#eee4d2"];
  for(let r=0;r<8;r++)for(let c=0;c<8;c++){const layer=Math.min(r,c,7-r,7-c);addCell(b,r,c,cols[layer%4]);}
 }),
 makePattern("Pineapple","Strip-based",b=>{
  const cols=["#d9bd8b","#596448","#b9663c","#eee4d2"];
  for(let r=0;r<8;r++)for(let c=0;c<8;c++){const d=Math.min(Math.abs(r-c),Math.abs(r+c-7));addCell(b,r,c,cols[d%4]);}
 }),
 makePattern("String Quilt","Strip-based",b=>{
  const cols=["#596448","#b9663c","#d9bd8b","#7d4145","#496579","#eee4d2"];
  for(let r=0;r<8;r++)for(let c=0;c<8;c++)addCell(b,r,c,cols[(r*3+c*2)%cols.length]);
 })
];
const categories=["All","Simple","Stars","Triangles","Traditional","Strip-based"];
function polygonContains(points,x,y){let inside=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const xi=points[i][0],yi=points[i][1],xj=points[j][0],yj=points[j][1];const intersect=((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi+1e-12)+xi);if(intersect)inside=!inside;}return inside;}
function clipPolygon(points,boundary,axis,minimize){
 const output=[];
 for(let i=0;i<points.length;i++){
  const current=points[i],previous=points[(i+points.length-1)%points.length];
  const cInside=minimize?current[axis]>=boundary:current[axis]<=boundary;
  const pInside=minimize?previous[axis]>=boundary:previous[axis]<=boundary;
  if(cInside!==pInside){
   const amount=(boundary-previous[axis])/((current[axis]-previous[axis])||1e-12);
   output.push(axis===0?[boundary,previous[1]+amount*(current[1]-previous[1])]:[previous[0]+amount*(current[0]-previous[0]),boundary]);
  }
  if(cInside)output.push(current);
 }
 return output;
}
function clipPolygonToBounds(points,bounds){
 let result=points.map(p=>p.slice());
 result=clipPolygon(result,bounds.left,0,true);
 result=clipPolygon(result,bounds.right,0,false);
 result=clipPolygon(result,bounds.top,1,true);
 result=clipPolygon(result,bounds.bottom,1,false);
 return result;
}
function polygonArea(points){
 let area=0;for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];area+=a[0]*b[1]-b[0]*a[1];}return Math.abs(area)/2;
}
function snapshot(){history.push(JSON.stringify(currentBlock));if(history.length>80)history.shift();future=[];updateHistoryButtons();}
function restore(s){currentBlock=JSON.parse(s);selectedPiece=null;rectangleStart=null;syncFields();render();updateHistoryButtons();autosave();}
function undo(){if(!history.length)return;future.push(JSON.stringify(currentBlock));restore(history.pop());}
function redo(){if(!future.length)return;history.push(JSON.stringify(currentBlock));restore(future.pop());}
function updateHistoryButtons(){$("undoBtn").disabled=!history.length;$("redoBtn").disabled=!future.length;}
function getCustom(){try{return JSON.parse(localStorage.getItem(STORE_KEY)||"{}").custom||[];}catch{return[];}}
function saveLocal(){
 try{
  const data=JSON.parse(localStorage.getItem(STORE_KEY)||"{}");
  data.format=PROJECT_FORMAT;data.version=PROJECT_VERSION;
  data.metadata={name:"Quilt Planner Project",savedAt:new Date().toISOString()};
  data.current=currentBlock;data.custom=data.custom||[];data.quilt=quilt;data.recent=recent;
  localStorage.setItem(STORE_KEY,JSON.stringify(data));$("saveStatus").textContent="Saved in this browser";
 }catch(e){$("saveStatus").textContent="Browser storage unavailable";
 }
}
let saveTimer;
function autosave(){
 clearTimeout(saveTimer);$("saveStatus").textContent="Saving…";saveTimer=setTimeout(saveLocal,220);
}
function loadSaved(){try{const data=JSON.parse(localStorage.getItem(STORE_KEY)||"{}");if(data.current)return data.current;}catch{}return blankBlock("Untitled Block",8,8);}
function getRecent(){try{return JSON.parse(localStorage.getItem(RECENT_KEY)||"[]");}catch{return[];}}
function useColor(color){if(!/^#[0-9a-f]{6}$/i.test(color))return;recent=[color.toLowerCase(),...recent.filter(c=>c.toLowerCase()!==color.toLowerCase())].slice(0,12);try{localStorage.setItem(RECENT_KEY,JSON.stringify(recent));}catch{}renderColors();}
function uniqueColors(){return [...new Set(currentBlock.pieces.map(p=>p.fill.toLowerCase()))];}
function renderColors(){
 const make=(host,colors,empty)=>{host.innerHTML="";if(!colors.length){host.innerHTML=`<span class="empty-note">${empty}</span>`;return;}
 colors.forEach(c=>{const b=document.createElement("button");b.className="swatch"+(c.toLowerCase()===$("colorPicker").value.toLowerCase()?" active":"");b.style.background=c;b.title=c.toUpperCase();b.setAttribute("aria-label","Use color "+c);b.onclick=()=>applyColor(c);host.appendChild(b);});};
 make($("designColors"),uniqueColors(),"No colors yet");make($("recentColors"),recent,"Colors you use will appear here");
}
function setColorInput(color){$("colorPicker").value=color;$("hexInput").value=color.toUpperCase();renderColors();}
function applyColor(color){
 if(!/^#[0-9a-f]{6}$/i.test(color))return;setColorInput(color);useColor(color);
 if(selectedPiece){snapshot();const p=currentBlock.pieces.find(p=>p.id===selectedPiece);if(p)p.fill=color.toLowerCase();render();autosave();}
 else {$("selectionNote").textContent="Color selected. Choose a piece or use Paint to apply it to a grid cell.";}
}
function renderSvg(target,block,interactive=false){
 const ns="http://www.w3.org/2000/svg";target.innerHTML="";
 const bg=document.createElementNS(ns,"rect");bg.setAttribute("x",0);bg.setAttribute("y",0);bg.setAttribute("width",500);bg.setAttribute("height",500);bg.setAttribute("fill","#fffdf8");target.appendChild(bg);
 const g=document.createElementNS(ns,"g");const transform=`translate(250 250) rotate(${block.rotation||0}) scale(${block.mirror?-1:1} 1) translate(-250 -250)`;g.setAttribute("transform",transform);target.appendChild(g);
 // Paint-mode hit areas stay below pieces so piece selection remains available.
 if(interactive){for(let r=0;r<block.rows;r++)for(let c=0;c<block.cols;c++){const hit=document.createElementNS(ns,"rect");hit.setAttribute("x",c*500/block.cols);hit.setAttribute("y",r*500/block.rows);hit.setAttribute("width",500/block.cols);hit.setAttribute("height",500/block.rows);hit.setAttribute("fill","transparent");hit.dataset.cell=`${r},${c}`;hit.style.cursor="crosshair";hit.addEventListener("mouseenter",()=>{if(activeTool==="rect"&&rectangleStart){rectangleHover={r,c};renderRectanglePreview();}});hit.addEventListener("mousemove",()=>{if(activeTool==="rect"&&rectangleStart){rectangleHover={r,c};renderRectanglePreview();}});hit.addEventListener("click",e=>{if(e.target.dataset.cell)handleCell(r,c);});g.appendChild(hit);}}
 block.pieces.forEach(p=>{
  const el=document.createElementNS(ns,"polygon");el.setAttribute("points",p.points.map(([x,y])=>`${x*500},${y*500}`).join(" "));
  el.setAttribute("fill",p.fill);el.setAttribute("stroke",interactive&&p.id===selectedPiece?"#263940":"#fffdf8");el.setAttribute("stroke-width",interactive&&p.id===selectedPiece?"5":"2.5");el.setAttribute("stroke-linejoin","round");
  if(interactive){el.style.cursor="pointer";el.setAttribute("tabindex","0");el.setAttribute("role","button");el.setAttribute("aria-label","Quilt block piece");el.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();selectedPiece=p.id;setColorInput(p.fill);$("selectionNote").textContent="Piece selected. Choose a color to recolor it.";render();}});el.addEventListener("click",e=>{e.stopPropagation();if(pieceDrag)return;selectedPiece=p.id;setColorInput(p.fill);$("selectionNote").textContent="Piece selected. Choose a color to recolor it.";render();});el.addEventListener("pointerdown",e=>beginPieceDrag(e,p,g));}
  g.appendChild(el);
 });
 if(interactive){
  if(activeTool!=="paint"){
   const hitLayer=document.createElementNS(ns,"g");
   for(let r=0;r<block.rows;r++)for(let c=0;c<block.cols;c++){
    const hit=document.createElementNS(ns,"rect");hit.setAttribute("x",c*500/block.cols);hit.setAttribute("y",r*500/block.rows);hit.setAttribute("width",500/block.cols);hit.setAttribute("height",500/block.rows);hit.setAttribute("fill","transparent");hit.dataset.cell=`${r},${c}`;hit.style.cursor="crosshair";
    hit.addEventListener("mouseenter",()=>{if(activeTool==="rect"&&rectangleStart){rectangleHover={r,c};renderRectanglePreview();}});
    hit.addEventListener("mousemove",()=>{if(activeTool==="rect"&&rectangleStart){rectangleHover={r,c};renderRectanglePreview();}});
    hit.addEventListener("click",e=>{if(e.target.dataset.cell)handleCell(r,c);});
    hitLayer.appendChild(hit);
   }
   g.appendChild(hitLayer);
  }
  const grid=document.createElementNS(ns,"g");grid.setAttribute("pointer-events","none");
  for(let r=0;r<=block.rows;r++){const l=document.createElementNS(ns,"line");l.setAttribute("x1",0);l.setAttribute("x2",500);l.setAttribute("y1",r*500/block.rows);l.setAttribute("y2",r*500/block.rows);l.setAttribute("stroke","#263940");l.setAttribute("stroke-opacity",".22");l.setAttribute("stroke-width","1");grid.appendChild(l);}
  for(let c=0;c<=block.cols;c++){const l=document.createElementNS(ns,"line");l.setAttribute("y1",0);l.setAttribute("y2",500);l.setAttribute("x1",c*500/block.cols);l.setAttribute("x2",c*500/block.cols);l.setAttribute("stroke","#263940");l.setAttribute("stroke-opacity",".22");l.setAttribute("stroke-width","1");grid.appendChild(l);}g.appendChild(grid);
 }
}
function svgDesignPoint(event,group){
 const pt=$("blockSvg").createSVGPoint();pt.x=event.clientX;pt.y=event.clientY;
 const ctm=group.getScreenCTM();if(!ctm)return null;
 const local=pt.matrixTransform(ctm.inverse());
 return {x:local.x/500,y:local.y/500};
}
function beginPieceDrag(event,piece,g){
 if(activeTool==="rect"||pieceDrag)return;
 event.stopPropagation();event.preventDefault();
 selectedPiece=piece.id;setColorInput(piece.fill);
 const start=svgDesignPoint(event,g);if(!start)return;
 snapshot();
 pieceDrag={id:piece.id,start,points:clone(piece.points),moved:false};
 const el=event.currentTarget;el.setPointerCapture?.(event.pointerId);
 el.addEventListener("pointermove",movePieceDrag);
 el.addEventListener("pointerup",endPieceDrag,{once:true});
 el.addEventListener("pointercancel",endPieceDrag,{once:true});
}
function movePieceDrag(event){
 if(!pieceDrag)return;
 const g=event.currentTarget.ownerSVGElement.querySelector("g");const current=svgDesignPoint(event,g);if(!current)return;
 const dx=current.x-pieceDrag.start.x,dy=current.y-pieceDrag.start.y;
 const sx=Math.round(dx*currentBlock.cols)/currentBlock.cols,sy=Math.round(dy*currentBlock.rows)/currentBlock.rows;
 const original=pieceDrag.points;
 const minX=Math.min(...original.map(p=>p[0])),maxX=Math.max(...original.map(p=>p[0]));
 const minY=Math.min(...original.map(p=>p[1])),maxY=Math.max(...original.map(p=>p[1]));
 let tx=sx,ty=sy;if(minX+tx<0)tx=-minX;if(maxX+tx>1)tx=1-maxX;if(minY+ty<0)ty=-minY;if(maxY+ty>1)ty=1-maxY;
 const p=currentBlock.pieces.find(p=>p.id===pieceDrag.id);if(!p)return;
 p.points=original.map(([x,y])=>[x+tx,y+ty]);pieceDrag.moved=pieceDrag.moved||tx!==0||ty!==0;
 event.currentTarget.setAttribute("points",p.points.map(([x,y])=>`${x*500},${y*500}`).join(" "));
}
function endPieceDrag(event){
 if(!pieceDrag)return;
 event.currentTarget.removeEventListener("pointermove",movePieceDrag);
 const moved=pieceDrag.moved;pieceDrag=null;
 if(moved){render();autosave();}else{history.pop();updateHistoryButtons();render();}
}
function renderRectanglePreview(){
 if(!rectangleStart||!rectangleHover)return;
 const ns="http://www.w3.org/2000/svg";const old=$("blockSvg").querySelector("[data-rectangle-preview]");if(old)old.remove();
 const r0=Math.min(rectangleStart.r,rectangleHover.r),r1=Math.max(rectangleStart.r,rectangleHover.r);
 const c0=Math.min(rectangleStart.c,rectangleHover.c),c1=Math.max(rectangleStart.c,rectangleHover.c);
 const x0=c0*500/currentBlock.cols,y0=r0*500/currentBlock.rows,x1=(c1+1)*500/currentBlock.cols,y1=(r1+1)*500/currentBlock.rows;
 const preview=document.createElementNS(ns,"rect");preview.setAttribute("data-rectangle-preview","true");preview.setAttribute("x",x0);preview.setAttribute("y",y0);preview.setAttribute("width",x1-x0);preview.setAttribute("height",y1-y0);
 preview.setAttribute("fill",$("colorPicker").value);preview.setAttribute("fill-opacity",".28");preview.setAttribute("stroke","#7d4145");preview.setAttribute("stroke-width","5");preview.setAttribute("stroke-dasharray","10 7");preview.setAttribute("pointer-events","none");
 $("blockSvg").querySelector("g").appendChild(preview);
}
function render(){
 renderSvg($("blockSvg"),currentBlock,true);
 $("blockTitle").textContent=currentBlock.name;$("blockSubtitle").textContent=currentBlock.source?`Based on ${currentBlock.source} · Customize the pieces, colors, and construction grid.`:"Original block · Build with the grid tools and save it to My Blocks.";
 $("gridSummary").textContent=`${currentBlock.rows} × ${currentBlock.cols} construction grid`;
 $("canvasHint").textContent=activeTool==="rect"?(rectangleStart?"Click the opposite corner cell to finish your rectangle":"Click one corner cell, then the opposite corner"):activeTool==="paint"?"Select a piece to recolor it · Click a cell to paint":"Click a grid cell to add a geometric subdivision";
 renderColors();updateMeasurements();renderLibrary();renderCustomList();
}
function handleCell(r,c){
 if(activeTool==="paint"){
  const x=(c+.5)/currentBlock.cols,y=(r+.5)/currentBlock.rows;
  const p=[...currentBlock.pieces].reverse().find(p=>polygonContains(p.points,x,y));
  if(p){selectedPiece=p.id;applyColor($("colorPicker").value);return;}
  snapshot();addCell(currentBlock,r,c,$("colorPicker").value);selectedPiece=currentBlock.pieces.at(-1).id;
 } else if(activeTool==="triDown"||activeTool==="triUp"){
  snapshot();const x=c/currentBlock.cols,y=r/currentBlock.rows,w=1/currentBlock.cols,h=1/currentBlock.rows;
  currentBlock.pieces=currentBlock.pieces.filter(p=>{const cx=p.points.reduce((a,v)=>a+v[0],0)/p.points.length,cy=p.points.reduce((a,v)=>a+v[1],0)/p.points.length;return !(cx>=x-1e-6&&cx<=x+w+1e-6&&cy>=y-1e-6&&cy<=y+h+1e-6);});
  const bg="#eee4d2";addTriPair(currentBlock,r,c,$("colorPicker").value,bg,activeTool==="triDown"?"down":"up");selectedPiece=currentBlock.pieces.at(-2).id;
 } else if(activeTool==="rect"){
  if(!rectangleStart){rectangleStart={r,c};rectangleHover={r,c};$("selectionNote").textContent="Now hover or move to the opposite corner and click.";render();renderRectanglePreview();return;}
  const r0=Math.min(r,rectangleStart.r),r1=Math.max(r,rectangleStart.r),c0=Math.min(c,rectangleStart.c),c1=Math.max(c,rectangleStart.c);
  snapshot();const x0=c0/currentBlock.cols,y0=r0/currentBlock.rows,x1=(c1+1)/currentBlock.cols,y1=(r1+1)/currentBlock.rows;
  currentBlock.pieces=currentBlock.pieces.filter(p=>{const cx=p.points.reduce((a,v)=>a+v[0],0)/p.points.length,cy=p.points.reduce((a,v)=>a+v[1],0)/p.points.length;return !(cx>=x0&&cx<=x1&&cy>=y0&&cy<=y1);});
  const p=poly([[x0,y0],[x1,y0],[x1,y1],[x0,y1]],$("colorPicker").value);currentBlock.pieces.push(p);selectedPiece=p.id;rectangleStart=null;
 }
 render();autosave();
}
function setTool(tool){activeTool=tool;rectangleStart=null;rectangleHover=null;document.querySelectorAll("[data-tool]").forEach(b=>b.classList.toggle("active",b.dataset.tool===tool));render();}
function updateMeasurements(){
 const f=parseInches(currentBlock.finishedSize),s=parseInches(currentBlock.seamAllowance);
 const h=parseInches(currentBlock.finishedHeight||currentBlock.finishedSize);
 if(f===null||h===null||s===null||f<=0||h<=0||s<0){$("unfinishedSize").textContent="Check dimensions";$("finishedReadout").textContent="Enter valid finished dimensions and seam allowance.";updateQuiltMeasurements();return;}
 $("unfinishedSize").textContent=`${formatInches(f+2*s)} × ${formatInches(h+2*s)}″ unfinished`;
 $("finishedReadout").textContent=`${formatInches(f)} × ${formatInches(h)}″ finished · ${formatInches(s)}″ seam allowance per edge`;
 updateQuiltMeasurements();
}
function updateQuiltMeasurements(){
 const measurements=calculateQuiltMeasurements(quilt,currentBlock);
 if(!measurements){
  $("quiltFinishedSize").textContent="Check block dimensions";
  $("quiltUnfinishedSize").textContent="Check block dimensions";
  $("quiltFinishedDetail").textContent="Enter valid finished width, height, and seam allowance.";
  $("quiltUnfinishedDetail").textContent="";
  $("quiltBlockSize").textContent="Block size unavailable";
  $("quiltLayoutDetail").textContent=`${quilt.rows*quilt.cols} positions · ${quilt.positions.filter(Boolean).length} populated`;
  return;
 }
 const sashWidth=quilt.sashing.enabled?quilt.sashing.width:0;
 const borderWidth=quilt.border.enabled?quilt.border.width:0;
 $("quiltFinishedSize").textContent=`${formatInches(measurements.finishedWidth)} × ${formatInches(measurements.finishedHeight)} in`;
 $("quiltUnfinishedSize").textContent=`${formatInches(measurements.unfinishedWidth)} × ${formatInches(measurements.unfinishedHeight)} in`;
 $("quiltFinishedDetail").textContent=[
  sashWidth?`${formatInches(sashWidth)} in finished sashing`:"",
  quilt.cornerstones.enabled?"cornerstones at sashing intersections":"",
  borderWidth?`${formatInches(borderWidth)} in finished border`:""
 ].filter(Boolean).join(" · ")||"No sashing or border";
 $("quiltUnfinishedDetail").textContent=`+ ${formatInches(measurements.seam)} in to each outer edge (${formatInches(2*measurements.seam)} in total per dimension)`;
 $("quiltBlockSize").textContent=`${formatInches(measurements.blockWidth)} × ${formatInches(measurements.blockHeight)} in finished`;
 $("quiltLayoutDetail").textContent=`${measurements.positions} positions · ${measurements.populated} populated`;
 $("quiltMeasurementNote").textContent=`Finished block: ${formatInches(measurements.blockWidth)} × ${formatInches(measurements.blockHeight)} in. Unfinished block: ${formatInches(measurements.unfinishedBlockWidth)} × ${formatInches(measurements.unfinishedBlockHeight)} in. The outer seam allowance is added once to the finished quilt top.`;
}
function parseInches(v){
 if(typeof v==="number")return v;let s=String(v).trim().replace(/″|"/g,"").replace(/½/g," 1/2").replace(/¼/g," 1/4").replace(/¾/g," 3/4").replace(/⅛/g," 1/8").replace(/⅜/g," 3/8").replace(/⅝/g," 5/8").replace(/⅞/g," 7/8").trim();
 if(!s)return null;const m=s.match(/^(-?\d+)?\s*(\d+)\s*\/\s*(\d+)$/);if(m)return (Number(m[1]||0)+Number(m[2])/Number(m[3]));const n=Number(s);return Number.isFinite(n)?n:null;
}
function formatInches(n){const whole=Math.floor(n+1e-8),frac=n-whole;const fracs=[[0,""],[.125,"⅛"],[.25,"¼"],[.375,"⅜"],[.5,"½"],[.625,"⅝"],[.75,"¾"],[.875,"⅞"],[1,""]];let best=fracs.reduce((a,b)=>Math.abs(b[0]-frac)<Math.abs(a[0]-frac)?b:a);let w=whole+(best[0]===1?1:0);return (w&&best[1]?w+" "+best[1]:w?String(w):best[1]||"0");}
function syncFields(){
 $("gridRows").value=currentBlock.rows;$("gridCols").value=currentBlock.cols;$("blockName").value=currentBlock.name;
 $("finishedSize").value=currentBlock.finishedSize;$("seamAllowance").value=currentBlock.seamAllowance;
 if($("finishedHeight"))$("finishedHeight").value=currentBlock.finishedHeight||currentBlock.finishedSize;
 syncQuiltDimensionFields();
}
function syncQuiltDimensionFields(){
 if(!$("quiltFinishedWidth"))return;
 $("quiltFinishedWidth").value=currentBlock.finishedSize;
 $("quiltFinishedHeight").value=currentBlock.finishedHeight||currentBlock.finishedSize;
 $("quiltSeamAllowance").value=currentBlock.seamAllowance;
}
function updateBlockMeasurementField(field,value){
 if(currentBlock[field]===value)return;
 snapshot();currentBlock[field]=value;
 $("finishedSize").value=currentBlock.finishedSize;
 $("finishedHeight").value=currentBlock.finishedHeight||currentBlock.finishedSize;
 $("seamAllowance").value=currentBlock.seamAllowance;
 syncQuiltDimensionFields();updateMeasurements();autosave();
}
function loadPattern(name){const p=patterns.find(p=>p.name===name)||getCustom().find(p=>p.name===name);if(!p)return;const wasCustom=getCustom().some(b=>b.name===name);currentBlock=clone(p);currentBlock.id=wasCustom?p.id||uid():uid();currentBlock.rotation=0;currentBlock.mirror=false;currentBlock.pieces=currentBlock.pieces.map(x=>({...x,id:uid()}));selectedPiece=null;history=[];future=[];selectedLibrary=name;syncFields();render();autosave();}
function renderLibrary(){
 const q=$("librarySearch").value.toLowerCase();const list=patterns.filter(p=>(activeCategory==="All"||p.category===activeCategory)&&p.name.toLowerCase().includes(q));
 $("libraryGrid").innerHTML="";
 list.forEach(p=>{const card=document.createElement("button");card.className="library-card"+(selectedLibrary===p.name?" selected":"");card.innerHTML=`<svg viewBox="0 0 500 500" aria-hidden="true"></svg><strong>${p.name}</strong><small>${p.category}</small>`;renderSvg(card.querySelector("svg"),p,false);card.onclick=()=>loadPattern(p.name);$("libraryGrid").appendChild(card);});
}
function renderCategories(){
 $("categoryTabs").innerHTML="";categories.forEach(cat=>{const b=document.createElement("button");b.className="chip"+(activeCategory===cat?" active":"");b.textContent=cat;b.onclick=()=>{activeCategory=cat;renderCategories();renderLibrary();};$("categoryTabs").appendChild(b);});
}
function renderCustomList(){
 const items=getCustom();$("customCount").textContent=`${items.length} saved`;$("customList").innerHTML="";
 if(!items.length){$("customList").innerHTML='<div class="empty-note">Your saved blocks will appear here.</div>';return;}
 items.forEach((b,i)=>{const row=document.createElement("div");row.className="custom-item";const name=document.createElement("span");name.textContent=b.name;const actions=document.createElement("span");const open=document.createElement("button");open.className="tool-btn";open.textContent="Open";open.onclick=()=>loadPattern(b.name);const del=document.createElement("button");del.className="tool-btn";del.textContent="×";del.title="Delete saved block";del.onclick=()=>{if(confirm(`Delete "${b.name}" from My Blocks?`)){const next=getCustom();next.splice(i,1);const data=JSON.parse(localStorage.getItem(STORE_KEY)||"{}");data.custom=next;localStorage.setItem(STORE_KEY,JSON.stringify(data));renderCustomList();}};actions.append(open,del);row.append(name,actions);$("customList").appendChild(row);});
}
function getQuiltLibraryBlocks(){
 const q=$("quiltLibrarySearch")?.value.toLowerCase()||"";
 const builtIn=patterns.filter(p=>(quiltCategory==="All"||p.category===quiltCategory)&&p.name.toLowerCase().includes(q));
 return {builtIn,custom:getCustom().filter(p=>p.name.toLowerCase().includes(q))};
}
function renderQuiltLibrary(){
 if(!$("quiltLibraryGrid"))return;
 const {builtIn,custom}=getQuiltLibraryBlocks();
 $("quiltLibraryGrid").innerHTML="";
 builtIn.forEach(p=>addQuiltLibraryCard(p));
 custom.forEach(p=>addQuiltLibraryCard(p,true));
 $("quiltCustomCount").textContent=`${custom.length} saved`;
 $("quiltCustomList").innerHTML="";
 if(!custom.length)$("quiltCustomList").innerHTML='<div class="empty-note">Your saved blocks will appear here.</div>';
 custom.forEach(p=>{const row=document.createElement("div");row.className="custom-item";row.innerHTML=`<span>${p.name}</span>`;const use=document.createElement("button");use.className="tool-btn";use.textContent="Use";use.onclick=()=>{quiltSelectedDefinition=clone(p);updateQuiltSelectionNote();};row.appendChild(use);$("quiltCustomList").appendChild(row);});
}
function addQuiltLibraryCard(block,isCustom=false){
 const card=document.createElement("button");
 card.className="library-card"+(quiltSelectedDefinition&&quiltSelectedDefinition.name===block.name?" selected":"");
 card.innerHTML=`<svg viewBox="0 0 500 500" aria-hidden="true"></svg><strong>${block.name}</strong><small>${isCustom?"My Block":block.category||"Block"}</small>`;
 renderSvg(card.querySelector("svg"),block,false);
 card.onclick=()=>{quiltSelectedDefinition=clone(block);updateQuiltSelectionNote();renderQuiltLibrary();};
 $("quiltLibraryGrid").appendChild(card);
}
function renderQuiltCategories(){
 $("quiltCategoryTabs").innerHTML="";
 categories.forEach(cat=>{const b=document.createElement("button");b.className="chip"+(quiltCategory===cat?" active":"");b.textContent=cat;b.onclick=()=>{quiltCategory=cat;renderQuiltCategories();renderQuiltLibrary();};$("quiltCategoryTabs").appendChild(b);});
}
function updateQuiltSelectionNote(){
 $("quiltSubtitle").textContent=quiltSelectedDefinition
  ?`${quiltSelectedDefinition.name} selected · choose a quilt position.`
  :"Select a position, then choose a block from the library.";
 $("quiltCanvasHint").textContent=quiltSelectedDefinition
  ?`Click a position to place ${quiltSelectedDefinition.name}; drag placed blocks to move them.`
  :quiltSelectedPosition===null
   ?"Click a position to select it."
   :"Position selected · drag a placed block to move it, or paste a copied block here.";
 updateQuiltActionButtons();
}
function recordQuiltChange(){
 quiltHistory.push(clone(quilt));
 if(quiltHistory.length>80)quiltHistory.shift();
 quiltFuture=[];
 updateQuiltHistoryButtons();
}
function updateQuiltHistoryButtons(){
 $("quiltUndoBtn").disabled=!quiltHistory.length;
 $("quiltRedoBtn").disabled=!quiltFuture.length;
}
function updateQuiltActionButtons(){
 const hasInstance=!!selectedQuiltInstance();
 renderQuiltInstanceColorSwatches();
 $("quiltRotateBtn").disabled=!hasInstance;$("quiltMirrorBtn").disabled=!hasInstance;
 $("quiltDuplicateBtn").disabled=!hasInstance||!quilt.positions.some((position,index)=>!position&&index!==quiltSelectedPosition);$("quiltCopyBtn").disabled=!hasInstance;
 $("quiltRemoveBtn").disabled=!hasInstance;
 $("quiltPasteBtn").disabled=quiltSelectedPosition===null||!quiltClipboard;
 updateQuiltHistoryButtons();
}
function renderQuiltInstanceColorSwatches(){
 const host=$("quiltInstanceColorSwatches");
 if(!host)return;
 host.innerHTML="";
 const inst=selectedQuiltInstance();
 const colors=inst?[...new Set(inst.block.pieces.map(p=>p.fill.toLowerCase()))]:[];
 if(!colors.length){host.innerHTML='<span class="empty-note">Select a block</span>';return;}
 colors.forEach(color=>{
  const swatch=document.createElement("button");
  swatch.type="button";swatch.className="swatch quilt-color-swatch";swatch.style.background=color;
  swatch.title=`Replace ${color.toUpperCase()} in selected block`;
  swatch.setAttribute("aria-label",`Replace color ${color.toUpperCase()} in selected block`);
  swatch.onclick=()=>openQuiltInstanceColorPicker(color);
  host.appendChild(swatch);
 });
}
function openQuiltInstanceColorPicker(color){
 if(quiltSelectedPosition===null||!selectedQuiltInstance())return;
 quiltColorTarget={position:quiltSelectedPosition,color};
 const picker=$("quiltInstanceColorPicker");
 picker.value=color;
 picker.click();
}
function applyQuiltInstanceColor(){
 const target=quiltColorTarget;
 quiltColorTarget=null;
 if(!target)return;
 const color=$("quiltInstanceColorPicker").value.toLowerCase();
 if(!/^#[0-9a-f]{6}$/i.test(color)||color===target.color)return;
 const inst=quilt.positions[target.position];
 if(!inst||!inst.block.pieces.some(piece=>piece.fill.toLowerCase()===target.color))return;
 recordQuiltChange();
 inst.block.pieces.forEach(piece=>{
  if(piece.fill.toLowerCase()===target.color)piece.fill=color;
 });
 autosave();renderQuilt();
}
function undoQuilt(){
 if(!quiltHistory.length)return;
 quiltFuture.push(clone(quilt));quilt=quiltHistory.pop();
 quiltSelectedPosition=null;autosave();syncQuiltConstructionFields();renderQuilt();
}
function redoQuilt(){
 if(!quiltFuture.length)return;
 quiltHistory.push(clone(quilt));quilt=quiltFuture.pop();
 quiltSelectedPosition=null;autosave();syncQuiltConstructionFields();renderQuilt();
}
function quiltInstance(block){
 const copy=clone(block);
 copy.id=uid();copy.pieces=copy.pieces.map(p=>({...clone(p),id:uid()}));
 return {id:uid(),definitionId:quiltDefinitionKey(block),block:copy,rotation:block.rotation||0,mirror:!!block.mirror};
}
function quiltDefinitionKey(block){return block.source?`pattern:${block.source}`:`block:${block.id}`;}
function placeAtSelectedPosition(){
 if(quiltSelectedPosition===null||!quiltSelectedDefinition)return;
 const current=selectedQuiltInstance();
 if(current&&(current.definitionId===quiltDefinitionKey(quiltSelectedDefinition)||(!current.definitionId&&current.block.name===quiltSelectedDefinition.name)))return;
 recordQuiltChange();
 quilt.positions[quiltSelectedPosition]=quiltInstance(quiltSelectedDefinition);
 autosave();renderQuilt();
}
function changeQuiltSize(){
 const r=Number($("quiltRows").value);
 const c=Number($("quiltCols").value);
 if(!Number.isInteger(r)||!Number.isInteger(c)||r<1||r>20||c<1||c>20){$("quiltRows").value=quilt.rows;$("quiltCols").value=quilt.cols;return;}
 if(r===quilt.rows&&c===quilt.cols)return;
 const next=Array(r*c).fill(null);
 for(let rr=0;rr<Math.min(r,quilt.rows);rr++)for(let cc=0;cc<Math.min(c,quilt.cols);cc++)next[rr*c+cc]=quilt.positions[rr*quilt.cols+cc];
 recordQuiltChange();
 quilt.rows=r;quilt.cols=c;quilt.positions=next;
 if(quiltSelectedPosition!==null&&quiltSelectedPosition>=next.length)quiltSelectedPosition=null;
 autosave();renderQuilt();
}
function selectedQuiltInstance(){return quiltSelectedPosition===null?null:quilt.positions[quiltSelectedPosition];}
function rotateQuiltInstance(){const inst=selectedQuiltInstance();if(!inst)return;recordQuiltChange();inst.rotation=(inst.rotation+90)%360;autosave();renderQuilt();}
function mirrorQuiltInstance(){const inst=selectedQuiltInstance();if(!inst)return;recordQuiltChange();inst.mirror=!inst.mirror;autosave();renderQuilt();}
function copyQuiltInstance(){const inst=selectedQuiltInstance();if(inst){quiltClipboard=clone(inst);updateQuiltSelectionNote();$("quiltCanvasHint").textContent="Block copied · select a position, then paste.";}}
function pasteQuiltInstance(){if(quiltSelectedPosition===null||!quiltClipboard)return;recordQuiltChange();const copy=clone(quiltClipboard);copy.id=uid();copy.block.id=uid();copy.block.pieces=copy.block.pieces.map(p=>({...p,id:uid()}));quilt.positions[quiltSelectedPosition]=copy;autosave();renderQuilt();}
function duplicateQuiltInstance(){
 const inst=selectedQuiltInstance();if(!inst)return;
 const count=quilt.positions.length;
 let destination=null;
 for(let step=1;step<count;step++){const index=(quiltSelectedPosition+step)%count;if(!quilt.positions[index]){destination=index;break;}}
 if(destination===null)return;
 quiltClipboard=clone(inst);quiltSelectedPosition=destination;pasteQuiltInstance();
}
function removeQuiltInstance(){if(!selectedQuiltInstance())return;recordQuiltChange();quilt.positions[quiltSelectedPosition]=null;autosave();renderQuilt();}
function clearQuilt(){
 const hasContent=quilt.positions.some(Boolean)||quilt.sashing.enabled||quilt.cornerstones.enabled||quilt.border.enabled;
 if(!hasContent)return;
 if(!confirm("Clear every placed block and turn off sashing, cornerstones, and borders?"))return;
 recordQuiltChange();
 quilt.positions=Array(quilt.rows*quilt.cols).fill(null);
 quilt.sashing.enabled=false;quilt.cornerstones.enabled=false;quilt.border.enabled=false;
 syncQuiltConstructionFields();autosave();renderQuilt();
}
function solidColorBlock(color){
 const block=blankBlock("Solid Color",1,1);
 block.source=null;block.pieces=[piece([[0,0],[1,0],[1,1],[0,1]],color)];
 return block;
}
function selectSolidColorBlock(){
 const color=$("solidBlockColor").value.toLowerCase();
 $("solidBlockHex").value=color.toUpperCase();
 quiltSelectedDefinition=solidColorBlock(color);
 $("quiltLibraryGrid").querySelectorAll(".library-card.selected").forEach(card=>card.classList.remove("selected"));
 updateQuiltSelectionNote();
}
function applySolidColorToAll(){
 const solid=solidColorBlock($("solidBlockColor").value);
 recordQuiltChange();
 quiltSelectedDefinition=solid;
 quilt.positions=Array.from({length:quilt.rows*quilt.cols},()=>quiltInstance(solid));
 autosave();renderQuilt();
}
function quiltPointFromEvent(event){
 const point=$("quiltSvg").createSVGPoint();point.x=event.clientX;point.y=event.clientY;
 const matrix=$("quiltSvg").getScreenCTM();if(!matrix)return null;
 const local=point.matrixTransform(matrix.inverse());
 return {x:local.x,y:local.y};
}
function quiltPositionAt(point){
 const borderPx=quilt.border.enabled?Math.min(100,quilt.border.width*8):0;
 const inner=500-borderPx*2;
 const sashPx=quilt.sashing.enabled&&quilt.sashing.width>0
  ?Math.min(quilt.sashing.width*12,inner/(2*Math.max(quilt.rows,quilt.cols))):0;
 const cellW=(inner-sashPx*(quilt.cols-1))/quilt.cols;
 const cellH=(inner-sashPx*(quilt.rows-1))/quilt.rows;
 const dx=point.x-borderPx,dy=point.y-borderPx;
 if(dx<0||dy<0||dx>=inner||dy>=inner)return null;
 const col=Math.floor(dx/(cellW+sashPx)),row=Math.floor(dy/(cellH+sashPx));
 if(row>=quilt.rows||col>=quilt.cols||dx-col*(cellW+sashPx)>=cellW||dy-row*(cellH+sashPx)>=cellH)return null;
 return row*quilt.cols+col;
}
function beginQuiltBlockDrag(event,index){
 if(event.button!==0||!quilt.positions[index]||quiltDrag)return;
 const point=quiltPointFromEvent(event);if(!point)return;
 quiltDrag={from:index,startX:event.clientX,startY:event.clientY,moved:false};
 event.currentTarget.setPointerCapture?.(event.pointerId);
 $("quiltSvg").classList.add("dragging");
}
function moveQuiltBlockDrag(event){
 if(!quiltDrag)return;
 const distance=Math.hypot(event.clientX-quiltDrag.startX,event.clientY-quiltDrag.startY);
 if(distance>6)quiltDrag.moved=true;
}
function endQuiltBlockDrag(event){
 if(!quiltDrag)return;
 const drag=quiltDrag;quiltDrag=null;$("quiltSvg").classList.remove("dragging");
 if(!drag.moved)return;
 suppressQuiltClick=true;requestAnimationFrame(()=>{suppressQuiltClick=false;});
 const point=quiltPointFromEvent(event),destination=point&&quiltPositionAt(point);
 if(destination===null||destination===undefined||destination===drag.from)return;
 recordQuiltChange();
 [quilt.positions[drag.from],quilt.positions[destination]]=[quilt.positions[destination],quilt.positions[drag.from]];
 quiltSelectedPosition=destination;quiltSelectedDefinition=null;
 autosave();renderQuilt();
}
function renderQuilt(){
 const svg=$("quiltSvg");if(!svg)return;
 const ns="http://www.w3.org/2000/svg";svg.innerHTML="";
 const borderPx=quilt.border.enabled&&quilt.border.width>0?Math.min(100,quilt.border.width*8):0;
 const inner=500-borderPx*2;
 const sashPx=quilt.sashing.enabled&&quilt.sashing.width>0
  ?Math.min(quilt.sashing.width*12,inner/(2*Math.max(quilt.rows,quilt.cols))):0;
 const cellW=(inner-sashPx*Math.max(0,quilt.cols-1))/quilt.cols;
 const cellH=(inner-sashPx*Math.max(0,quilt.rows-1))/quilt.rows;
 const bg=document.createElementNS(ns,"rect");bg.setAttribute("x",0);bg.setAttribute("y",0);bg.setAttribute("width",500);bg.setAttribute("height",500);bg.setAttribute("fill",quilt.border.enabled?quilt.border.color:"#fffdf8");svg.appendChild(bg);
 const layout=document.createElementNS(ns,"rect");layout.setAttribute("x",borderPx);layout.setAttribute("y",borderPx);layout.setAttribute("width",inner);layout.setAttribute("height",inner);layout.setAttribute("fill","#fffdf8");svg.appendChild(layout);

 if(quilt.sashing.enabled){
  for(let c=1;c<quilt.cols;c++){
   const x=borderPx+c*cellW+(c-1)*sashPx;
   const rect=document.createElementNS(ns,"rect");rect.setAttribute("x",x);rect.setAttribute("y",borderPx);rect.setAttribute("width",sashPx);rect.setAttribute("height",inner);rect.setAttribute("fill",quilt.sashing.color);svg.appendChild(rect);
  }
  for(let r=1;r<quilt.rows;r++){
   const y=borderPx+r*cellH+(r-1)*sashPx;
   const rect=document.createElementNS(ns,"rect");rect.setAttribute("x",borderPx);rect.setAttribute("y",y);rect.setAttribute("width",inner);rect.setAttribute("height",sashPx);rect.setAttribute("fill",quilt.sashing.color);svg.appendChild(rect);
  }
 }

 for(let r=0;r<quilt.rows;r++){
  for(let c=0;c<quilt.cols;c++){
   const index=r*quilt.cols+c;
   const x=borderPx+c*(cellW+sashPx),y=borderPx+r*(cellH+sashPx);
   const inst=quilt.positions[index];
   if(inst){
    const g=document.createElementNS(ns,"g");
    const cx=x+cellW/2,cy=y+cellH/2;
    g.setAttribute("transform",`translate(${cx} ${cy}) rotate(${inst.rotation||0}) scale(${inst.mirror?-1:1} 1) translate(${-cx} ${-cy})`);
    inst.block.pieces.forEach(p=>{
     const poly=document.createElementNS(ns,"polygon");
     poly.setAttribute("points",p.points.map(([px,py])=>`${x+px*cellW},${y+py*cellH}`).join(" "));
     poly.setAttribute("fill",p.fill);poly.setAttribute("stroke","#fffdf8");poly.setAttribute("stroke-width","1.5");poly.setAttribute("stroke-linejoin","round");g.appendChild(poly);
    });
    svg.appendChild(g);
   }
   const hit=document.createElementNS(ns,"g");hit.classList.add("quilt-position");if(inst)hit.classList.add("occupied");if(index===quiltSelectedPosition)hit.classList.add("selected");
   const rect=document.createElementNS(ns,"rect");rect.setAttribute("x",x);rect.setAttribute("y",y);rect.setAttribute("width",cellW);rect.setAttribute("height",cellH);rect.setAttribute("fill","transparent");rect.setAttribute("stroke",index===quiltSelectedPosition?"#263940":"rgba(37,52,58,.16)");rect.setAttribute("stroke-width",index===quiltSelectedPosition?"5":"1");rect.setAttribute("pointer-events","all");
   rect.setAttribute("tabindex","0");rect.setAttribute("role","button");rect.setAttribute("aria-label",`Quilt position ${r+1}, ${c+1}${inst?" occupied":" empty"}`);
   rect.onpointerdown=e=>beginQuiltBlockDrag(e,index);
   rect.onclick=()=>{if(suppressQuiltClick)return;quiltSelectedPosition=index;placeAtSelectedPosition();updateQuiltSelectionNote();renderQuilt();};
   rect.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();rect.onclick();}};
   hit.appendChild(rect);svg.appendChild(hit);
  }
 }

 if(quilt.sashing.enabled&&quilt.cornerstones.enabled){
  const cornerstone=Math.min(sashPx,quilt.cornerstones.width*12);
  for(let r=1;r<quilt.rows;r++){
   for(let c=1;c<quilt.cols;c++){
    const x=borderPx+c*cellW+(c-1)*sashPx,y=borderPx+r*cellH+(r-1)*sashPx;
    if(cornerstone<=0)continue;
    const rect=document.createElementNS(ns,"rect");rect.setAttribute("x",x+(sashPx-cornerstone)/2);rect.setAttribute("y",y+(sashPx-cornerstone)/2);rect.setAttribute("width",cornerstone);rect.setAttribute("height",cornerstone);rect.setAttribute("fill",quilt.cornerstones.color);svg.appendChild(rect);
   }
  }
 }
 $("quiltRows").value=quilt.rows;$("quiltCols").value=quilt.cols;
 $("quiltLayoutCount").textContent=`${quilt.rows} × ${quilt.cols} layout`;
 const placedCount=$("quiltPlacedCount");
 if(placedCount)placedCount.textContent=`${quilt.positions.filter(Boolean).length} block${quilt.positions.filter(Boolean).length===1?"":"s"} placed`;
 updateQuiltSelectionNote();
 updateQuiltMeasurements();
}
function saveCurrentBlock(){
 pendingSaveMode=null;
 const modal=$("nameModal");$("saveModalTitle").textContent="Save your block";$("saveModalText").textContent="Give this block a name for your personal collection.";
 $("saveNameInput").value=currentBlock.name||"";$("confirmSave").style.display="";$("overwriteSave").style.display="none";$("saveAsNew").style.display="none";
 modal.classList.add("show");$("saveNameInput").focus();
}
function confirmSave(){
 const name=$("saveNameInput").value.trim();if(!name){$("saveNameInput").focus();return;}
 const data=(()=>{try{return JSON.parse(localStorage.getItem(STORE_KEY)||"{}");}catch{return{};}})();
 const custom=data.custom||[];const saved=clone(currentBlock);saved.name=name;saved.source=null;saved.id=uid();
 const idx=custom.findIndex(b=>b.name.toLowerCase()===name.toLowerCase());
 if(pendingSaveMode==="new"){
  if(idx>=0){$("saveModalText").textContent=`"${name}" already exists. Choose a distinct name.`;$("saveNameInput").focus();return;}
  custom.push(saved);
 }else if(idx>=0){
  pendingSaveMode="duplicate";
  $("saveModalTitle").textContent="A block with this name already exists";
  $("saveModalText").textContent=`"${custom[idx].name}" is already in My Blocks. Choose how to save this design.`;
  $("confirmSave").style.display="none";$("overwriteSave").style.display="";$("saveAsNew").style.display="";
  return;
 }else{custom.push(saved);}
 data.custom=custom;data.current=currentBlock;try{localStorage.setItem(STORE_KEY,JSON.stringify(data));$("saveStatus").textContent="Block saved to My Blocks";$("nameModal").classList.remove("show");renderCustomList();}catch{$("saveStatus").textContent="Could not save — browser storage unavailable";}
}
function overwriteExistingSave(){
 const name=$("saveNameInput").value.trim();if(!name)return;
 const data=(()=>{try{return JSON.parse(localStorage.getItem(STORE_KEY)||"{}");}catch{return{};}})();
 const custom=data.custom||[];const idx=custom.findIndex(b=>b.name.toLowerCase()===name.toLowerCase());if(idx<0)return;
 const saved=clone(currentBlock);saved.name=name;saved.source=null;saved.id=custom[idx].id||uid();
 custom[idx]=saved;data.custom=custom;data.current=currentBlock;
 try{localStorage.setItem(STORE_KEY,JSON.stringify(data));currentBlock.name=name;currentBlock.id=saved.id;$("saveStatus").textContent="Existing block overwritten";$("nameModal").classList.remove("show");pendingSaveMode=null;syncFields();renderCustomList();render();}catch{$("saveStatus").textContent="Could not save — browser storage unavailable";}
}
function beginSaveAsNew(){
 pendingSaveMode="new";
 $("saveModalTitle").textContent="Save as a new block";
 $("saveModalText").textContent="Enter a distinct name; the existing block will be kept unchanged.";
 $("saveNameInput").value=currentBlock.name+" Copy";$("confirmSave").style.display="";$("overwriteSave").style.display="none";$("saveAsNew").style.display="none";
 $("saveNameInput").focus();$("saveNameInput").select();
}
function downloadBlock(){
 const data={format:BLOCK_FORMAT,version:BLOCK_VERSION,block:clone(currentBlock)};
 const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=(currentBlock.name||"quilt-block").toLowerCase().replace(/[^a-z0-9]+/g,"-")+".json";a.click();URL.revokeObjectURL(url);
}
function validateBlockDefinition(data){
 if(!data||data.format!==BLOCK_FORMAT||data.version!==BLOCK_VERSION)throw new Error(`Unsupported block file. Expected ${BLOCK_FORMAT} version ${BLOCK_VERSION}.`);
 const block=data.block;
 if(!block||typeof block!=="object"||!Number.isInteger(block.rows)||!Number.isInteger(block.cols)||block.rows<1||block.rows>24||block.cols<1||block.cols>24||!Array.isArray(block.pieces))throw new Error("The block file contains invalid block dimensions or pieces.");
 validateBlockGeometry(block,"block file");
 return block;
}
function validateBlockGeometry(block,label="project"){
 if(!block||typeof block!=="object"||!Number.isInteger(block.rows)||!Number.isInteger(block.cols)||block.rows<1||block.rows>24||block.cols<1||block.cols>24||!Array.isArray(block.pieces)){
  throw new Error(`The ${label} contains invalid block dimensions or pieces.`);
 }
 if(block.finishedSize!==undefined&&parseInches(block.finishedSize)<=0)throw new Error(`The ${label} contains an invalid finished width.`);
 if(block.finishedHeight!==undefined&&parseInches(block.finishedHeight)<=0)throw new Error(`The ${label} contains an invalid finished height.`);
 if(block.seamAllowance!==undefined&&parseInches(block.seamAllowance)<0)throw new Error(`The ${label} contains an invalid seam allowance.`);
 for(const part of block.pieces){
  if(!part||!Array.isArray(part.points)||part.points.length<3||!/^#[0-9a-f]{6}$/i.test(part.fill)||part.points.some(point=>!Array.isArray(point)||point.length!==2||!point.every(Number.isFinite)||point.some(value=>value<0||value>1))){
   throw new Error(`The ${label} contains invalid piece geometry or color.`);
  }
 }
}
function importBlockFile(event){
 const file=event.target.files&&event.target.files[0];if(!file)return;
 const reader=new FileReader();
 reader.onload=()=>{
  try{
   const imported=validateBlockDefinition(JSON.parse(String(reader.result)));
   currentBlock=clone(imported);
   currentBlock.id=uid();currentBlock.source=null;
   if(!currentBlock.finishedSize)currentBlock.finishedSize="12";
   if(!currentBlock.finishedHeight)currentBlock.finishedHeight=currentBlock.finishedSize;
   if(!currentBlock.seamAllowance)currentBlock.seamAllowance="0.25";
   selectedPiece=null;selectedLibrary=null;history=[];future=[];
   syncFields();render();autosave();$("saveStatus").textContent="Block imported";
  }catch(error){alert(error.message||"Could not import this block.");}
  finally{event.target.value="";}
 };
 reader.onerror=()=>{alert("Could not read the selected block file.");event.target.value="";};
 reader.readAsText(file);
}
function downloadProject(){
 const blockDefinitions=getCustom().map(block=>clone(block));
 if(currentBlock&&!blockDefinitions.some(block=>block.id===currentBlock.id))blockDefinitions.push(clone(currentBlock));
 const data={
  format:PROJECT_FORMAT,
  version:PROJECT_VERSION,
  metadata:{name:"Quilt Planner Project",createdAt:new Date().toISOString()},
  project:{name:"My Quilt"},
  current:clone(currentBlock),
  custom:getCustom(),
  blockDefinitions,
  quilt:clone(quilt),
  colors:{palette:COLORS,recent:recent},
  recent:recent
 };
 const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});
 const url=URL.createObjectURL(blob);
 const a=document.createElement("a");
 a.href=url;a.download="quilt-project-v2.json";a.click();
 URL.revokeObjectURL(url);$("saveStatus").textContent="Project downloaded";
}
function validateProjectData(data){
 if(!data||typeof data!=="object")throw new Error("The selected file is not a Quilt Planner project.");
 if(data.format!==PROJECT_FORMAT)throw new Error("The selected file is not a supported Quilt Planner JSON project.");
 if(data.version!==PROJECT_VERSION)throw new Error(`Unsupported project format version: ${String(data.version)}. This app supports version ${PROJECT_VERSION}.`);
 if(!data.current||typeof data.current!== "object")throw new Error("The project is missing its current block.");
 validateBlockGeometry(data.current,"project");
 if(!Array.isArray(data.custom))throw new Error("The project has invalid saved block data.");
 for(const block of data.custom){
  validateBlockGeometry(block,"project saved block data");
 }
 if(!data.quilt||typeof data.quilt!== "object")throw new Error("The project is missing quilt settings.");
 if(!Number.isInteger(data.quilt.rows)||!Number.isInteger(data.quilt.cols)||data.quilt.rows<1||data.quilt.cols<1||data.quilt.rows>20||data.quilt.cols>20)throw new Error("The project has invalid quilt row or column settings.");
 if(!Array.isArray(data.quilt.positions)||data.quilt.positions.length!==data.quilt.rows*data.quilt.cols)throw new Error("The project has an invalid quilt layout.");
 for(const settingName of ["sashing","cornerstones","border"]){
  const setting=data.quilt[settingName];
  if(setting!==undefined&&setting!==null&&(typeof setting!=="object"||Array.isArray(setting)))throw new Error(`The project has invalid ${settingName} settings.`);
  if(setting?.width!==undefined&&(typeof setting.width!=="number"||!Number.isFinite(setting.width)||setting.width<0))throw new Error(`The project has invalid ${settingName} dimensions.`);
  if(setting?.color!==undefined&&!/^#[0-9a-f]{6}$/i.test(setting.color))throw new Error(`The project has an invalid ${settingName} color.`);
 }
 for(const position of data.quilt.positions){
  if(position!==null){
   if(typeof position!=="object"||!position.block||typeof position.block!=="object"||!Array.isArray(position.block.pieces))throw new Error("The project contains an invalid placed block.");
   validateBlockGeometry(position.block,"project placed block");
   if(position.rotation!==undefined&&!Number.isFinite(position.rotation))throw new Error("The project contains an invalid placed block rotation.");
   if(position.mirror!==undefined&&typeof position.mirror!=="boolean")throw new Error("The project contains an invalid placed block mirror setting.");
  }
 }
 return true;
}
function openProjectFile(event){
 const file=event.target.files&&event.target.files[0];if(!file)return;
 const reader=new FileReader();
 reader.onload=()=>{
  try{
   const data=JSON.parse(String(reader.result));validateProjectData(data);
   currentBlock=clone(data.current);
   if(!currentBlock.finishedHeight)currentBlock.finishedHeight=currentBlock.finishedSize||"12";
   quilt={...blankQuilt(),...clone(data.quilt),
    positions:Array(data.quilt.rows*data.quilt.cols).fill(null),
    sashing:{...blankQuilt().sashing,...(data.quilt.sashing||{})},
    cornerstones:{...blankQuilt().cornerstones,...(data.quilt.cornerstones||{})},
    border:{...blankQuilt().border,...(data.quilt.border||{})}};
   (data.quilt.positions||[]).slice(0,quilt.positions.length).forEach((position,index)=>{if(position&&typeof position==="object")quilt.positions[index]=position;});
   recent=Array.isArray(data.recent)?data.recent.filter(color=>/^#[0-9a-f]{6}$/i.test(color)).slice(0,12):[];
   const stored={format:PROJECT_FORMAT,version:PROJECT_VERSION,metadata:data.metadata||{},current:currentBlock,custom:data.custom,quilt,blockDefinitions:data.blockDefinitions||[],recent};
   localStorage.setItem(STORE_KEY,JSON.stringify(stored));
   selectedPiece=null;history=[];future=[];quiltHistory=[];quiltFuture=[];quiltSelectedPosition=null;
   syncFields();syncQuiltConstructionFields();render();renderQuilt();renderCustomList();renderQuiltLibrary();saveLocal();
   $("saveStatus").textContent="Project opened";
  }catch(error){alert(error.message||"Could not open this project.");}
  finally{event.target.value="";}
 };
 reader.onerror=()=>{alert("Could not read the selected project file.");event.target.value="";};
 reader.readAsText(file);
}
function exportQuiltPng(){
 const svg=$("quiltSvg");if(!svg)return;
 const copy=svg.cloneNode(true);copy.setAttribute("xmlns","http://www.w3.org/2000/svg");copy.setAttribute("width","1600");copy.setAttribute("height","1600");
 const source=new XMLSerializer().serializeToString(copy);
 const blob=new Blob([source],{type:"image/svg+xml;charset=utf-8"});
 const url=URL.createObjectURL(blob);
 const image=new Image();
 image.onload=()=>{
  const canvas=document.createElement("canvas");canvas.width=1600;canvas.height=1600;
  const context=canvas.getContext("2d");context.fillStyle="#fffdf8";context.fillRect(0,0,1600,1600);context.drawImage(image,0,0,1600,1600);
  URL.revokeObjectURL(url);
  canvas.toBlob(png=>{
   if(!png){alert("Could not create the PNG image.");return;}
   const pngUrl=URL.createObjectURL(png);const a=document.createElement("a");a.href=pngUrl;a.download="quilt-design.png";a.click();URL.revokeObjectURL(pngUrl);$("saveStatus").textContent="PNG exported";
  },"image/png");
 };
 image.onerror=()=>{URL.revokeObjectURL(url);alert("Could not export the quilt as PNG.");};
 image.src=url;
}
function newBlock(){currentBlock=blankBlock("Untitled Block",8,8);selectedPiece=null;selectedLibrary=null;history=[];future=[];syncFields();render();autosave();}
function resetPattern(){if(!currentBlock.source){if(!confirm("Clear this original block and start over?"))return;newBlock();return;}loadPattern(currentBlock.source);}
function changeGrid(){
 const r=Math.max(1,Math.min(24,Number($("gridRows").value)||8)),c=Math.max(1,Math.min(24,Number($("gridCols").value)||8));
 if(r===currentBlock.rows&&c===currentBlock.cols){syncFields();return;}
 const oldRows=currentBlock.rows,oldCols=currentBlock.cols;
 const reflowed=reflowBlockGeometry(currentBlock,oldRows,oldCols,r,c);
 const reflowedIds=new Set(reflowed.map(p=>p.id));
 const clipped=currentBlock.pieces.filter(p=>reflowedIds.has(p.id)&&(r<oldRows||c<oldCols)&&p.points.some(([x,y])=>x*oldCols/c>1+1e-8||y*oldRows/r>1+1e-8)).length;
 const removed=currentBlock.pieces.filter(p=>!reflowedIds.has(p.id)).length;
 if(clipped>0&&!confirm(`Resize from ${oldRows} × ${oldCols} to ${r} × ${c}? Existing pieces will be resized to the new grid spacing. This will clip ${clipped} piece(s)${removed?` and delete ${removed} with no remaining area`:""} from the bottom/right edges. You can undo this change.`)){syncFields();return;}
 snapshot();
 currentBlock.pieces=reflowed;
 currentBlock.rows=r;currentBlock.cols=c;selectedPiece=null;rectangleStart=null;rectangleHover=null;syncFields();render();autosave();
}
function rotate(){snapshot();currentBlock.rotation=((currentBlock.rotation||0)+90)%360;render();autosave();}
function mirror(){snapshot();currentBlock.mirror=!currentBlock.mirror;render();autosave();}
function copySelectedPiece(){
 if(!selectedPiece)return;
 const p=currentBlock.pieces.find(p=>p.id===selectedPiece);if(p)window.__pieceClipboard=clone(p);
}
function offsetPastedPiece(p){
 const copy=clone(p);copy.id=uid();
 let dx=1/currentBlock.cols,dy=1/currentBlock.rows;
 const minX=Math.min(...copy.points.map(v=>v[0])),maxX=Math.max(...copy.points.map(v=>v[0]));
 const minY=Math.min(...copy.points.map(v=>v[1])),maxY=Math.max(...copy.points.map(v=>v[1]));
 if(maxX+dx>1)dx=-Math.min(dx,maxX-1+1/currentBlock.cols);
 if(maxY+dy>1)dy=-Math.min(dy,maxY-1+1/currentBlock.rows);
 copy.points=copy.points.map(([x,y])=>[x+dx,y+dy]);
 return copy;
}
function pasteSelectedPiece(){
 if(!window.__pieceClipboard)return;
 snapshot();const copy=offsetPastedPiece(window.__pieceClipboard);currentBlock.pieces.push(copy);selectedPiece=copy.id;
 $("selectionNote").textContent="Pasted piece selected. Drag it to snap it to the construction grid.";
 render();autosave();
}
function duplicateSelectedPiece(){if(!selectedPiece)return;copySelectedPiece();pasteSelectedPiece();}
function switchWorkspace(mode){
 quiltMode=mode;
 const blockMode=mode==="block";
 $("blockWorkspace").hidden=!blockMode;$("quiltWorkspace").hidden=blockMode;
 $("blockHeaderActions").hidden=!blockMode;$("quiltHeaderActions").hidden=blockMode;
 $("blockNav").classList.toggle("active",blockMode);$("quiltNav").classList.toggle("active",!blockMode);
 $("blockNav").setAttribute("aria-pressed",String(blockMode));$("quiltNav").setAttribute("aria-pressed",String(!blockMode));
 if(!blockMode){renderQuiltLibrary();renderQuiltCategories();renderQuilt();}
}
function bindQuilt(){
 $("blockNav").onclick=()=>switchWorkspace("block");
 $("quiltNav").onclick=()=>switchWorkspace("quilt");
 $("quiltLibrarySearch").oninput=renderQuiltLibrary;
 const updateQuiltSizeWhileTyping=()=>{
  const rows=Number($("quiltRows").value),cols=Number($("quiltCols").value);
  if(Number.isInteger(rows)&&rows>=1&&rows<=20&&Number.isInteger(cols)&&cols>=1&&cols<=20)changeQuiltSize();
 };
 $("quiltRows").oninput=updateQuiltSizeWhileTyping;$("quiltCols").oninput=updateQuiltSizeWhileTyping;
 $("quiltRows").onchange=changeQuiltSize;$("quiltCols").onchange=changeQuiltSize;
 $("quiltFinishedWidth").onchange=()=>updateBlockMeasurementField("finishedSize",$("quiltFinishedWidth").value);
 $("quiltFinishedHeight").onchange=()=>updateBlockMeasurementField("finishedHeight",$("quiltFinishedHeight").value);
 $("quiltSeamAllowance").onchange=()=>updateBlockMeasurementField("seamAllowance",$("quiltSeamAllowance").value);
 $("quiltRotateBtn").onclick=rotateQuiltInstance;$("quiltMirrorBtn").onclick=mirrorQuiltInstance;
 $("quiltInstanceColorPicker").onchange=applyQuiltInstanceColor;
 $("quiltCopyBtn").onclick=copyQuiltInstance;$("quiltPasteBtn").onclick=pasteQuiltInstance;$("quiltDuplicateBtn").onclick=duplicateQuiltInstance;
 $("quiltRemoveBtn").onclick=removeQuiltInstance;$("quiltClearBtn").onclick=clearQuilt;
 $("quiltUndoBtn").onclick=undoQuilt;$("quiltRedoBtn").onclick=redoQuilt;
 $("downloadProjectBtn").onclick=downloadProject;$("openProjectBtn").onclick=()=>$("projectFileInput").click();
 $("projectFileInput").onchange=openProjectFile;$("exportPngBtn").onclick=exportQuiltPng;
 $("importBlockBtn").onclick=()=>$("blockFileInput").click();$("blockFileInput").onchange=importBlockFile;
 $("quiltSvg").addEventListener("pointermove",moveQuiltBlockDrag);
 $("quiltSvg").addEventListener("pointerup",endQuiltBlockDrag);
 $("quiltSvg").addEventListener("pointercancel",endQuiltBlockDrag);
 $("solidBlockColor").oninput=selectSolidColorBlock;
 $("solidBlockHex").onchange=()=>{const color=$("solidBlockHex").value.trim();if(/^#[0-9a-f]{6}$/i.test(color)){$("solidBlockColor").value=color;selectSolidColorBlock();}else $("solidBlockHex").value=$("solidBlockColor").value.toUpperCase();};
 $("applySolidToAllBtn").onclick=applySolidColorToAll;
 ["sashingEnabled","cornerstonesEnabled","borderEnabled"].forEach(id=>$(id).onchange=syncQuiltConstruction);
 ["sashingWidth","sashingColor","cornerstoneWidth","cornerstoneColor","borderWidth","borderColor"].forEach(id=>$(id).onchange=syncQuiltConstruction);
}
function syncQuiltConstruction(event){
 recordQuiltChange();
 quilt.sashing.enabled=$("sashingEnabled").checked;
 quilt.cornerstones.enabled=$("cornerstonesEnabled").checked;
 if(event?.target?.id==="sashingEnabled"&&!quilt.sashing.enabled)quilt.cornerstones.enabled=false;
 else if(quilt.cornerstones.enabled)quilt.sashing.enabled=true;
 $("sashingEnabled").checked=quilt.sashing.enabled;$("cornerstonesEnabled").checked=quilt.cornerstones.enabled;
 quilt.sashing.width=Math.max(0,Math.min(12,Number($("sashingWidth").value)||0));$("sashingWidth").value=quilt.sashing.width;quilt.sashing.color=$("sashingColor").value;
 quilt.cornerstones.width=Math.max(0,Math.min(12,Number($("cornerstoneWidth").value)||0));$("cornerstoneWidth").value=quilt.cornerstones.width;quilt.cornerstones.color=$("cornerstoneColor").value;
 quilt.border.enabled=$("borderEnabled").checked;quilt.border.width=Math.max(0,Math.min(24,Number($("borderWidth").value)||0));$("borderWidth").value=quilt.border.width;quilt.border.color=$("borderColor").value;
 autosave();renderQuilt();
}
function syncQuiltConstructionFields(){
 $("sashingEnabled").checked=quilt.sashing.enabled;$("sashingWidth").value=quilt.sashing.width;$("sashingColor").value=quilt.sashing.color;
 $("cornerstonesEnabled").checked=quilt.cornerstones.enabled;$("cornerstoneWidth").value=quilt.cornerstones.width;$("cornerstoneColor").value=quilt.cornerstones.color;
 $("borderEnabled").checked=quilt.border.enabled;$("borderWidth").value=quilt.border.width;$("borderColor").value=quilt.border.color;
}
function bind(){
 document.querySelectorAll("[data-tool]").forEach(b=>b.onclick=()=>setTool(b.dataset.tool));
 $("rotateBtn").onclick=rotate;$("mirrorBtn").onclick=mirror;$("undoBtn").onclick=undo;$("redoBtn").onclick=redo;
 $("duplicateBtn").onclick=duplicateSelectedPiece;$("pasteBtn").onclick=pasteSelectedPiece;
 $("gridRows").onchange=changeGrid;$("gridCols").onchange=changeGrid;
 $("blockName").onchange=()=>{const name=$("blockName").value.trim()||"Untitled Block";if(name===currentBlock.name)return;snapshot();currentBlock.name=name;render();autosave();};
 $("finishedSize").onchange=()=>updateBlockMeasurementField("finishedSize",$("finishedSize").value);
 $("finishedHeight").onchange=()=>updateBlockMeasurementField("finishedHeight",$("finishedHeight").value);
 $("seamAllowance").onchange=()=>updateBlockMeasurementField("seamAllowance",$("seamAllowance").value);
 $("colorPicker").oninput=()=>{const c=$("colorPicker").value;$("hexInput").value=c.toUpperCase();applyColor(c);};
 $("hexInput").onchange=()=>{const c=$("hexInput").value.trim();if(/^#[0-9a-f]{6}$/i.test(c))applyColor(c);else setColorInput($("colorPicker").value);};
 $("saveBlockBtn").onclick=saveCurrentBlock;$("saveBlockBtn2").onclick=saveCurrentBlock;$("confirmSave").onclick=confirmSave;$("cancelSave").onclick=()=>$("nameModal").classList.remove("show");
 $("overwriteSave").onclick=overwriteExistingSave;$("saveAsNew").onclick=beginSaveAsNew;
 $("nameModal").onclick=e=>{if(e.target===$("nameModal"))$("nameModal").classList.remove("show");};
 $("newBlockBtn").onclick=newBlock;$("clearBlockBtn").onclick=()=>{if(!currentBlock.pieces.length)return;snapshot();currentBlock.pieces=[];selectedPiece=null;render();autosave();};
 $("resetBlockBtn").onclick=resetPattern;$("downloadBlockBtn").onclick=downloadBlock;
 $("librarySearch").oninput=renderLibrary;
 document.addEventListener("keydown",e=>{
  if(e.key==="Escape"&&rectangleStart){rectangleStart=null;rectangleHover=null;const preview=$("blockSvg").querySelector("[data-rectangle-preview]");if(preview)preview.remove();$("selectionNote").textContent="Rectangle drawing cancelled.";e.preventDefault();render();return;}
  const tag=e.target.tagName;if(["INPUT","TEXTAREA","SELECT"].includes(tag))return;
  const mod=e.ctrlKey||e.metaKey;if(!mod)return;
  if(e.key.toLowerCase()==="z"){e.preventDefault();if(quiltMode==="quilt"){if(e.shiftKey)redoQuilt();else undoQuilt();}else if(e.shiftKey)redo();else undo();}
  else if(e.key.toLowerCase()==="y"){e.preventDefault();if(quiltMode==="quilt")redoQuilt();else redo();}
  else if(e.key.toLowerCase()==="c"&&quiltMode==="quilt"&&selectedQuiltInstance()){e.preventDefault();copyQuiltInstance();}
  else if(e.key.toLowerCase()==="v"&&quiltMode==="quilt"&&quiltClipboard){e.preventDefault();pasteQuiltInstance();}
  else if(e.key.toLowerCase()==="c"&&selectedPiece){e.preventDefault();copySelectedPiece();}
  else if(e.key.toLowerCase()==="v"&&window.__pieceClipboard){e.preventDefault();pasteSelectedPiece();}
 });
}
function probeBrowserStorage(){
 try{
  const key="quiltPlanner.storageTest";
  localStorage.setItem(key,"1");
  localStorage.removeItem(key);
  return true;
 }catch{
  $("saveStatus").textContent="Browser storage unavailable";
  return false;
 }
}
function auditBuiltInBlocks(){
 return patterns.map(block=>{
  try{validateBlockGeometry(block,`built-in block ${block.name}`);return {name:block.name,valid:true};}
  catch(error){return {name:block.name,valid:false,error:error.message};}
 });
}
window.QuiltPlannerAPI=Object.freeze({
 parseInches,
 formatInches,
 calculateQuiltMeasurements,
 reflowBlockGeometry,
 validateBlockDefinition,
 validateProjectData,
 auditBuiltInBlocks,
 clipPolygonToBounds,
 polygonArea
});
function init(){
 probeBrowserStorage();
 recent=getRecent();currentBlock=loadSaved();if(!currentBlock.rows)currentBlock=blankBlock("Untitled Block",8,8);
 if(!currentBlock.finishedHeight)currentBlock.finishedHeight=currentBlock.finishedSize||"12";
 try{const storedQuilt=JSON.parse(localStorage.getItem(STORE_KEY)||"{}").quilt;if(storedQuilt&&storedQuilt.rows&&storedQuilt.cols){const saved={...storedQuilt};delete saved.fill;const normalized=blankQuilt();quilt={...normalized,...saved,positions:Array(saved.rows*saved.cols).fill(null),sashing:{...normalized.sashing,...saved.sashing},cornerstones:{...normalized.cornerstones,...saved.cornerstones},border:{...normalized.border,...saved.border}};(saved.positions||[]).slice(0,quilt.positions.length).forEach((v,i)=>quilt.positions[i]=v);}}catch{}
 quiltSelectedDefinition=solidColorBlock($("solidBlockColor").value);
 syncFields();renderCategories();bind();bindQuilt();syncQuiltConstructionFields();renderQuiltCategories();renderQuiltLibrary();renderQuilt();render();setColorInput(currentBlock.pieces[0]?.fill||COLORS[0]);updateHistoryButtons();
}
init();
})();
