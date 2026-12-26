(() => {
const $=id=>document.getElementById(id),ref=$("refType"),target=document.querySelector('[data-key="refs"]');
const meta={
 J:[["journal","期刊名","期刊全名",true],["year","出版年 / 在线日期","2026 或 2026-05-01",true],["volume","卷","12"],["issue","期","3"],["pages","页码 / 文章号","123-128 或 147370"]],
 M:[["city","出版地","北京"],["publisher","出版社","出版社名称",true],["year","出版年","2026",true],["edition","版次","2版"],["pages","引文页码","32-35"]],
 D:[["city","学位授予单位所在地","北京"],["publisher","学位授予单位","大学名称",true],["year","学位授予年","2026",true],["pages","引文页码","32-35"]],
 C:[["journal","会议名称","会议全称",true],["year","会议年份","2026",true],["pages","页码","32-35"]],
 R:[["number","报告编号","如有则填写"],["year","发布日期","2026-05-01"],["pages","引文页码","32-35"]],
 EB:[["year","发布或更新日期","2026-05-01"],["access","引用日期","2026-12-26",true]],
 S:[["number","标准编号","GB/T 7714—2025",true]],
 PP:[["year","发布或更新日期","2026-05-01"],["access","引用日期","如需要"]]
};
const v=id=>$(id)?.value.trim()||"", clean=s=>s.trim().replace(/[。.]$/,"");
let oldType;
function fields(){const type=ref.value,wrap=$("refFields");wrap.replaceChildren();for(const [key,label,placeholder] of meta[type]){const l=document.createElement("label");l.className="field-label";l.textContent=label;let input=document.createElement("input");input.id="rf_"+key;input.placeholder=placeholder;input.addEventListener("input",preview);l.append(input);wrap.append(l)}$("refAuthorsLabel").hidden=type==="S";$("refOnlineLabel").hidden=type==="EB"||type==="PP";$("refUrlLabel").hidden=!(v("refOnline")==="OL"||type==="EB"||type==="PP");oldType=type;preview()}
function authors(string){let entries=string.split(/[;；、]+/).map(x=>x.trim()).filter(Boolean);if(entries.length>3){const cn=/[\u3400-\u9fff]/.test(entries[0]);entries=entries.slice(0,3).concat(cn?"等":"et al.")}return entries.join(", ")}
function format(){const t=ref.value,online=t==="EB"||t==="PP"||v("refOnline")==="OL",title=clean(v("refTitle")),au=authors(v("refAuthors")),f=k=>v("rf_"+k),missing=[];
if(!title)missing.push("题名");for(const [key,label,,required] of meta[t])if(required&&!f(key))missing.push(label);if(online&&!v("refUrl"))missing.push("获取网址");
const mark="["+t+(online?"/OL":"")+"]",head=(au&&t!=="S"?clean(au)+". ":"")+title,tail=[];
let result=head+((t==="R"&&f("number"))?": "+f("number"):"")+mark;
if(t==="J"){let info=[f("journal"),f("year")].filter(Boolean).join(", ");if(f("volume"))info+=", "+f("volume");if(f("issue"))info+=(f("volume")?"":" ")+ "("+f("issue")+")";if(f("pages"))info+=": "+f("pages");if(info)tail.push(info);}
if(t==="M"||t==="D"){if(f("edition"))tail.push(f("edition"));let location=[f("city"),f("publisher")].filter(Boolean).join(": ");let details=[location,f("year")].filter(Boolean).join(", ");if(f("pages"))details+=": "+f("pages");if(details)tail.push(details)}
if(t==="C"){result+="//"+[f("journal"),f("year")].filter(Boolean).join(", ");if(f("pages"))result+=": "+f("pages")}
if(t==="R"){const details=f("year")+(f("pages")?": "+f("pages"):"");if(details)tail.push(details)}
if(t==="S"){result=f("number")+" "+title+mark}
if(t==="EB"||t==="PP"){if(f("year"))result+="("+f("year")+")";if(f("access"))result+="["+f("access")+"]"}
if(online&&v("refUrl"))tail.push(v("refUrl"));if(v("refDoi"))tail.push((/^10\./.test(v("refDoi"))?"DOI:":"")+v("refDoi"));return {entry:[result,...tail].map(clean).filter(Boolean).join(". ")+".",missing}}
function preview(){const a=format();$("refExample").textContent=a.missing.length?"尚缺："+a.missing.join("、"):"["+nextNo()+"] "+a.entry;$("refAdd").disabled=a.missing.length>0;}
function nextNo(){return target.value.split("\n").filter(x=>x.trim()).length+1}
function renumber(text){return text.split("\n").filter(x=>x.trim()).map((x,i)=>"["+(i+1)+"] "+x.trim().replace(/^\[\d+\]\s*/,"")).join("\n")}
$("refBuilderToggle").onclick=()=>{$("refBuilder").hidden=!$("refBuilder").hidden;preview()};
ref.onchange=fields;$("refOnline").onchange=()=>{$("refUrlLabel").hidden=!(v("refOnline")==="OL"||ref.value==="EB"||ref.value==="PP");preview()};["refAuthors","refTitle","refUrl","refDoi"].forEach(id=>$(id).addEventListener("input",preview));target.addEventListener("input",preview);
$("refAdd").onclick=()=>{const a=format();if(a.missing.length)return;target.value=(target.value.trim()?target.value.trim()+"\n":"")+"["+nextNo()+"] "+a.entry;target.dispatchEvent(new Event("input",{bubbles:true}));["refAuthors","refTitle","refUrl","refDoi"].forEach(id=>$(id).value="");fields();$("refTitle").focus()};
$("refRenumber").onclick=()=>{target.value=renumber(target.value);target.dispatchEvent(new Event("input",{bubbles:true}));};
fields();
})();
