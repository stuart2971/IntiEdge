/* Dependency-free Open XML export. Text and shapes remain editable in PowerPoint. */
(function () {
  'use strict';
  var engine=window.IEDeck, xml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  var pns='http://schemas.openxmlformats.org/presentationml/2006/main', ans='http://schemas.openxmlformats.org/drawingml/2006/main', rns='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  var table=[];
  for(var n=0;n<256;n++){var c=n;for(var k=0;k<8;k++)c=(c&1)?0xEDB88320^(c>>>1):c>>>1;table[n]=c>>>0;}
  function crc(bytes){var c=0xFFFFFFFF;for(var n=0;n<bytes.length;n++)c=table[(c^bytes[n])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0;}
  function zip(files){
    var encoder=new TextEncoder(),parts=[],central=[],offset=0;
    Object.keys(files).forEach(function(name){
      var path=encoder.encode(name),data=encoder.encode(files[name]),sum=crc(data),header=new Uint8Array(30+path.length),view=new DataView(header.buffer);
      view.setUint32(0,0x04034B50,true);view.setUint16(4,20,true);view.setUint16(6,0x800,true);view.setUint16(12,0x21,true);view.setUint32(14,sum,true);view.setUint32(18,data.length,true);view.setUint32(22,data.length,true);view.setUint16(26,path.length,true);header.set(path,30);
      var entry=new Uint8Array(46+path.length),ev=new DataView(entry.buffer);ev.setUint32(0,0x02014B50,true);ev.setUint16(4,20,true);ev.setUint16(6,20,true);ev.setUint16(8,0x800,true);ev.setUint16(14,0x21,true);ev.setUint32(16,sum,true);ev.setUint32(20,data.length,true);ev.setUint32(24,data.length,true);ev.setUint16(28,path.length,true);ev.setUint32(42,offset,true);entry.set(path,46);
      parts.push(header,data);central.push(entry);offset+=header.length+data.length;
    });
    var size=central.reduce(function(n,v){return n+v.length;},0),end=new Uint8Array(22),ev=new DataView(end.buffer);
    ev.setUint32(0,0x06054B50,true);ev.setUint16(8,central.length,true);ev.setUint16(10,central.length,true);ev.setUint32(12,size,true);ev.setUint32(16,offset,true);
    return new Blob(parts.concat(central,[end]),{type:'application/vnd.openxmlformats-officedocument.presentationml.presentation'});
  }
  function rels(rows){return xml+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+rows.map(function(row){return '<Relationship Id="'+row[0]+'" Type="'+rns+'/'+row[1]+'" Target="'+row[2]+'"/>';}).join('')+'</Relationships>';}
  function group(){return '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>';}
  function shape(item,index){
    var isText=item.type==='text',id=index+2,x=Math.round(item.x*9525),y=Math.round(item.y*9525),w=Math.round((isText?1280-item.x-40:item.w)*9525),h=Math.round((isText?item.size*1.5:item.h)*9525);
    var body='<p:sp><p:nvSpPr><p:cNvPr id="'+id+'" name="'+(isText?'Text ':'Shape ')+id+'"/><p:cNvSpPr'+(isText?' txBox="1"':'')+'/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="'+x+'" y="'+y+'"/><a:ext cx="'+w+'" cy="'+h+'"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom>';
    body+=isText?'<a:noFill/>':'<a:solidFill><a:srgbClr val="'+item.fill+'"/></a:solidFill>';
    body+='<a:ln><a:noFill/></a:ln></p:spPr>';
    if(isText)body+='<p:txBody><a:bodyPr wrap="none" lIns="0" tIns="0" rIns="0" bIns="0" anchor="t"/><a:lstStyle/><a:p><a:pPr marL="0" marR="0" indent="0"/><a:r><a:rPr lang="en-CA" sz="'+Math.round(item.size*75)+'" b="'+(item.bold?'1':'0')+'" dirty="0"><a:solidFill><a:srgbClr val="'+item.color+'"/></a:solidFill><a:latin typeface="Arial"/></a:rPr><a:t xml:space="preserve">'+engine.escape(item.text)+'</a:t></a:r><a:endParaRPr lang="en-CA"/></a:p></p:txBody>';
    return body+'</p:sp>';
  }
  function powerpoint(state){
    var slides=engine.slides(state,false),files={},overrides=[],slideIds=[];
    files['_rels/.rels']=rels([['rId1','officeDocument','ppt/presentation.xml']]);
    files['ppt/presentation.xml']=xml+'<p:presentation xmlns:a="'+ans+'" xmlns:r="'+rns+'" xmlns:p="'+pns+'"><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>'+slides.map(function(s,i){slideIds.push(['rId'+(i+2),'slide','slides/slide'+(i+1)+'.xml']);return '<p:sldId id="'+(256+i)+'" r:id="rId'+(i+2)+'"/>';}).join('')+'</p:sldIdLst><p:sldSz cx="12192000" cy="6858000" type="screen16x9"/><p:notesSz cx="6858000" cy="9144000"/><p:defaultTextStyle/></p:presentation>';
    files['ppt/_rels/presentation.xml.rels']=rels([['rId1','slideMaster','slideMasters/slideMaster1.xml']].concat(slideIds));
    var colors='<a:clrScheme name="IntiEdge"><a:dk1><a:srgbClr val="0B2A63"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1><a:dk2><a:srgbClr val="243D58"/></a:dk2><a:lt2><a:srgbClr val="F3F7FB"/></a:lt2>'+['0F8B8D','2385CA','075C58','637A90','BFE4F1','DFE8EF'].map(function(v,i){return '<a:accent'+(i+1)+'><a:srgbClr val="'+v+'"/></a:accent'+(i+1)+'>';}).join('')+'<a:hlink><a:srgbClr val="2385CA"/></a:hlink><a:folHlink><a:srgbClr val="075C58"/></a:folHlink></a:clrScheme>';
    files['ppt/theme/theme1.xml']=xml+'<a:theme xmlns:a="'+ans+'" name="IntiEdge"><a:themeElements>'+colors+'<a:fontScheme name="Arial"><a:majorFont><a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont><a:minorFont><a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont></a:fontScheme><a:fmtScheme name="IntiEdge"><a:fillStyleLst>'+Array(3).fill('<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>').join('')+'</a:fillStyleLst><a:lnStyleLst>'+Array(3).fill('<a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:prstDash val="solid"/></a:ln>').join('')+'</a:lnStyleLst><a:effectStyleLst>'+Array(3).fill('<a:effectStyle><a:effectLst/></a:effectStyle>').join('')+'</a:effectStyleLst><a:bgFillStyleLst>'+Array(3).fill('<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>').join('')+'</a:bgFillStyleLst></a:fmtScheme></a:themeElements><a:objectDefaults/><a:extraClrSchemeLst/></a:theme>';
    var colorMap='<p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>';
    files['ppt/slideMasters/slideMaster1.xml']=xml+'<p:sldMaster xmlns:a="'+ans+'" xmlns:r="'+rns+'" xmlns:p="'+pns+'"><p:cSld name="IntiEdge"><p:spTree>'+group()+'</p:spTree></p:cSld>'+colorMap+'<p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst><p:txStyles><p:titleStyle/><p:bodyStyle/><p:otherStyle/></p:txStyles></p:sldMaster>';
    files['ppt/slideMasters/_rels/slideMaster1.xml.rels']=rels([['rId1','slideLayout','../slideLayouts/slideLayout1.xml'],['rId2','theme','../theme/theme1.xml']]);
    files['ppt/slideLayouts/slideLayout1.xml']=xml+'<p:sldLayout xmlns:a="'+ans+'" xmlns:r="'+rns+'" xmlns:p="'+pns+'" type="blank" preserve="1"><p:cSld name="Blank"><p:spTree>'+group()+'</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>';
    files['ppt/slideLayouts/_rels/slideLayout1.xml.rels']=rels([['rId1','slideMaster','../slideMasters/slideMaster1.xml']]);
    slides.forEach(function(slide,i){var path='ppt/slides/slide'+(i+1)+'.xml';files[path]=xml+'<p:sld xmlns:a="'+ans+'" xmlns:r="'+rns+'" xmlns:p="'+pns+'"><p:cSld><p:spTree>'+group()+engine.layout(slide,i,slides.length).map(shape).join('')+'</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>';files['ppt/slides/_rels/slide'+(i+1)+'.xml.rels']=rels([['rId1','slideLayout','../slideLayouts/slideLayout1.xml']]);overrides.push([path,'slide']);});
    [['ppt/presentation.xml','presentation'],['ppt/slideMasters/slideMaster1.xml','slideMaster'],['ppt/slideLayouts/slideLayout1.xml','slideLayout']].forEach(function(v){overrides.push(v);});
    files['[Content_Types].xml']=xml+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>'+overrides.map(function(v){return '<Override PartName="/'+v[0]+'" ContentType="application/vnd.openxmlformats-officedocument.presentationml.'+v[1]+'.main+xml"/>';}).join('')+'</Types>';
    return zip(files);
  }
  function printDocument(state){
    var slides=engine.slides(state,false);
    return '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>'+engine.escape(state.title)+' | IntiEdge</title><style>*{box-sizing:border-box}body{margin:0;background:#e8edf3;font-family:Arial,sans-serif}.toolbar{padding:18px;text-align:center;position:sticky;top:0;background:white;z-index:1}button{padding:12px 20px;border:0;border-radius:5px;background:#0b2a63;color:white;cursor:pointer}main{max-width:1280px;margin:auto}.slide{aspect-ratio:16/9;background:white;margin:20px 0;break-after:page}.slide svg{display:block;width:100%;height:100%}@page{size:13.333in 7.5in;margin:0}@media print{body{background:white}.toolbar{display:none}main{max-width:none}.slide{width:13.333in;height:7.5in;margin:0;break-inside:avoid;page-break-after:always}.slide:last-child{page-break-after:auto}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}}</style><div class="toolbar"><button type="button" onclick="window.print()">Print / save PDF</button> <span>Choose Save as PDF. Use landscape and turn off headers and footers.</span></div><main>'+slides.map(function(s,i){return '<section class="slide">'+engine.svg(s,i,slides.length)+'</section>';}).join('')+'</main></html>';
  }
  window.IEDeckExport={powerpoint:powerpoint,printDocument:printDocument};
})();
