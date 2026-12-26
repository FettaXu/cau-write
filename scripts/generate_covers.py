"""Generate independent, blank non-official cover templates. No school image assets."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from xml.sax.saxutils import escape
from PIL import Image, ImageDraw, ImageFont

A = Path(__file__).resolve().parent.parent / "dist" / "assets"
W,H = 1240,1754
NS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
NS_R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
RULES = ["封面、装订和提交方式以课程通知为准。","建议使用 A4 纸张。","建议标题二号、一级标题三号、二级标题四号、三级标题小四号加粗。","摘要、关键词和正文建议宋体小四号，正文行距 20 磅。","参考文献建议宋体五号。"]
FIELDS = {
    "assignment": [("课程名称：",54.4),("任课教师：",59.1),("班级：",63.85),("学号：",68.6),("姓名：",73.4),("联系方式：",78.15)],
    "paper": [("论文题目：",54.8),("课程名称：",59.95),("任课教师：",64.7),("班级：",69.45),("学号：",74.2),("姓名：",79)]
}
def face(size,bold=False):
    return ImageFont.truetype(str(A/"pdf"/f"CAU-PDF-Serif-{'Bold' if bold else 'Regular'}.ttf"),size)
def make_png(kind,title):
    im=Image.new("RGB",(W,H),"white"); d=ImageDraw.Draw(im)
    d.text((W/2,H*.22),"中国农业大学",font=face(74,True),fill="#141414",anchor="mm")
    d.text((W/2,H*.30),title,font=face(86,True),fill="#141414",anchor="mm")
    for label,y in FIELDS[kind]:
        y=H*y/100
        d.text((W*.35,y+23),label,font=face(39,True),fill="#141414",anchor="rm")
        d.line((W*.372,y+46,W*.832,y+46),fill="#141414",width=2)
    im.save(A/(kind+"-cover.png"),optimize=True)
def run(t,size=24,bold=False,underline=False):
    return f'<w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:eastAsia="宋体"/><w:sz w:val="{size}"/>'+('<w:b/>' if bold else '')+('<w:u w:val="single"/>' if underline else '')+f'</w:rPr><w:t xml:space="preserve">{escape(t)}</w:t></w:r>'
def p(text="",size=24,bold=False,before=0,after=0,center=False,line=400,content=None,left=0,tabs=None):
    pp=f'<w:spacing w:before="{before}" w:after="{after}" w:line="{line}" w:lineRule="exact"/><w:jc w:val="{"center" if center else "left"}"/><w:ind w:left="{left}"/>'
    if tabs:pp+=f'<w:tabs><w:tab w:val="left" w:pos="{tabs}"/></w:tabs>'
    return '<w:p><w:pPr>'+pp+'</w:pPr>'+(run(text,size,bold) if content is None else content)+'</w:p>'
def make_docx(kind,title):
    # New source OOXML, no copied original Word components, logos or author metadata.
    sect='<w:sectPr><w:type w:val="nextPage"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr>'
    body=p("中国农业大学",48,True,before=2300,after=420,center=True,line=1000)+p(title,60,True,after=320,center=True,line=1060)+p("（20XX-20XX学年XX学期）",38,False,after=1700,center=True,line=660)
    for idx,(label,y) in enumerate(FIELDS[kind]):
        # Two text runs: the final underlined run is the editable, initially blank field.
        content=run(label,32,True)+'<w:r><w:tab/></w:r>'+run(" "*25,32,False,True)
        body+=p(content=content,line=780,left=1250,tabs=3420)
    body+=p("参考排版设置（非官方）",32,True)+''.join(p(t) for t in RULES)+sect
    xml=f'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="{NS}" xmlns:r="{NS_R}"><w:body>{body}</w:body></w:document>'
    types='<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'
    rels='<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'
    document_rels='<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"></Relationships>'
    with ZipFile(A/f"course-{kind}.docx","w",ZIP_DEFLATED) as z:
        for n,v in {"[Content_Types].xml":types,"_rels/.rels":rels,"word/document.xml":xml,"word/_rels/document.xml.rels":document_rels}.items():z.writestr(n,v)
for kind,title in (("assignment","课程作业"),("paper","课程论文")):
    make_png(kind,title);make_docx(kind,title)
