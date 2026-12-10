(function(){
var MAXDEF=5;
function cap(s){return s?s.charAt(0).toUpperCase()+s.slice(1):s;}
T.load().then(function(all){
  var topics=[];all.forEach(function(r){var f=r.field||'general';if(topics.indexOf(f)<0)topics.push(f);});
  topics.sort();
  var tsel=document.getElementById('topicsel'),box=document.getElementById('checks'),cnt=document.getElementById('count');
  var curTopic=T.param('t');if(topics.indexOf(curTopic)<0)curTopic=topics[0];
  topics.forEach(function(f){var o=T.el('option',{value:f},cap(f));if(f===curTopic)o.selected=true;tsel.appendChild(o);});
  var runs,L,order,wantParam=T.param('m');
  /* models of this topic, most recent run first (ties keep run order) */
  function setup(first){
    runs=all.filter(function(r){return (r.field||'general')===curTopic;});
    L=T.latest(runs);
    order=L.labels.map(function(l,i){return {l:l,i:i,t:L.by[l].run.generated_at||L.by[l].run.run_id};});
    order.sort(function(a,b){return a.t<b.t?1:a.t>b.t?-1:a.i-b.i;});
    var want=[];
    if(first&&wantParam)want=wantParam.split('|').filter(function(x){return L.by[x];});
    if(!want.length)want=order.slice(0,MAXDEF).map(function(o){return o.l;});
    T.clear(box);
    order.forEach(function(o){var lb=T.el('label');var cb=T.el('input',{type:'checkbox',value:o.l});cb.checked=want.indexOf(o.l)>=0;cb.onchange=draw;
      var sw=T.el('span',{'class':'sw'});sw.style.background=T.PAL[L.labels.indexOf(o.l)%T.PAL.length];
      lb.appendChild(cb);lb.appendChild(document.createTextNode(' '));lb.appendChild(sw);lb.appendChild(document.createTextNode(o.l));box.appendChild(lb);});
    document.getElementById('intro').textContent=L.labels.length===1?'Only one model has been tested on this topic so far, so there is nothing to compare yet. More models will appear here as they are added.':'Search for models to add them to the comparison. The '+MAXDEF+' most recently tested are shown by default. Each model uses its most recent run.';
    document.getElementById('tools').style.display=L.labels.length>MAXDEF?'':'none';
    document.getElementById('qtitle').textContent=cap(curTopic);
    buildPick();
    draw();
  }
  var MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  function today(){var d=new Date();return d.getDate()+' '+MON[d.getMonth()]+' '+d.getFullYear();}
  function printInfo(ls){
    document.getElementById('p-field').textContent=cap(curTopic);
    document.getElementById('p-models').textContent=ls.length?ls.join(', '):'none selected';
    document.getElementById('p-date').textContent=today();
    document.getElementById('p-url').textContent=location.host+location.pathname;
  }
  var oldTitle=document.title;
  window.addEventListener('beforeprint',function(){var ls=sel();printInfo(ls);document.title='Threshold - Compare models - '+cap(curTopic)+' - '+new Date().toISOString().slice(0,10);});
  window.addEventListener('afterprint',function(){document.title=oldTitle;});
  document.getElementById('btn-pdf').onclick=function(){window.print();};
  function boxes(){return Array.prototype.slice.call(box.querySelectorAll('input'));}
  function sel(){var s=boxes().filter(function(c){return c.checked;}).map(function(c){return c.value;});var sb=document.getElementById('sortby').value,ms=function(l){var v=L.by[l].model.mean_score;return v==null?-1:v;};return order.map(function(o){return o.l;}).filter(function(l){return s.indexOf(l)>=0;}).sort(function(a,b){return sb==='name'?a.localeCompare(b,undefined,{sensitivity:'base'}):(ms(b)-ms(a))||a.localeCompare(b,undefined,{sensitivity:'base'});});}
  function setAll(fn){boxes().forEach(function(c,i){c.checked=fn(i);});draw();}
  document.getElementById('btn-recent').onclick=function(){setAll(function(i){return i<MAXDEF;});};
  document.getElementById('btn-all').onclick=function(){setAll(function(){return true;});};
  document.getElementById('btn-none').onclick=function(){setAll(function(){return false;});};
  document.getElementById('sortby').onchange=function(){draw();};
  tsel.onchange=function(){curTopic=tsel.value;wantParam=null;setup(false);};
  function draw(){
    var ls=sel(),idx=function(l){return L.labels.indexOf(l);};
    printInfo(ls);
    cnt.textContent='Showing '+ls.length+' of '+L.labels.length+' models';
    var st=document.getElementById('stats');T.clear(st);
    if(!ls.length)st.appendChild(T.el('p',{'class':'lead'},'No models selected. Search above to add one.'));
    ls.forEach(function(l){var m=L.by[l].model,s=T.el('div',{'class':'stat'});s.style.borderTopColor=T.PAL[idx(l)%T.PAL.length];var score=T.el('b',null,T.fmt(m.mean_score));T.addSource(score,m);s.appendChild(score);var sp=T.el('span');sp.appendChild(T.mlink(l));sp.appendChild(document.createTextNode(': mean, '+m.answered+' of '+L.by[l].run.question_count+' scored'));s.appendChild(sp);st.appendChild(s);});
    [['topic','topic'],['diff','difficulty']].forEach(function(p){var bx=document.getElementById(p[0]);T.clear(bx);
      T.uniq(runs,p[1]).forEach(function(g){var grp=T.el('div',{'class':'grp'});grp.appendChild(T.el('b',null,g));var bars=T.el('div',{'class':'bars'});
        ls.forEach(function(l){var run=L.by[l].run,sc=run.questions.filter(function(q){return q[p[1]]===g;}).map(function(q){return q.scores?q.scores[l]:null;});T.bar(bars,l,T.mean(sc),sc.filter(function(x){return x!=null;}).length,T.PAL[idx(l)%T.PAL.length]);T.addSource(bars.lastElementChild.firstElementChild,L.by[l].model);});grp.appendChild(bars);bx.appendChild(grp);});});
    var t=document.getElementById('qtable');T.clear(t);var hr=T.el('tr');['ID','Topic','Difficulty'].concat(ls).forEach(function(x){var th=T.el('th',null,x);if(L.by[x])T.addSource(th,L.by[x].model);hr.appendChild(th);});t.appendChild(hr);
    var qs={};ls.forEach(function(l){L.by[l].run.questions.forEach(function(q){qs[q.id]=q;});});
    Object.keys(qs).sort().forEach(function(id){var q=qs[id],tr=T.el('tr');tr.appendChild(T.el('td',null,q.id));tr.appendChild(T.el('td',null,q.topic));tr.appendChild(T.el('td',null,q.difficulty));
      ls.forEach(function(l){var qq=L.by[l].run.questions.filter(function(x){return x.id===id;})[0];var s=qq&&qq.scores?qq.scores[l]:null;var td=T.el('td');if(s==null)td.appendChild(T.el('span',{'class':'nos'},'no score'));else td.appendChild(T.chip(s));tr.appendChild(td);});t.appendChild(tr);});
    renderChips();
  }
  /* Search-and-chips model picker: the tick boxes in #checks stay the state store, hidden by CSS */
  var pickHost=null,pickChips=null,pickInput=null,pickList=null;
  function entries(){return boxes().map(function(cb){var sw=cb.parentNode.querySelector('.sw');return {label:cb.value,color:sw?sw.style.background:'#434341',cb:cb};});}
  function renderChips(){
    if(!pickChips)return;
    T.clear(pickChips);
    var s=entries().filter(function(e){return e.cb.checked;});
    if(!s.length){pickChips.appendChild(T.el('div',{'class':'cmp-empty'},'No models selected yet. Search below to add one.'));return;}
    s.forEach(function(e){
      var c=T.el('span',{'class':'cmp-chip'});
      var sw=T.el('span',{'class':'sw'});sw.style.background=e.color;
      c.appendChild(sw);c.appendChild(document.createTextNode(e.label));
      var x=T.el('button',{type:'button','class':'cmp-x','aria-label':'Remove '+e.label},'\u00d7');
      x.onclick=function(){e.cb.checked=false;draw();};
      c.appendChild(x);pickChips.appendChild(c);
    });
  }
  function fillPickList(){
    T.clear(pickList);
    var q=pickInput.value.trim().toLowerCase();
    var items=entries().filter(function(e){return !e.cb.checked&&(!q||e.label.toLowerCase().indexOf(q)>=0);});
    if(!items.length){pickList.appendChild(T.el('div',{'class':'cmp-none'},q?'No models match.':'All models are already selected.'));return;}
    items.forEach(function(e){
      var it=T.el('div',{'class':'cmp-item'});
      var sw=T.el('span',{'class':'sw'});sw.style.background=e.color;
      it.appendChild(sw);it.appendChild(document.createTextNode(e.label));
      it.onmousedown=function(ev){ev.preventDefault();e.cb.checked=true;pickInput.value='';fillPickList();draw();};
      pickList.appendChild(it);
    });
  }
  function buildPick(){
    if(pickHost){fillPickList();return;}
    pickHost=T.el('div',{'class':'cmp'});
    pickChips=T.el('div',{'class':'cmp-chips'});
    var swrap=T.el('div',{'class':'cmp-search'});
    pickInput=T.el('input',{type:'text',placeholder:'Search models, e.g. Gemini',autocomplete:'off','aria-label':'Search models to add'});
    pickList=T.el('div',{'class':'cmp-list'});
    pickInput.addEventListener('focus',function(){fillPickList();pickList.classList.add('open');});
    pickInput.addEventListener('input',function(){fillPickList();pickList.classList.add('open');});
    pickInput.addEventListener('blur',function(){setTimeout(function(){pickList.classList.remove('open');},150);});
    document.addEventListener('click',function(e){if(!e.target.closest||!e.target.closest('.cmp-search'))pickList.classList.remove('open');});
    swrap.appendChild(pickInput);swrap.appendChild(pickList);
    pickHost.appendChild(pickChips);pickHost.appendChild(swrap);
    box.parentNode.insertBefore(pickHost,box);
  }
  setup(true);
}).catch(T.fail);
})();
