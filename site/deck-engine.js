/* Shared, deterministic slide model: the preview and downloads use the same layout. */
(function (root) {
  'use strict';
  var formats = [
    { id: 'pitch', name: 'Investor / business pitch', description: 'Explain the opportunity, the business and the support you need.', sections: [
      ['opportunity', 'The opportunity', 'What problem matters, and who experiences it?'], ['solution', 'Your solution', 'Describe your approach and the difference it makes.'], ['market', 'Market & business model', 'Who buys, how you reach them, and how the business earns revenue.'], ['evidence', 'Traction & evidence', 'Add verified customer results, milestones or market evidence.'], ['plan', 'Growth plan', 'One milestone per line. Include timing and owners where useful.'], ['ask', 'The ask', 'What investment, partnership or decision are you seeking?']] },
    { id: 'sales', name: 'Sales / client proposal', description: 'Connect a client need to a clear recommendation and next step.', sections: [
      ['need', 'What your client needs', 'Describe their goals, pain points and priorities.'], ['solution', 'Recommended approach', 'Explain the work or solution you propose.'], ['scope', 'Scope & deliverables', 'One deliverable per line. Be specific about what is included.'], ['evidence', 'Why this approach', 'Relevant experience, verified results or differentiators.'], ['plan', 'Timeline & investment', 'Add your proposed stages, dates and pricing.'], ['ask', 'Next steps', 'What should the client do next, and by when?']] },
    { id: 'company', name: 'Company / capability overview', description: 'Introduce the organization, what it does and why it matters.', sections: [
      ['purpose', 'Who we are', 'Your mission, background and the people you serve.'], ['services', 'What we do', 'One service or capability per line.'], ['difference', 'What sets us apart', 'Explain your distinctive approach.'], ['evidence', 'Our work in practice', 'Verified examples, outcomes or client stories.'], ['people', 'People & expertise', 'Relevant team members, roles and experience.'], ['ask', 'Let’s connect', 'How should your audience start a conversation?']] },
    { id: 'strategy', name: 'Strategy / roadmap', description: 'Turn a direction into priorities, milestones and decisions.', sections: [
      ['context', 'Where we are now', 'Current situation, pressures and opportunities.'], ['direction', 'Where we are going', 'Describe the future state and what success means.'], ['priorities', 'Strategic priorities', 'One priority per line. Explain the outcome it supports.'], ['plan', 'Roadmap & milestones', 'Add the phases, owners and target dates.'], ['risks', 'Risks & dependencies', 'What could change the plan, and how will you respond?'], ['ask', 'Decisions & next steps', 'What approval or action is needed to move forward?']] },
    { id: 'finance', name: 'Financial / budget review', description: 'Present results, explain the drivers and make the decision clear.', sections: [
      ['summary', 'Financial overview', 'State the reporting period and the main financial takeaway.'], ['results', 'Results against plan', 'Add actual, budget and variance figures with their units and periods.'], ['drivers', 'What drove the results', 'Explain the factors behind the changes.'], ['cash', 'Cash flow & outlook', 'Your verified cash position, forecast and assumptions.'], ['risks', 'Risks & opportunities', 'Explain the exposures and possible improvements.'], ['ask', 'Recommendations & decisions', 'What should the audience approve or do next?']] },
    { id: 'review', name: 'Quarterly / business review', description: 'Review performance and agree on the priorities for the next period.', sections: [
      ['summary', 'Executive summary', 'The period, main result and key message.'], ['results', 'Performance against goals', 'One KPI or goal per line. Include actual and target figures.'], ['wins', 'Wins & customer outcomes', 'Evidence of progress and the people or clients it helped.'], ['challenges', 'Challenges & lessons', 'Where did performance fall short, and what did you learn?'], ['priorities', 'Next-period priorities', 'List the priorities, owners and measures of success.'], ['ask', 'Support & decisions needed', 'The decisions, resources or support needed for the next period.']] },
    { id: 'project', name: 'Project status / update', description: 'Show progress, make blockers visible and clarify the next actions.', sections: [
      ['summary', 'Status at a glance', 'Overall status, the goal and the reporting date.'], ['progress', 'Progress since last update', 'Completed work and milestones reached.'], ['plan', 'Upcoming milestones', 'One milestone per line, with target date and owner.'], ['risks', 'Risks & blockers', 'The issue, its impact and the action being taken.'], ['resources', 'Budget & resources', 'Actual versus planned spend or capacity, with units.'], ['ask', 'Actions & decisions', 'Who needs to do what, by when?']] },
    { id: 'training', name: 'Training / workshop', description: 'Guide people from a learning goal to practice and a useful takeaway.', sections: [
      ['goals', 'What you will learn', 'What should participants know or be able to do by the end?'], ['context', 'Why it matters', 'Connect the topic to a real situation your audience recognizes.'], ['ideas', 'Key concepts', 'One clear concept per line. Define unfamiliar terms.'], ['steps', 'How to put it into practice', 'List the steps in the order participants should follow.'], ['exercise', 'Practice & discussion', 'A realistic exercise, scenario or discussion question.'], ['takeaways', 'Takeaways & next steps', 'What should people remember and do after the session?']] },
    { id: 'case', name: 'Case study / client story', description: 'Tell the story from a real challenge to evidenced results.', sections: [
      ['context', 'Client & context', 'Describe the organization and situation. Use only approved details.'], ['challenge', 'The challenge', 'What needed to change, and why?'], ['solution', 'The approach', 'Explain the solution and why it was chosen.'], ['delivery', 'Putting it into action', 'The steps, timeline and collaboration involved.'], ['results', 'Results & evidence', 'Verified before/after measures, units and reporting periods.'], ['lessons', 'Lessons & next steps', 'What can others learn, and what comes next?']] },
    { id: 'impact', name: 'Not-for-profit / impact report', description: 'Connect the mission, stewardship and outcomes to a clear request.', sections: [
      ['mission', 'Mission & community need', 'Who you serve, what they need and why the work matters.'], ['programs', 'Programs & activities', 'The work delivered during the reporting period.'], ['outcomes', 'Outcomes & impact', 'Verified results, reach and community feedback. Distinguish outputs from outcomes.'], ['stewardship', 'Financial stewardship', 'Income, spending and use of funds, with periods and units.'], ['people', 'People & partnerships', 'Recognize the team, volunteers, supporters and partners.'], ['ask', 'What comes next', 'Your priorities and the funding, participation or support you need.']] }
  ];
  var themes = { navy: { dark: '0B2A63', accent: '0F8B8D' }, teal: { dark: '075C58', accent: '2385CA' }, light: { dark: 'FFFFFF', accent: '0F8B8D' } };
  function clean(value, limit) { return String(value == null ? '' : value).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').slice(0, limit || 12000); }
  function escape(value) { return clean(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;'); }
  function format(id) { return formats.find(function (f) { return f.id === id; }) || formats[0]; }
  function fresh(id) { return { version: 1, format: format(id).id, title: '', presenter: 'Shelly Moffat', date: '', audience: '', theme: 'navy', sections: {} }; }
  function validate(input) {
    if (!input || input.version !== 1 || !formats.some(function (f) { return f.id === input.format; }) || !input.sections || typeof input.sections !== 'object' || Array.isArray(input.sections)) throw new Error('Choose a draft saved by this slide deck maker.');
    var state = fresh(input.format);
    ['title', 'presenter', 'date', 'audience'].forEach(function (key) { if (typeof input[key] !== 'string' || input[key].length > {title:180,presenter:100,date:80,audience:100}[key]) throw new Error('This draft contains an invalid ' + key + '.'); state[key] = clean(input[key]); });
    if (!Object.prototype.hasOwnProperty.call(themes,input.theme)) throw new Error('This draft has an unsupported slide style.');
    state.theme = input.theme;
    format(state.format).sections.forEach(function (section) { var text = input.sections[section[0]] === undefined ? '' : input.sections[section[0]]; if (typeof text !== 'string' || text.length > 6000) throw new Error('A draft section is too long or invalid.'); state.sections[section[0]] = clean(text); });
    return state;
  }
  // Conservative glyph widths keep wide letters, long words and all content in view.
  function units(text) { return Array.from(text).reduce(function (n,c) { return n + (/[MW@%#]/.test(c) ? 1.05 : /[ilI.,'!:;|]/.test(c) ? .3 : /\s/.test(c) ? .35 : /[A-Z]/.test(c) ? .78 : c.codePointAt(0)>255 ? 1.1 : .62); },0); }
  function wrap(text, columns) {
    var output = [], capacity=columns*.62;
    clean(text).split(/\r?\n/).forEach(function (paragraph) {
      var line = '';
      paragraph.trim().split(/\s+/).filter(Boolean).forEach(function (word) {
        while (units(word) > capacity) {
          if (line) { output.push(line); line = ''; }
          var chars=Array.from(word),part='';
          while(chars.length && units(part+chars[0])<=capacity)part+=chars.shift();
          output.push(part);word=chars.join('');
        }
        if (!word) return;
        if (units(line+' '+word) > capacity && line) { output.push(line); line = ''; }
        line += (line ? ' ' : '') + word;
      });
      if (line) output.push(line);
    });
    return output;
  }
  function slides(state, guides) {
    var selected = format(state.format), output = [];
    output.push({ cover: true, title: state.title.trim() || (guides ? selected.name : 'Untitled presentation'), subtitle: [state.presenter.trim(), state.date.trim(), state.audience.trim()].filter(Boolean).join('  •  '), label: selected.name, theme: state.theme, placeholder: !state.title.trim() });
    selected.sections.forEach(function (section, index) {
      var content = (state.sections[section[0]] || '').trim();
      if (!content && !guides) return;
      var rows=[];
      (content || section[2]).split(/\r?\n/).filter(function(line){return line.trim();}).forEach(function(line){wrap(line,64).forEach(function(value,n){rows.push({text:value,bullet:n===0});});});
      for (var i = 0; i < rows.length; i += 8) output.push({ cover: false, title: section[1] + (i ? ' (continued)' : ''), lines: rows.slice(i, i + 8), label: String(index + 1).padStart(2, '0') + ' / ' + selected.name, theme: state.theme, section: section[0], placeholder: !content });
    });
    return output;
  }
  function layout(slide, index, total) {
    var theme = themes[slide.theme] || themes.navy;
    var dark = slide.cover && slide.theme !== 'light', ink = dark ? 'FFFFFF' : '0B2A63';
    var items = [{type:'rect', x:0,y:0,w:1280,h:720,fill:dark?theme.dark:'FFFFFF'}, {type:'rect',x:0,y:0,w:14,h:720,fill:theme.accent}];
    function text(value, x, y, size, color, bold) { items.push({type:'text', text:value,x:x,y:y,size:size,color:color || ink,bold:!!bold}); }
    text('IntiEdge Partners', 72, 52, 22, dark ? 'FFFFFF' : '0B2A63', true);
    text(slide.label, 72, slide.cover ? 170 : 114, 17, dark ? 'BFE4F1' : '487083');
    var titleSize=slide.cover?48:40, titles=wrap(slide.title,Math.floor(1100/(titleSize*.62)));
    while(slide.cover && titles.length*titleSize*1.2>300 && titleSize>28){titleSize-=4;titles=wrap(slide.title,Math.floor(1100/(titleSize*.62)));}
    var titleStep=Math.ceil(titleSize*1.2),titleY=slide.cover?206:158;
    titles.forEach(function (line,n) { text(line,72,titleY+n*titleStep,titleSize,ink,true); });
    if (slide.cover) {
      var lower=titleY+titles.length*titleStep+15;
      items.push({type:'rect',x:72,y:lower,w:100,h:5,fill:theme.accent});
      wrap(slide.subtitle || '', 88).forEach(function (line,n) { text(line,72,lower+30+n*25,20,dark?'D6E8F1':'487083'); });
    } else {
      var bodyTop=Math.max(266,titleY+titles.length*titleStep+32);
      items.push({type:'rect',x:72,y:bodyTop-28,w:1136,h:2,fill:'DFE8EF'});
      (slide.lines || []).forEach(function (line,n) { if(line.bullet)text('•',74,bodyTop+n*43,25,theme.accent); text(line.text,106,bodyTop+n*43,25,slide.placeholder?'637A90':'243D58'); });
    }
    text('intiedge.com',72,672,15,dark?'BFE4F1':'637A90');
    text((index+1)+' / '+total,1140,672,15,dark?'BFE4F1':'637A90');
    return items;
  }
  function svg(slide, index, total) {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" role="img" aria-label="'+escape('Slide '+(index+1)+': '+slide.title)+'">'+layout(slide,index,total).map(function (item) {
      if (item.type === 'rect') return '<rect x="'+item.x+'" y="'+item.y+'" width="'+item.w+'" height="'+item.h+'" fill="#'+item.fill+'"/>';
      return '<text x="'+item.x+'" y="'+(item.y+item.size)+'" font-family="Arial, sans-serif" font-size="'+item.size+'" font-weight="'+(item.bold?'700':'400')+'" fill="#'+item.color+'">'+escape(item.text)+'</text>';
    }).join('')+'</svg>';
  }
  root.IEDeck = {formats:formats,format:format,fresh:fresh,validate:validate,clean:clean,escape:escape,wrap:wrap,slides:slides,layout:layout,svg:svg};
})(typeof window !== 'undefined' ? window : globalThis);
