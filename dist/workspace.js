(() => {
  const w=document.getElementById('workspace');
  const tree=document.getElementById('treeSplitter'), divider=document.getElementById('editorSplitter');
  const editor=document.querySelector('.editor'), side=document.querySelector('.sidebar');
  const maxWidth=()=>w.getBoundingClientRect().width;
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const width=()=>side.getBoundingClientRect().width;
  function changeTree(x){let value=clamp(x,135,Math.min(320,maxWidth()-610));w.style.setProperty('--tree-width',value+'px');tree.setAttribute('aria-valuenow',Math.round(value))}
  function changeEditor(x){let value=clamp(x,300,maxWidth()-width()-300-12);w.style.setProperty('--editor-width',value+'px');divider.setAttribute('aria-valuenow',Math.round(value))}
  function setup(handle,getX,change){
    handle.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();handle.setPointerCapture(e.pointerId);w.classList.add('resizing');const move=ev=>change(getX(ev));const end=()=>{w.classList.remove('resizing');handle.removeEventListener('pointermove',move);handle.removeEventListener('pointerup',end);handle.removeEventListener('pointercancel',end)};handle.addEventListener('pointermove',move);handle.addEventListener('pointerup',end);handle.addEventListener('pointercancel',end)});
    handle.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();let current=handle===tree?width():editor.getBoundingClientRect().width;change(current+(e.key==='ArrowLeft'?-18:18))});
  }
  setup(tree,e=>e.clientX-w.getBoundingClientRect().left,changeTree);
  setup(divider,e=>e.clientX-editor.getBoundingClientRect().left,changeEditor);
  window.addEventListener('resize',()=>{if(innerWidth<801||maxWidth()<765){w.style.removeProperty('--tree-width');w.style.removeProperty('--editor-width')}else if(w.style.getPropertyValue('--tree-width')||w.style.getPropertyValue('--editor-width')){changeTree(width());changeEditor(editor.getBoundingClientRect().width)}});
  const sidebarToggle=document.getElementById('sidebarToggle');
  let collapsed=false;
  function setSidebar(value){collapsed=value;w.classList.toggle('sidebar-collapsed',value);sidebarToggle.setAttribute('aria-expanded',String(!value));sidebarToggle.setAttribute('aria-label',value?'展开文件侧栏':'折叠文件侧栏');try{localStorage.setItem('cau-write-sidebar-collapsed',String(value))}catch{}}
  try{collapsed=localStorage.getItem('cau-write-sidebar-collapsed')==='true'}catch{}
  setSidebar(collapsed);sidebarToggle.onclick=()=>setSidebar(!collapsed);
  let zoom=100;
  const value=document.getElementById('zoomValue');
  const preview=document.querySelector('.preview-scroll');
  function setZoom(n){zoom=clamp(n,65,175);preview.style.setProperty('--preview-scale',zoom/100);value.textContent=zoom===100?'适合宽度':zoom+'%'}
  document.getElementById('zoomOut').onclick=()=>setZoom(zoom-15);
  document.getElementById('zoomIn').onclick=()=>setZoom(zoom+15);
})();
