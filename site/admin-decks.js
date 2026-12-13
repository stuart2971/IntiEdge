(function () {
  'use strict';
  var engine = window.IEDeck, form = document.getElementById('deckForm');
  if (!engine || !form) return;
  var current = engine.fresh('pitch'), drafts = {}, active = 0, changed = new Set(), rendered = [];
  var ids = {title:'deckTitle',presenter:'deckPresenter',date:'deckDate',audience:'deckAudience',theme:'deckTheme'};
  var get = function (id) { return document.getElementById(id); };
  var status = function (text) { get('deckStatus').textContent = text; };
  get('deckFormat').innerHTML = engine.formats.map(function (f) { return '<option value="'+f.id+'">'+engine.escape(f.name)+'</option>'; }).join('');
  function read() {
    Object.keys(ids).forEach(function (key) { current[key] = get(ids[key]).value; });
    engine.format(current.format).sections.forEach(function (s) { current.sections[s[0]] = get('deckSection-'+s[0]).value; });
  }
  function renderFields() {
    get('deckFormat').value = current.format;
    Object.keys(ids).forEach(function (key) { get(ids[key]).value = current[key]; });
    var format = engine.format(current.format);
    get('deckFormatHelp').textContent = format.description;
    get('deckSections').innerHTML = format.sections.map(function (s,index) { return '<div class="field"><label for="deckSection-'+s[0]+'">'+(index+1)+'. '+engine.escape(s[1])+'</label><textarea id="deckSection-'+s[0]+'" rows="4" maxlength="6000" placeholder="'+engine.escape(s[2])+'">'+engine.escape(current.sections[s[0]] || '')+'</textarea></div>'; }).join('');
    render();
  }
  function render() {
    rendered = engine.slides(current,true);
    active = Math.max(0,Math.min(active,rendered.length-1));
    get('deckCanvas').innerHTML = engine.svg(rendered[active],active,rendered.length);
    get('deckPosition').textContent = 'Slide '+(active+1)+' of '+rendered.length;
    var ready = engine.slides(current,false).length-1;
    get('deckCount').textContent = ready+' content slide'+(ready===1?'':'s')+' ready';
    get('deckPrevious').disabled = active===0;
    get('deckNext').disabled = active===rendered.length-1;
    get('deckThumbnails').innerHTML = rendered.map(function (s,index) { return '<button type="button" data-slide="'+index+'" aria-label="Slide '+(index+1)+': '+engine.escape(s.title)+'" aria-current="'+(index===active)+'">'+(index+1)+'<span>'+engine.escape(s.title)+'</span></button>'; }).join('');
    ['deckPrint','deckPowerPoint'].forEach(function (id) { get(id).disabled = !current.title.trim() || !ready; });
  }
  form.addEventListener('submit',function (e) { e.preventDefault(); });
  form.addEventListener('input',function (e) {
    if(e.target.id==='deckFormat')return;
    read();changed.add(current.format);status('');
    if (e.target.id.indexOf('deckSection-')===0) {
      var key = e.target.id.slice(12), next = engine.slides(current,true).findIndex(function (s) { return s.section===key; });
      if (next>=0 && rendered[active].section!==key) active=next;
    } else if (['deckTitle','deckPresenter','deckDate','deckAudience'].indexOf(e.target.id)>=0) active=0;
    render();
  });
  get('deckFormat').addEventListener('change',function () {
    read();drafts[current.format]=current;
    var next = get('deckFormat').value;
    current=drafts[next] || engine.fresh(next);active=0;renderFields();status('Each format keeps its own work while this tab stays open.');
  });
  get('deckTheme').addEventListener('change',function () { read();changed.add(current.format);render(); });
  get('deckPrevious').addEventListener('click',function () { active--;render(); });
  get('deckNext').addEventListener('click',function () { active++;render(); });
  get('deckThumbnails').addEventListener('click',function (e) { var button=e.target.closest('button[data-slide]');if(button){active=Number(button.dataset.slide);render();get('deckCanvas').scrollIntoView({block:'nearest'});} });
  function download(blob,name) {
    var link=document.createElement('a'),url=URL.createObjectURL(blob);link.href=url;link.download=name;document.body.appendChild(link);link.click();link.remove();setTimeout(function(){URL.revokeObjectURL(url);},1000);
  }
  function filename() { return (current.title || 'IntiEdge-deck').replace(/[^a-zA-Z0-9\u00C0-\u024F_-]+/g,'-').slice(0,90); }
  get('deckSave').addEventListener('click',function () { read();download(new Blob([JSON.stringify(current,null,2)],{type:'application/json'}),filename()+'.json');changed.delete(current.format);status('Editable draft downloaded. Keep this file to reopen this format later. Other formats have separate drafts.'); });
  get('deckOpen').addEventListener('click',function () { get('deckFile').click(); });
  get('deckFile').addEventListener('change',async function () {
    var file=this.files && this.files[0];if(!file)return;
    try {
      if(file.size>256000)throw new Error('Choose a deck draft smaller than 250 KB.');
      var next=engine.validate(JSON.parse(await file.text()));
      if (changed.has(next.format) && !window.confirm('Replace the unsaved '+engine.format(next.format).name+' with this opened draft? Save that format first if you need it.'))return;
      drafts[current.format]=current;current=next;drafts[next.format]=next;active=0;changed.delete(next.format);renderFields();status('Draft opened. Your changes will appear in the preview as you type.');
    } catch(error){status(error instanceof SyntaxError?'This file is not a valid deck draft.':error.message);}
    finally {get('deckFile').value='';}
  });
  get('deckReset').addEventListener('click',function () {
    if (!window.confirm('Clear this format’s deck? Download a draft first if you want to keep it.'))return;
    current=engine.fresh(current.format);drafts[current.format]=current;active=0;changed.add(current.format);renderFields();status('Ready for a new '+engine.format(current.format).name.toLowerCase()+'.');
  });
  get('deckPowerPoint').addEventListener('click',function () {
    read();try{download(window.IEDeckExport.powerpoint(current),filename()+'.pptx');status('Editable PowerPoint downloaded. Review your figures and sources before sharing.');}catch(error){status('Could not export PowerPoint. Your draft is still here. '+error.message);}
  });
  get('deckPrint').addEventListener('click',function () {
    read();var popup=window.open('','_blank');
    if(!popup){status('Allow a new tab for this page, then try Print / save PDF again.');return;}
    popup.opener=null;popup.document.open();popup.document.write(window.IEDeckExport.printDocument(current));popup.document.close();
    status('Print view opened. Choose Print / save PDF there, then select Save as PDF in the print dialog.');
  });
  window.addEventListener('beforeunload',function (e) { if(changed.size){e.preventDefault();e.returnValue='';} });
  renderFields();
})();
