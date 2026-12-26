// Screen-only A4 pagination. Print uses the browser's native page breaking.
(() => {
 const flow=document.getElementById("bodyPaper"), source=document.getElementById("bodyContent"), host=document.getElementById("screenPages"), scroller=document.getElementById("previewScroll");
 let job=0,lastWidth=0;
 const schedule=()=>{cancelAnimationFrame(job);job=requestAnimationFrame(paginate)};
 new MutationObserver(schedule).observe(source,{childList:true,subtree:true,characterData:true});new MutationObserver(schedule).observe(flow,{attributes:true,attributeFilter:["style"]});
 new ResizeObserver(()=>{const w=scroller.clientWidth;if(w!==lastWidth){lastWidth=w;schedule()}}).observe(scroller);
 new MutationObserver(schedule).observe(scroller,{attributes:true,attributeFilter:["style"]});
 document.fonts?.ready?.then(schedule);document.fonts?.addEventListener?.("loadingdone",schedule);
 function paginate(){
 if(!scroller.clientWidth)return;
 const frag=document.createDocumentFragment();host.replaceChildren();
 let page,body,number=0;
 function next(){page=document.createElement("article");page.className="paper body-page";page.style.cssText=flow.style.cssText;body=document.createElement("div");body.className="body-content page-flow";const foot=document.createElement("div");foot.className="page-number";foot.textContent=String(++number);page.append(body,foot);host.append(page);}
 function over(){return body.scrollHeight>body.clientHeight+2;}
 function put(el){body.append(el);if(!over())return;
 el.remove();if(body.children.length)next();body.append(el);if(!over())return;
 // Extremely long paragraphs may be split into successive pages without losing text.
 if(el.tagName==="P"&&el.textContent.length>1){const remaining=el.textContent;el.remove();let index=0;
 while(index<remaining.length){let lo=1,hi=remaining.length-index,best=0,probe=el.cloneNode(false);body.append(probe);while(lo<=hi){const mid=(lo+hi)>>1;probe.textContent=remaining.slice(index,index+mid);if(!over()){best=mid;lo=mid+1}else hi=mid-1}if(best===0){probe.remove();if(body.children.length){next();continue}best=1;body.append(probe)}probe.textContent=remaining.slice(index,index+best);index+=best;if(index<remaining.length)next();}
 }else {body.style.overflow="visible";}
 }
 next();const elements=[...source.children];for(const original of elements){if(original.classList.contains("page-break")){if(body.children.length)next();continue}const el=original.cloneNode(true);put(el)}
 }
 schedule();
})();
