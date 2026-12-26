(()=>{
function readBulletPlan(text){
 const roots=[],stack=[];let paragraph=-1;
 for(const raw of String(text).split(/\r?\n/)){
  if(!raw.trim())continue;
  const expanded=raw.replace(/\t/g,"  ").replace(/\u3000/g,"  ");
  const indent=(expanded.match(/^ */)||[""])[0].length;
  const value=expanded.trim().replace(/^(?:[-*+•・]|\d+[.)、．])\s*/,"");
  if(!value.trim())continue;
  if(!roots.length&&!stack.length&&/^(?:#{1,3}\s+)?(?:[一二三四五六七八九十百零〇两]+[、．.]\s*\S|第[一二三四五六七八九十百零〇两\d]+部分[：:、.\s]*\S)/.test(expanded.trim())&&!/^[-*+•・]/.test(expanded.trim()))continue;
  while(stack.length&&stack.at(-1).indent>=indent)stack.pop();
  const parent=stack.at(-1);if(!parent)paragraph++;
  const path=parent?parent.path+"."+parent.children.length:String(roots.length);
  const node={title:value,indent,path,paragraph:parent?parent.paragraph:paragraph,children:[]};
  if(parent)parent.children.push(node);else roots.push(node);stack.push(node);
 }
 return roots;
}
function sectionKey(text){
 return String(text||"").trim().replace(/^#{1,6}\s+/,"").replace(/^(?:[一二三四五六七八九十百零〇两]+|\d+)[、．.]\s*/,"").replace(/^第[一二三四五六七八九十百零〇两\d]+部分[：:、.\s]*/,"").replace(/\s+/g,"").trim().toLowerCase();
}
function parseDocumentPlan(text){
 const groups=[];let current=null,preamble=[];
 for(const raw of String(text||"").replace(/^\uFEFF/,"").split(/\r?\n/)){
  const title=raw.trim().replace(/^#{1,6}\s+/,"");
  const heading=/^(?:#{1,3}\s+)?(?:[一二三四五六七八九十百零〇两]+[、．.]\s*\S|\d+[、．]\s*\S|第[一二三四五六七八九十百零〇两\d]+部分[：:、.\s]*\S|引言$|前言$|导言$|结论$|结语$)/.test(raw)&&!/^\s/.test(raw);
  if(heading){current={title,lines:[]};groups.push(current)}
  else if(current)current.lines.push(raw);else preamble.push(raw);
 }
 if(!groups.length||preamble.some(x=>x.trim()&&!/^\s*#/.test(x)))return [];
 // Imported document headers are chapter labels; they are never paragraphs.
 return groups.map(g=>({title:g.title,plan:g.lines.join("\n").trimEnd()})).filter(g=>g.title&&g.plan.trim());
}

function locatePlanNode(paragraphs,node){
 const fallback=paragraphs[node.paragraph];
 if(!node.path.includes("."))return {paragraph:node.paragraph,offset:fallback?.start,exact:false};
 const phrase=String(node.title||"").trim().replace(/\s*[（(](?:已完成|待完成|已撰写[，,、]待确认|待研究[、，,]撰写)[）)]\s*$/,"").replace(/[。；;]+$/,"");
 if(!phrase)return {paragraph:node.paragraph,offset:fallback?.start,exact:false};
 const inside=fallback?.text.indexOf(phrase)??-1;
 if(inside>=0)return {paragraph:node.paragraph,offset:fallback.start+inside,exact:true};
 const hits=paragraphs.flatMap((p,i)=>{const at=p.text.indexOf(phrase);return at>=0&&p.text.indexOf(phrase,at+phrase.length)<0?[{paragraph:i,offset:p.start+at,exact:true}]:[]});
 return hits.length===1?hits[0]:{paragraph:node.paragraph,offset:fallback?.start,exact:false};
}
const api={readBulletPlan,parseDocumentPlan,sectionKey,locatePlanNode};if(typeof module!=="undefined")module.exports=api;else window.CAUPlanParser=api;
})();
