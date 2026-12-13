/* Public official feeds only. No writing or account information is transmitted. */
(function () {
  'use strict';
  var get=function(id){return document.getElementById(id);};
  if(!get('researchArticles'))return;
  var feeds=[
    {id:'outlook',source:'Bank of Canada',name:'Business Outlook Survey',url:'https://www.bankofcanada.ca/content_type/bos/feed/',topics:['Finance & strategy','Operations & value creation'],region:'Canada'},
    {id:'economy',source:'Bank of Canada',name:'The Economy, Plain and Simple',url:'https://www.bankofcanada.ca/content_type/EPS/feed/',topics:['Finance & strategy','Operations & value creation'],region:'Canada'},
    {id:'speeches',source:'Bank of Canada',name:'Speeches & appearances',url:'https://www.bankofcanada.ca/content_type/speeches/feed/',topics:['Leadership','Finance & strategy'],region:'Canada'},
    {id:'charity',source:'Charity Commission',name:'Charity Commission updates',url:'https://www.gov.uk/government/organisations/charity-commission.atom',topics:['Not-for-profit'],region:'England & Wales'}
  ];
  var resources=[
    ['Leadership & management','BDC business advice','https://www.bdc.ca/en/articles-tools/employees','Practical Canadian advice on leading teams and developing people.'],
    ['Operations & productivity','BDC operations management','https://www.bdc.ca/en/articles-tools/operations','Explore efficiency, business processes and technology.'],
    ['Business performance data','Statistics Canada: The Daily','https://www150.statcan.gc.ca/n1/dai-quo/index-eng.htm','Original Canadian data releases. Open the source for the latest figures.'],
    ['Canadian charities','Canada Revenue Agency: Charities and giving','https://www.canada.ca/en/revenue-agency/services/charities-giving.html','Canadian charity guidance. UK updates in the feed apply to England and Wales.'],
    ['International development','World Bank blogs','https://blogs.worldbank.org/en/home','Explore international research and perspectives at the original source.']
  ];
  var angles={
    'Finance & strategy':'Which assumption in your budget or strategy does this challenge? Add a real example from your work.',
    'Operations & value creation':'Where could this affect costs, capacity or customer value? Explain one practical action a leader could take.',
    'Leadership':'What question should a leadership team be asking after reading this? Connect it to your own experience.',
    'Not-for-profit':'What governance or stewardship lesson is useful here? Check the jurisdiction before applying it to a Canadian organization.'
  };
  var items=[],started=false,loading=false,lastRefresh='';
  function escape(s){return window.IEDeck.escape(s);}
  function safeUrl(value){try{var url=new URL(value);return url.protocol==='https:' && ['www.bankofcanada.ca','www.gov.uk'].includes(url.hostname)?url.href:'';}catch(e){return '';}}
  function text(node,name){var found=node.getElementsByTagNameNS('*',name)[0];return found?found.textContent.trim():'';}
  function parse(xml,feed){
    var document=new DOMParser().parseFromString(xml,'application/xml');
    if(document.getElementsByTagName('parsererror').length)throw new Error('Invalid source feed');
    var nodes=Array.from(document.getElementsByTagNameNS('*','item')).concat(Array.from(document.getElementsByTagNameNS('*','entry')));
    return nodes.slice(0,16).map(function(node){
      var links=Array.from(node.getElementsByTagNameNS('*','link')),link=links.find(function(l){return !l.getAttribute('rel') || l.getAttribute('rel')==='alternate';});
      var url=safeUrl(link?(link.getAttribute('href') || link.textContent.trim()):'');
      var title=text(node,'title').slice(0,400),date=text(node,'date') || text(node,'published') || text(node,'pubDate') || text(node,'updated');
      var time=Date.parse(date);
      return {id:feed.id+'-'+url,title:title,url:url,date:Number.isFinite(time)?new Date(time).toISOString():'',source:feed.source,feed:feed.name,topics:feed.topics,region:feed.region};
    }).filter(function(item){return item.title && item.url;});
  }
  function dateLabel(value){return value?new Date(value).toLocaleDateString('en-CA',{year:'numeric',month:'short',day:'numeric'}):'Date not provided';}
  function render(){
    var term=get('researchSearch').value.trim().toLowerCase(),topic=get('researchTopic').value,source=get('researchSource').value;
    var visible=items.filter(function(item){return (!topic || item.topics.includes(topic)) && (!source || item.source===source) && (!term || [item.title,item.source,item.feed,item.region,item.topics.join(' ')].join(' ').toLowerCase().includes(term));});
    get('researchArticles').innerHTML=visible.map(function(item){var angleTopic=topic || item.topics[0];return '<article class="research-article"><p class="research-meta">'+escape(item.source)+' · '+escape(item.region)+'<br>'+escape(dateLabel(item.date))+'</p><span class="research-tag">'+escape(angleTopic)+'</span><h3><a href="'+escape(item.url)+'" target="_blank" rel="noopener noreferrer">'+escape(item.title)+' ↗</a></h3><p class="research-angle"><strong>Writing angle</strong><br>'+escape(angles[angleTopic])+'</p><button type="button" class="mini" data-idea="'+escape(item.id)+'">Start an Insight from this</button></article>';}).join('');
    if(started && !loading && !visible.length)get('researchArticles').innerHTML='<p class="muted-note">'+(items.length?'No articles match. Try another topic, source or search term.':'No feed articles are available right now. Try Refresh sources or explore the free sources below.')+'</p>';
    var base=get('researchStatus').dataset.message || '';
    get('researchStatus').textContent=base+(items.length?'\nShowing '+visible.length+' of '+items.length+' source articles.':'');
  }
  async function fetchFeed(feed){
    var controller=new AbortController(),timer=setTimeout(function(){controller.abort();},12000);
    try{var response=await fetch(feed.url,{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'});if(!response.ok)throw new Error('Source unavailable');var xml=await response.text();if(xml.length>1500000)throw new Error('Source too large');var rows=parse(xml,feed);if(!rows.length)throw new Error('Source has no usable articles');return rows;}
    finally{clearTimeout(timer);}
  }
  async function load(force){
    if(loading || (started && !force))return;
    started=true;loading=true;get('researchRefresh').disabled=true;
    get('researchStatus').dataset.message='Checking the original sources…';render();
    var results=await Promise.allSettled(feeds.map(fetchFeed)),failed=[],next=[];
    results.forEach(function(result,index){if(result.status==='fulfilled')next=next.concat(result.value);else{failed.push(feeds[index].name);next=next.concat(items.filter(function(item){return item.id.startsWith(feeds[index].id+'-');}).map(function(item){return Object.assign({},item,{stale:true});}));}});
    var seen=new Set();items=next.sort(function(a,b){return (Date.parse(b.date)||0)-(Date.parse(a.date)||0);}).filter(function(item){if(seen.has(item.url))return false;seen.add(item.url);return true;}).slice(0,50);
    loading=false;get('researchRefresh').disabled=false;lastRefresh=new Date().toLocaleTimeString('en-CA',{hour:'numeric',minute:'2-digit'});
    get('researchStatus').dataset.message=(failed.length===feeds.length?'Sources could not refresh.':'Checked at '+lastRefresh+'. '+(feeds.length-failed.length)+' of '+feeds.length+' feeds available.')+(failed.length?' Unavailable: '+failed.join(', ')+'.'+(items.some(function(item){return item.stale;})?' Previously loaded articles are retained.':''):'');
    render();
  }
  get('researchSource').innerHTML='<option value="">All sources</option>'+Array.from(new Set(feeds.map(function(f){return f.source;}))).map(function(name){return '<option>'+escape(name)+'</option>';}).join('');
  get('researchResources').innerHTML=resources.map(function(r){return '<div class="research-resource"><a href="'+r[2]+'" target="_blank" rel="noopener noreferrer">'+escape(r[1])+' ↗</a><p>'+escape(r[0])+': '+escape(r[3])+'</p></div>';}).join('');
  ['researchSearch','researchTopic','researchSource'].forEach(function(id){get(id).addEventListener(id==='researchSearch'?'input':'change',render);});
  get('researchRefresh').addEventListener('click',function(){load(true);});
  get('researchArticles').addEventListener('click',function(e){var button=e.target.closest('button[data-idea]');if(!button)return;var item=items.find(function(row){return row.id===button.dataset.idea;});if(!item)return;document.dispatchEvent(new CustomEvent('ie:research-idea',{detail:{title:item.title,url:item.url,source:item.source,date:dateLabel(item.date),topic:get('researchTopic').value || item.topics[0],angle:angles[get('researchTopic').value || item.topics[0]]}}));});
  window.ieLoadResearch=function(){load(false);};
  // Export parser for bounded fixture checks; no private state or network control.
  window.IEAdminResearch={parse:parse,safeUrl:safeUrl};
})();
