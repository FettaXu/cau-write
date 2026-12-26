/* CAU Write: shared safe Markdown subset and native OOXML export. */
(function(g){
 const FONT={title:"隶书",body:"宋体",latin:"Times New Roman"};
 const escape=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[c]));
 const unescape=s=>s.replace(/&(?:amp|lt|gt|quot|apos);/g,v=>({"&amp;":"&","&lt;":"<","&gt;":">","&quot;":'"',"&apos;":"'"}[v]));
 const safeSize=(x,def,min,max)=>Number.isFinite(+x)&&+x>=min&&+x<=max?+x:def;
 function tokenize(s){const out=[];const rx=/\*\*([^*]+)\*\*|\*([^*]+)\*|`([^`]+)`/g;let at=0,m;while((m=rx.exec(s))){if(m.index>at)out.push({t:s.slice(at,m.index)});out.push({t:m[1]??m[2]??m[3],bold:!!m[1],italic:!!m[2],code:!!m[3]});at=rx.lastIndex}if(at<s.length)out.push({t:s.slice(at)});return out.length?out:[{t:s}];}
 function parse(s){const rows=String(s??"").replace(/\r/g,"").split("\n");let out=[];for(let i=0;i<rows.length;i++){let t=rows[i].trim();if(!t)continue;
  if(t==="---"||t==="\\newpage"){out.push({type:"break"});continue}
  if(t.includes("|")&&i+1<rows.length&&/^\s*\|?\s*:?-{2,}/.test(rows[i+1])){const cells=x=>x.trim().replace(/^\||\|$/g,"").split("|").map(y=>y.trim());let table=[cells(t)];i+=2;while(i<rows.length&&rows[i].includes("|")&&rows[i].trim()){table.push(cells(rows[i]));i++}i--;out.push({type:"table",rows:table});continue}
  const h=t.match(/^(#{1,3})\s+(.+)$/);if(h){out.push({type:"h"+h[1].length,t:h[2]});continue}
  const l=t.match(/^[-*]\s+(.+)$/);if(l){out.push({type:"list",t:l[1]});continue}
  const n=t.match(/^\d+\.\s+(.+)$/);if(n){out.push({type:"list",t:t,ordered:true});continue}
  out.push({type:"p",t});
 }return out;}
 function format(d){return {...FONT,titlePt:safeSize(d.format?.titlePt,22,12,36),bodyPt:safeSize(d.format?.bodyPt,12,8,20),h1Pt:safeSize(d.format?.h1Pt,16,10,26),h2Pt:safeSize(d.format?.h2Pt,14,10,24),h3Pt:safeSize(d.format?.h3Pt,12,10,20),refsPt:safeSize(d.format?.refsPt,10.5,8,18),line:safeSize(d.format?.line,20,12,36),left:safeSize(d.format?.left,20,10,40),right:safeSize(d.format?.right,20,10,40),top:safeSize(d.format?.top,20,10,40),bottom:safeSize(d.format?.bottom,20,10,40),body:d.format?.bodyFont||FONT.body,title:d.format?.titleFont||FONT.title,latin:d.format?.latinFont==="宋体"?"宋体":FONT.latin};}
 function blocks(d){const b=[];if(d.title.trim())b.push({type:"title",t:d.title.trim()});if(d.abstract.trim())b.push({type:"abstract",t:"摘要："+d.abstract.trim()});if(d.keywords.trim())b.push({type:"abstract",t:"关键词："+d.keywords.trim()});b.push(...parse(d.main));if(d.refs.trim()){b.push({type:"refhead",t:"参考文献"});for(const line of d.refs.split("\n").filter(x=>x.trim()))b.push({type:"ref",t:line.trim()});}return b;}
 function styleFor(b,f){let n=b.type;return {size:n==="title"?f.titlePt:n==="h1"?f.h1Pt:n==="h2"?f.h2Pt:n==="h3"?f.h3Pt:n==="refhead"?f.h1Pt:n==="ref"||n==="table"?f.refsPt:f.bodyPt,cn:n==="title"?f.title:f.body,latin:f.latin,bold:/^(title|h[123]|refhead)$/.test(n),align:n==="title"?"center":"left",indent:n==="p"?2:0,after:n==="title"?180:n.startsWith("h")||n==="refhead"?120:0,before:n.startsWith("h")||n==="refhead"?120:0};}
 function renderInline(s){return tokenize(s).map(x=>x.bold?"<strong>"+escape(x.t)+"</strong>":x.italic?"<em>"+escape(x.t)+"</em>":x.code?"<code>"+escape(x.t)+"</code>":escape(x.t)).join("");}
 function renderBodyHtml(d){const f=format(d);return blocks(d).map(b=>{if(b.type==="break")return '<div class="page-break" aria-label="分页"></div>';if(b.type==="table")return '<table class="academic-table">'+b.rows.map((row,i)=>'<tr>'+row.map(c=>'<'+(i?"td":"th")+'>'+renderInline(c)+'</'+(i?"td":"th")+'>').join("")+'</tr>').join("")+'</table>';const st=styleFor(b,f);return '<p class="doc-'+b.type+'" style="--pts:'+st.size+';--indent:'+st.indent+';--space-before:'+st.before+';--space-after:'+st.after+';--weight:'+(st.bold?700:400)+';--align:'+st.align+'">'+(b.type==="list"&&!b.ordered?"• ":"")+renderInline(b.t)+'</p>';}).join("");}
 function wrun(tok,st){const p='<w:rPr><w:rFonts w:ascii="'+escape(st.latin||FONT.latin)+'" w:hAnsi="'+escape(st.latin||FONT.latin)+'" w:eastAsia="'+escape(st.cn)+'"/><w:sz w:val="'+Math.round(st.size*2)+'"/><w:szCs w:val="'+Math.round(st.size*2)+'"/>'+(st.bold||tok.bold?'<w:b/><w:bCs/>':'')+(tok.italic?'<w:i/>':'')+'</w:rPr>';return '<w:r>'+p+'<w:t xml:space="preserve">'+escape(tok.t)+'</w:t></w:r>';}
 function paragraph(text,b,f){const st=styleFor(b,f);const outline=b.type.match(/^h([123])$/);let ppr='<w:pPr><w:jc w:val="'+st.align+'"/><w:spacing w:before="'+st.before+'" w:after="'+st.after+'" w:line="'+Math.round((b.type==="title"?Math.max(f.line,st.size+5):f.line)*20)+'" w:lineRule="exact"/><w:ind w:firstLine="'+Math.round(st.indent*st.size*20)+'"/><w:snapToGrid w:val="0"/>'+(outline?'<w:outlineLvl w:val="'+(+outline[1]-1)+'"/><w:keepNext/>':'')+'</w:pPr>';
 return '<w:p>'+ppr+tokenize(text).map(t=>wrun(t,st)).join("")+'</w:p>';}
 function nativeTable(rows,f){let count=Math.max(...rows.map(r=>r.length));let w=Math.floor((210-f.left-f.right)*56.6929/count);return '<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/><w:tblBorders><w:top w:val="single" w:sz="8" w:color="000000"/><w:bottom w:val="single" w:sz="8" w:color="000000"/><w:insideH w:val="nil"/><w:insideV w:val="nil"/></w:tblBorders></w:tblPr><w:tblGrid>'+Array(count).fill('<w:gridCol w:w="'+w+'"/>').join("")+'</w:tblGrid>'+rows.map((r,i)=>'<w:tr>'+Array.from({length:count},(_,j)=>'<w:tc><w:tcPr><w:tcW w:w="'+w+'" w:type="dxa"/>'+(i===0?'<w:tcBorders><w:bottom w:val="single" w:sz="4"/></w:tcBorders>':'')+'</w:tcPr>'+paragraph(r[j]||"",{type:"table"},f)+'</w:tc>').join("")+'</w:tr>').join("")+'</w:tbl>';}
 const pageBreak='<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
 function bodyXml(d){const f=format(d);return blocks(d).map(b=>b.type==="break"?pageBreak:b.type==="table"?nativeTable(b.rows,f):paragraph(b.type==="list"&&!b.ordered?"• "+b.t:b.t,b,f)).join("");}
 const textRx=/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g;
 function getText(xml){return Array.from(xml.matchAll(textRx)).map(m=>unescape(m[1])).join("");}
 function replaceTexts(xml,pattern,value,isTerm){let all=Array.from(xml.matchAll(textRx));if(!all.length)return xml;let index=isTerm?0:all.length-1;let idx=0;return xml.replace(textRx,(a,b)=>{let n=idx++;if(isTerm){return n===0?'<w:t xml:space="preserve">'+escape(value)+'</w:t>':'<w:t></w:t>';}if(n===index)return '<w:t xml:space="preserve">'+escape(value?value+" ".repeat(Math.max(2,15-[...value].length)):b)+'</w:t>';return a;});}
 function buildDocXml(template,d,footerRid=null){const m=template.match(/<w:body>([\s\S]*?)<\/w:body>/);if(!m)throw Error("封面模板结构不可读取");const nodes=Array.from(m[1].matchAll(/<w:tbl(?:\s[^>]*)?>[\s\S]*?<\/w:tbl>|<w:p(?:\s[^>]*)?>[\s\S]*?<\/w:p>|<w:sectPr(?:\s[^>]*)?>[\s\S]*?<\/w:sectPr>/g)).map(x=>x[0]);const f=format(d), cover=[],rule=[];let inRules=false,coverDone=false;
 const fields={"课程名称：":d.course,"任课教师：":d.teacher,"班级：":d.className,"学号：":d.studentId,"姓名：":d.name,"联系方式：":d.phone,"论文题目：":d.title};
 for(let node of nodes){if(node.startsWith("<w:sectPr"))continue;let t=getText(node),norm=t.replace(/[\s\u3000]/g,"");if(norm.includes("参考排版设置（非官方）")){inRules=true;continue;}if(inRules){if(t.trim())rule.push(t.trim());continue}if(coverDone)continue;if(norm.startsWith("（")&&norm.includes("学年")&&norm.includes("学期"))node=replaceTexts(node,null,"（"+d.term+"）",true);
 for(const [key,v] of Object.entries(fields))if(norm.startsWith(key)){node=replaceTexts(node,key,String(v||""),false);break;}
 cover.push(node);if((d.template==="paper"&&norm.startsWith("姓名："))||(d.template!=="paper"&&norm.startsWith("联系方式：")))coverDone=true;
 }
 let oldSect=nodes.filter(n=>n.startsWith("<w:sectPr")).at(-1)||'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/></w:sectPr>';
 const mm=x=>Math.round(x*56.692913),newSect='<w:sectPr>'+(footerRid?'<w:footerReference w:type="default" r:id="'+escape(footerRid)+'"/>':'')+'<w:type w:val="nextPage"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:left="'+mm(f.left)+'" w:right="'+mm(f.right)+'" w:top="'+mm(f.top)+'" w:bottom="'+mm(f.bottom)+'" w:header="0" w:footer="567" w:gutter="0"/><w:pgNumType w:fmt="decimal" w:start="1"/></w:sectPr>';
 let contents="";
 if(d.includeCover!==false){if(!coverDone)throw Error("未找到封面字段结束位置");contents=cover.join("")+'<w:p><w:pPr>'+oldSect+'</w:pPr></w:p>';if(d.includeRules){contents+=paragraph("参考排版设置（非官方）",{type:"h1"},f)+rule.map(t=>paragraph(t,{type:"p"},f)).join("")+'<w:p><w:pPr>'+oldSect+'</w:pPr></w:p>';}}
 contents+=bodyXml(d)+newSect;return template.replace(m[0],"<w:body>"+contents+"</w:body>");
 }
 async function addPageNumbers(zip){
 const rp="word/_rels/document.xml.rels",ct="[Content_Types].xml";
 let rel=await zip.file(rp).async("string"),types=await zip.file(ct).async("string");
 let n=1;while(rel.includes('Id="rId'+n+'"'))n++;const id="rId"+n;
 const file="footer-cau-page.xml",part="word/"+file;
 rel=rel.replace("</Relationships>",'<Relationship Id="'+id+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="'+file+'"/></Relationships>');
 types=types.replace("</Types>",'<Override PartName="/'+part+'" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/></Types>');
 const footer='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:p><w:pPr><w:jc w:val="center"/><w:spacing w:before="0" w:after="0"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:eastAsia="宋体"/><w:sz w:val="21"/></w:rPr><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:eastAsia="宋体"/><w:sz w:val="21"/></w:rPr><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p></w:ftr>';
 zip.file(rp,rel);zip.file(ct,types);zip.file(part,footer);return id;
 }
 function wordCount(text){
 // One Han character or one non-Han word/number; punctuation and whitespace are not counted.
 const value=String(text??"");
 return [...value.matchAll(/\p{Script=Han}|(?:[^\p{Script=Han}\P{L}]|\p{N})+(?:[.'’‐-](?:[^\p{Script=Han}\P{L}]|\p{N})+)*/gu)].length;
 }
 function markdownWordCount(text){return parse(text).reduce((n,b)=>n+(b.type==="table"?b.rows.flat().reduce((sum,cell)=>sum+wordCount(cell),0):b.type==="break"?0:wordCount(b.ordered?b.t.replace(/^\d+\.\s+/,""):b.t)),0);}
 function documentWordCounts(d){
 const body=Array.isArray(d.sections)&&d.sections.length?d.sections.reduce((n,p)=>n+wordCount(p.title)+markdownWordCount(p.body),0):markdownWordCount(d.main);
 return {body,total:body+[d.title,d.abstract,d.keywords,d.refs].reduce((n,t)=>n+wordCount(t),0)};
 }
 g.CAUCore={escape,parse,blocks,format,renderBodyHtml,buildDocXml,bodyXml,addPageNumbers,wordCount,markdownWordCount,documentWordCounts};
 if(typeof module!=="undefined")module.exports=g.CAUCore;
})(typeof window!=="undefined"?window:globalThis);
