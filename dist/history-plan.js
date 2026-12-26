(() => {
const $=id=>document.getElementById(id), W=window.CAUWorkspace;
const input=$("mainInput"), marker=$("paragraphMarker"), shell=$("sourceShell");
let planOpen=false, selectedParagraph=-1, selectedNode=null, selectedSection=null, frame=0;
function paragraphs(text){
 const arr=[];let start=0;
 for(const m of text.matchAll(/\n[ \t\r\u3000]*\n+/g)){const seg=text.slice(start,m.index);if(seg.trim())arr.push({start,end:m.index,text:seg});start=m.index+m[0].length;}
 if(text.slice(start).trim())arr.push({start,end:text.length,text:text.slice(start)});return arr;
}
const {readBulletPlan,parseDocumentPlan,locatePlanNode}=window.CAUPlanParser;
function updateMarker(autoScroll=false){
 cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{
  if(selectedParagraph<0||!input.getBoundingClientRect().width){marker.hidden=true;return}
  const p=paragraphs(input.value)[selectedParagraph];if(!p){marker.hidden=true;return}
  const computed=getComputedStyle(input),mirror=document.createElement("div");
  Object.assign(mirror.style,{position:"absolute",visibility:"hidden",pointerEvents:"none",left:"0",top:"0",whiteSpace:"pre-wrap",overflowWrap:"break-word",boxSizing:"border-box",width:input.clientWidth+"px",fontFamily:computed.fontFamily,fontSize:computed.fontSize,fontWeight:computed.fontWeight,lineHeight:computed.lineHeight,letterSpacing:computed.letterSpacing,padding:computed.padding,border:computed.border,margin:"0",direction:computed.direction});
  mirror.append(document.createTextNode(input.value.slice(0,p.start)));let span=document.createElement("span");span.textContent=input.value.slice(p.start,p.end)||" ";mirror.append(span);shell.append(mirror);
  const rectangles=[...span.getClientRects()],base=mirror.getBoundingClientRect(),height=parseFloat(computed.lineHeight)||24;
  if(!rectangles.length){mirror.remove();marker.hidden=true;return}
  const y=Math.min(...rectangles.map(r=>r.top))-base.top, bottom=Math.max(...rectangles.map(r=>r.bottom))-base.top;
  mirror.remove();if(autoScroll)input.scrollTop=Math.max(0,y-height*1.5);
  marker.style.top=(Math.max(0,y-input.scrollTop-3))+"px";marker.style.height=Math.max(height,bottom-y+6)+"px";
  if(y+bottom-y<input.scrollTop||y-input.scrollTop>input.clientHeight){marker.hidden=true;return}
  marker.hidden=false;
 });
}
function jump(node,sectionIndex){
 W.ensureMain();if(Number.isInteger(sectionIndex)&&W.sections()[sectionIndex]!==W.initialSection())W.selectSection(sectionIndex);const parts=paragraphs(input.value),target=locatePlanNode(parts,node),n=target.paragraph;selectedParagraph=n;selectedNode=node.path;selectedSection=W.initialSection();const p=parts[n];
 input.focus({preventScroll:true});
 if(!p){input.setSelectionRange(input.value.length,input.value.length);input.scrollTop=input.scrollHeight;marker.hidden=true;W.notify("第 "+(n+1)+" 段尚未写作，光标已定位本部分末尾。");}
 else{const offset=target.offset??p.start;input.setSelectionRange(offset,offset);updateMarker(true);}
 renderTree();
}
function renderTree(){
 const current=W.initialSection(),tree=$("planTree");tree.replaceChildren();
 const sections=W.sections();
 function list(nodes,part,idx,level=0){const ul=document.createElement("ul");ul.className="map-list depth-"+level;const body=paragraphs(part.body||"");
 for(const node of nodes){const li=document.createElement("li"),btn=document.createElement("button");btn.type="button";btn.className="map-node"+(part===current&&selectedNode===node.path?" mapped-selected":"");btn.onclick=()=>jump(node,idx);btn.setAttribute("aria-pressed",String(part===current&&selectedNode===node.path));btn.title="定位第 "+(node.paragraph+1)+" 段"+(level?"中的此要点":"");
 if(level===0){const label=document.createElement("span");label.className="map-index";label.textContent="第 "+(node.paragraph+1)+" 段";btn.append(label)}
 const word=document.createElement("span");word.textContent=node.title;btn.append(word);
 if(level===0){const status=document.createElement("small");status.textContent=body[node.paragraph]?"有正文":"暂无正文";status.className=body[node.paragraph]?"map-written":"map-pending";btn.append(status)}
 li.append(btn);if(node.children.length)li.append(list(node.children,part,idx,level+1));ul.append(li)}
 return ul}
 sections.forEach((part,i)=>{const roots=readBulletPlan(part.plan||"");if(!roots.length&&part!==current)return;const root=document.createElement("button");root.type="button";root.className="map-root"+(part===current?" current-map-root":"");root.textContent=part.title||"本部分正文";root.onclick=()=>{W.ensureMain();W.selectSection(i)};tree.append(root);
 if(roots.length)tree.append(list(roots,part,i));else{const empty=document.createElement("p");empty.className="plan-empty";empty.textContent="粘贴分级要点后生成可点击的段落树。";tree.append(empty)}
 });
}
function showPlan(on){
 planOpen=on;$("planPane").hidden=!on;$("previewScroll").hidden=on;$("pdfViewActions").hidden=on;
 $("planMode").classList.toggle("active",on);$("pdfMode").classList.toggle("active",!on);
 $("planMode").setAttribute("aria-pressed",String(on));$("pdfMode").setAttribute("aria-pressed",String(!on));
 if(on){W.ensureMain();sectionChanged();}
 else marker.hidden=true;
}
function sectionChanged(){
 const current=W.initialSection();if(selectedSection!==current){selectedParagraph=-1;selectedNode=null;selectedSection=current;marker.hidden=true}
 if(!planOpen)return;
 $("planSectionName").textContent=(current.title||"本部分")+" · 思维导图";if($("planInput").value!==(current.plan||""))$("planInput").value=current.plan||"";$("planApplyWhole").hidden=true;renderTree();
}
function bodyChanged(){if(planOpen){renderTree();updateMarker()}}
$("planMobileBack").onclick=()=>document.querySelector(".workspace").classList.remove("show-preview");$("planMode").onclick=()=>showPlan(true);$("pdfMode").onclick=()=>showPlan(false);function applyImported(t){
 const groups=parseDocumentPlan(t);
 if(groups.length){W.importDocumentPlan(groups);sectionChanged();return}
 if($("planInput").value.trim()&&!confirm("用导入内容替换当前部分的导图要点吗？"))return;
 $("planInput").value=t;selectedNode=null;selectedParagraph=-1;marker.hidden=true;W.plan(t);renderTree();
}
$("planInput").oninput=()=>{const t=$("planInput").value,groups=parseDocumentPlan(t);$("planApplyWhole").hidden=!groups.length;if(groups.length)return;W.plan(t);renderTree()};
$("planApplyWhole").onclick=()=>{const t=$("planInput").value;if(parseDocumentPlan(t).length)applyImported(t)};
$("planInput").addEventListener("paste",e=>{const t=e.clipboardData?.getData("text/plain")||"";if(parseDocumentPlan(t).length){e.preventDefault();applyImported(t)}});
$("planInput").addEventListener("keydown",e=>{if(e.key==="Tab"){e.preventDefault();const a=e.currentTarget;a.setRangeText("  ",a.selectionStart,a.selectionEnd,"end");a.dispatchEvent(new Event("input",{bubbles:true}))}});
$("planImport").onclick=()=>$("planFile").click();
$("planFile").onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const id=W.projectId(),t=await f.text();if(id===W.projectId())applyImported(t);}catch{W.notify("文件无法读取，请尝试 UTF-8 文本。")}finally{e.target.value=""}};
$("planFromBody").onclick=()=>{const p=paragraphs(input.value);if(!p.length){W.notify("当前部分还没有正文。");return}if($("planInput").value.trim()&&!confirm("从正文重建段落索引会替换当前导图，继续吗？"))return;$("planInput").value=p.map(x=>"- "+x.text.trim().replace(/\s+/g," ").slice(0,45)+(x.text.length>45?"…":"")).join("\n");$("planInput").dispatchEvent(new Event("input",{bubbles:true}))};
input.addEventListener("scroll",()=>{if(planOpen)updateMarker()});new ResizeObserver(()=>{if(planOpen)updateMarker()}).observe(shell);
window.CAUHistoryPlan={sectionChanged,bodyChanged};
const tokenize=t=>Array.from(String(t).matchAll(/\p{Script=Han}|[A-Za-z0-9_]+|\s+|./gu),x=>x[0]);
function changes(a,b){
 let x=tokenize(a),y=tokenize(b),p=0,s=0;
 while(p<Math.min(x.length,y.length)&&x[p]===y[p])p++;
 while(s<Math.min(x.length,y.length)-p&&x[x.length-1-s]===y[y.length-1-s])s++;
 const before=x.slice(0,p).join(""),after=s?x.slice(x.length-s).join(""):"",u=x.slice(p,x.length-s),v=y.slice(p,y.length-s),out=[];
 function push(kind,t){if(!t)return;if(out.at(-1)?.kind===kind)out.at(-1).text+=t;else out.push({kind,text:t})}
 push("same",before);
 if(u.length*v.length>1800000){push("old",u.join(""));push("new",v.join(""))}
 else {const rows=u.length+1,cols=v.length+1,dp=new Uint32Array(rows*cols);for(let i=u.length-1;i>=0;i--)for(let j=v.length-1;j>=0;j--)dp[i*cols+j]=u[i]===v[j]?dp[(i+1)*cols+j+1]+1:Math.max(dp[(i+1)*cols+j],dp[i*cols+j+1]);let i=0,j=0;while(i<u.length||j<v.length){if(i<u.length&&j<v.length&&u[i]===v[j]){push("same",u[i]);i++;j++}else if(i<u.length&&(j===v.length||dp[(i+1)*cols+j]>=dp[i*cols+j+1]))push("old",u[i++]);else push("new",v[j++]);}}
 push("same",after);return out;
}
function formatVersion(v){return new Intl.DateTimeFormat("zh-CN",{timeZone:"Asia/Shanghai",month:"short",day:"numeric",hour:"2-digit",minute:"2-digit",second:"2-digit"}).format(new Date(v.at))+" · "+(v.label||"已保存版本")}
let versions=[],pastedOriginal=null,compareProject=null;
function renderComparison(){
 const old=$("compareVersion").value==="paste"?(pastedOriginal||""):(versions[Number($("compareVersion").value)]?.text??""),now=W.text(),diff=changes(old,now),left=$("compareBefore"),right=$("compareAfter");
 left.replaceChildren();right.replaceChildren();let c=0;
 for(const part of diff){if(part.kind==="same"){left.append(document.createTextNode(part.text));right.append(document.createTextNode(part.text));}
 else{const mark=document.createElement("mark");mark.className=part.kind==="old"?"removed-text":"added-text";mark.textContent=part.text;(part.kind==="old"?left:right).append(mark);c++}}
 if(!old.trim())left.append(document.createTextNode("（此版本尚无正文）"));
 if(!now.trim())right.append(document.createTextNode("（当前版本尚无正文）"));
 $("compareStatus").textContent=c?"存在修改":"与所选版本相同";
}
function openCompare(){
 if(compareProject!==W.projectId()){compareProject=W.projectId();pastedOriginal=null;$("pasteOriginalText").value="";$("pasteOriginalPanel").hidden=true;}versions=W.history();const now=W.text();if(!versions.length){W.snapshot();versions=W.history()}
 const sel=$("compareVersion");sel.replaceChildren();versions.forEach((v,i)=>{const o=document.createElement("option");o.value=String(i);o.textContent=formatVersion(v);sel.append(o)});if(pastedOriginal!==null){const p=document.createElement("option");p.value="paste";p.textContent="已粘贴的原稿";sel.append(p)}let i=versions.length-1;while(i>0&&versions[i].text===now)i--;sel.value=String(Math.max(0,i));renderComparison();if(!$("compareDialog").open)$("compareDialog").showModal();
}
$("pasteOriginalBtn").onclick=()=>$("pasteOriginalPanel").hidden=!$("pasteOriginalPanel").hidden;
 $("pasteOriginalApply").onclick=()=>{pastedOriginal=$("pasteOriginalText").value;openCompare();$("compareVersion").value="paste";$("pasteOriginalPanel").hidden=true;renderComparison();};
 $("compareBtn").onclick=openCompare;$("compareClose").onclick=()=>$("compareDialog").close();$("compareVersion").onchange=renderComparison;$("compareBaseline").onclick=()=>{if(W.snapshot())openCompare();};
})();
