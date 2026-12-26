/* CAU Write direct A4 PDF export. All document data stays in the browser. */
(function (g) {
  'use strict';
  const MM=72/25.4, W=210*MM, H=297*MM;
  const coverFields={
    assignment:[["course",37.2,54.4],["teacher",37.2,59.1],["className",37.2,63.85],["studentId",37.2,68.6],["name",37.2,73.4],["phone",37.2,78.15]],
    paper:[["title",37.2,54.8],["course",37.2,59.95],["teacher",37.2,64.7],["className",37.2,69.45],["studentId",37.2,74.2],["name",37.2,79]]
  };
  const rules=["1．封面、装订和提交方式以课程通知为准。","2．建议使用 A4 纸张。","3．标题隶书二号加黑；一级、二级、三级标题分别宋体三号、四号、小四号加黑。","摘要、关键词和正文采用宋体小四号，正文行距 20 磅。","参考文献用宋体五号。"];
  function normalizeText(d){const r={...d};for(const k of ['title','abstract','keywords','main','refs','term','course','teacher','className','studentId','name','phone'])r[k]=String(r[k]??'');return r;}
  function style(b,f){const t=b.type,heading=/^(?:h[123]|refhead)$/.test(t),size=t==='title'?f.titlePt:t==='h1'||t==='refhead'?f.h1Pt:t==='h2'?f.h2Pt:t==='h3'?f.h3Pt:t==='ref'||t==='table'?f.refsPt:f.bodyPt;return {size,family:(t==='title'?f.title:f.body)==='黑体'?'Sans':'Serif',bold:t==='title'||heading,align:t==='title'?'center':'left',indent:t==='p'?2*size:0,before:heading?6:0,after:t==='title'?9:heading?6:0,line:t==='title'?Math.max(f.line,size+5):Math.max(f.line,size)};}
  function inline(text){const s=String(text).replace(/\t/g,'    '),rx=/\*\*([^*]+)\*\*|\*([^*]+)\*|`([^`]+)`/g,out=[];let i=0,m;while((m=rx.exec(s))){if(m.index>i)out.push({text:s.slice(i,m.index)});out.push({text:m[1]??m[2]??m[3],bold:!!m[1],italic:!!m[2]});i=rx.lastIndex;}if(i<s.length)out.push({text:s.slice(i)});return out;}
  async function defaultLoad(path){const res=await fetch(path);if(!res.ok)throw Error('无法读取 PDF 资源：'+path);return new Uint8Array(await res.arrayBuffer());}
  async function exportPdf(raw,opts={}){
    const P=g.PDFLib,C=g.CAUCore,kit=g.fontkit;if(!P||!C||!kit)throw Error('PDF 导出组件未加载');
    const d=normalizeText(raw),f=C.format(d),load=opts.load||defaultLoad,pdf=await P.PDFDocument.create();pdf.registerFontkit(kit);if(d.title)pdf.setTitle(d.title);pdf.setCreator('CAU Write');
    const fonts={},charsets=new Map(),widths=new Map(),families=new Set(['Serif']);if(f.title==='黑体'||f.body==='黑体')families.add('Sans');
    for(const family of families)for(const weight of ['Regular','Bold']){const key=family+weight;fonts[key]=await pdf.embedFont(await load('assets/pdf/CAU-PDF-'+family+'-'+weight+'.ttf'),{subset:false});}
    for(const [key,name] of [['TimesRegular','TimesRoman'],['TimesBold','TimesRomanBold'],['TimesItalic','TimesRomanItalic'],['TimesBoldItalic','TimesRomanBoldItalic']])fonts[key]=await pdf.embedFont(P.StandardFonts[name]);
    for(const font of Object.values(fonts)){charsets.set(font,new Set(font.getCharacterSet()));widths.set(font,new Map());}
    function selectFont(ch,s){const cp=ch.codePointAt(0),bold=s.bold?'Bold':'Regular',italic=s.italic?'Italic':'';let face;if(f.latin!=='宋体'&&cp<=0x024f){face=fonts[s.italic?(s.bold?'TimesBoldItalic':'TimesItalic'):(s.bold?'TimesBold':'TimesRegular')];if(charsets.get(face).has(cp))return [face,false];}face=fonts[s.family+bold]||fonts['Serif'+bold];if(!charsets.get(face).has(cp)){face=fonts['Serif'+bold];if(!charsets.get(face).has(cp)){throw Error('PDF 字体暂不支持字符「'+ch+'」，请使用打印或 Word 导出。');}}return [face,!!s.italic];}
    function charUnit(ch,s){const [font,skew]=selectFont(ch,s);const cache=widths.get(font);if(!cache.has(ch)){cache.set(ch,font.widthOfTextAtSize(ch,1000)/1000);}return {ch,font,skew,w:cache.get(ch)*s.size};}
    function units(text,s){return inline(text).flatMap(run=>[...run.text].map(ch=>charUnit(ch,{...s,bold:s.bold||run.bold,italic:run.italic})));}
    function wrap(text,s,available,firstIndent=s.indent){const list=units(text,s),lines=[];let line=[],width=0,indent=firstIndent;const finish=()=>{while(line.length&&/^\s$/.test(line.at(-1).ch)){width-=line.pop().w;}lines.push({units:line,width,indent});line=[];width=0;indent=0;};for(let i=0;i<list.length;){let one=list[i]; // Keep Latin/number words intact when practical; CJK wraps per glyph.
       let j=i+1;if(/[A-Za-z0-9]/.test(one.ch))while(j<list.length&&/[A-Za-z0-9_\u2010-\u2013-]/.test(list[j].ch))j++;
       const token=list.slice(i,j),tw=token.reduce((a,u)=>a+u.w,0);if(line.length&&width+tw>available-indent+.001&&tw<=available){finish();}
       for(const u of token){if(!line.length&&/^\s$/.test(u.ch))continue;if(line.length&&width+u.w>available-indent+.001){finish();if(/^\s$/.test(u.ch))continue;}line.push(u);width+=u.w;}i=j;}
       if(line.length||!lines.length)finish();return lines;
    }
    function paintLine(page,line,s,left,top,maxWidth){let x=left+(s.align==='center'?Math.max(0,(maxWidth-line.width)/2):line.indent),y=top-(s.line-s.size)*.5-s.size*.86;let run=null;const flush=()=>{if(!run)return;page.drawText(run.text,{x:run.x,y,size:s.size,font:run.font,color:P.rgb(0,0,0),...(run.skew?{ySkew:P.degrees(10)}:{})});};for(const u of line.units){if(!run||run.font!==u.font||run.skew!==u.skew){flush();run={text:'',x,font:u.font,skew:u.skew};}run.text+=u.ch;x+=u.w;}flush();}
    function field(page,text,left,top,avail,size,center=false){const s={size,line:size*1.22,bold:false,family:'Serif',align:center?'center':'left',indent:0};let line=wrap(text,s,avail,0);while(line.length>1&&s.size>9){s.size-=.5;s.line=s.size*1.22;line=wrap(text,s,avail,0);}if(line.length>1){s.line=s.size*1.18;line.forEach((ln,i)=>paintLine(page,ln,s,left,top-i*s.line,avail));}else paintLine(page,line[0],s,left,top,avail);}
    if(d.includeCover!==false){const page=pdf.addPage([W,H]),kind=d.template==='paper'?'paper':'assignment',image=await pdf.embedPng(await load('assets/'+kind+'-cover.png'));page.drawImage(image,{x:0,y:0,width:W,height:H});
      // Align overlays to the same percentages as coverHtml. No student defaults are introduced.
      const termSize=W*.0438,termTop=H*(1-.36);page.drawRectangle({x:W*.15,y:termTop-termSize*1.65,width:W*.70,height:termSize*1.65,color:P.rgb(1,1,1)});field(page,'（'+d.term+'）',W*.15,termTop,W*.70,termSize,true);
      for(const [k,l,t] of coverFields[kind])if(d[k]){const x=W*l/100,y=H*(1-t/100),width=W*.46,s=[...d[k]].length>17?W*.023:W*.0303;page.drawRectangle({x,y:y-s*1.25,width,height:s*1.25,color:P.rgb(1,1,1)});field(page,d[k],x+3,y,width-6,s);page.drawLine({start:{x,y:y-s*1.25},end:{x:x+width,y:y-s*1.25},thickness:.65,color:P.rgb(0,0,0)});}
      if(d.includeRules){const rp=pdf.addPage([W,H]);let y=H-28*MM;const l=24*MM,max=W-2*l;const head={size:16,line:24,family:'Serif',bold:true,align:'left',indent:0};for(const line of wrap('参考排版设置（非官方）',head,max,0)){paintLine(rp,line,head,l,y,max);y-=head.line;}y-=8;const ss={size:12,line:20,family:'Serif',bold:false,align:'left',indent:0};for(const rule of rules){for(const ln of wrap(rule,ss,max,0)){paintLine(rp,ln,ss,l,y,max);y-=ss.line;}}}
    }
    const left=MM*f.left,right=W-MM*f.right,top=H-MM*f.top,bottom=MM*f.bottom,max=right-left;
    let page=null,y=top,count=0,onPage=false;function next(){page=pdf.addPage([W,H]);y=top;onPage=false;const n=String(++count),font=fonts.TimesRegular,size=10.5;page.drawText(n,{x:(W-font.widthOfTextAtSize(n,size))/2,y:10*MM,font,size,color:P.rgb(0,0,0)});}
    function ensure(h){if(!page)next();if(y-h<bottom-.01&&onPage)next();}
    function drawBlock(b){const s=style(b,f),text=b.type==='list'&&!b.ordered?'• '+b.t:b.t,lines=wrap(text,s,max);ensure(s.before+s.line+(s.bold&&b.type!=='title'?f.line:0));if(onPage)y-=s.before;for(const ln of lines){ensure(s.line);paintLine(page,ln,s,left,y,max);y-=s.line;onPage=true;}y-=s.after;}
    function drawTable(rows){const n=Math.max(...rows.map(r=>r.length)),cw=max/n,pad=4,base=style({type:'table'},f);if(!n)return;
      const renderRows=rows.map(row=>Array.from({length:n},(_,j)=>wrap(row[j]||'',{...base,indent:0},cw-2*pad,0)));
      const line=(pt,thickness=.6)=>page.drawLine({start:{x:left,y:pt},end:{x:right,y:pt},thickness,color:P.rgb(0,0,0)});
      const heights=renderRows.map(row=>Math.max(1,...row.map(c=>c.length)));
      function segment(idx,start,len){const ls=renderRows[idx];for(let col=0;col<n;col++)for(let r=0;r<len;r++){let ln=ls[col][start+r];if(ln)paintLine(page,ln,base,left+col*cw+pad,y-pad-r*base.line,cw-2*pad);}y-=len*base.line+pad*2;onPage=true;}
      function header(){line(y,1);segment(0,0,heights[0]);line(y,.6);}
      ensure((heights[0]+Math.min(heights[1]||1,2))*base.line+4*pad+12);if(onPage)y-=6;
      // Repeat the header after a page break, but split unusually tall rows rather than losing content.
      if(heights[0]*base.line+2*pad>top-bottom){line(y,1);for(let off=0;off<heights[0];){let room=Math.max(1,Math.floor((y-bottom-2*pad)/base.line));const k=Math.min(room,heights[0]-off);segment(0,off,k);off+=k;if(off<heights[0])next();}line(y,.6);}else header();
      for(let i=1;i<renderRows.length;i++){let off=0;while(off<heights[i]){let room=Math.floor((y-bottom-2*pad-2)/base.line);if(room<1){line(y,1);next();if(heights[0]*base.line+2*pad+base.line+2*pad<=top-bottom)header();room=Math.max(1,Math.floor((y-bottom-2*pad-2)/base.line));}if(off===0&&heights[i]>room&&heights[i]*base.line+2*pad+heights[0]*base.line+2*pad<=top-bottom){line(y,1);next();header();room=Math.max(1,Math.floor((y-bottom-2*pad-2)/base.line));}const k=Math.min(room,heights[i]-off);segment(i,off,k);off+=k;}}
      line(y,1);y-=6;
    }
    next();for(const block of C.blocks(d)){if(block.type==='break'){if(onPage)next();}else if(block.type==='table')drawTable(block.rows);else drawBlock(block);}
    const bytes=await pdf.save();return new Blob([bytes],{type:'application/pdf'});
  }
  g.CAUPdf={export:exportPdf};
})(typeof window!=='undefined'?window:globalThis);
