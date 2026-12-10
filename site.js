/* Shared helpers. Static page: reads only the public JSON in results/. Text is always set with textContent. */
var T={NS:'http://www.w3.org/2000/svg',PAL:['#059698','#E5352B','#F7A823','#434341','#7A5CC2','#2B7DE5']};
T.el=function(t,p,x){var e=document.createElement(t);if(p)for(var k in p)e.setAttribute(k,p[k]);if(x!=null)e.textContent=x;return e;};
T.svg=function(t,p){var e=document.createElementNS(T.NS,t);if(p)for(var k in p)e.setAttribute(k,p[k]);return e;};
T.col=function(s){return s>=0.9?'#059698':s>=0.7?'#F7A823':'#E5352B';};
T.fmt=function(s){return s==null?'no score':(Math.round(s*100)/100).toFixed(2);};
T.mean=function(a){a=a.filter(function(x){return x!=null;});return a.length?a.reduce(function(s,x){return s+x;},0)/a.length:null;};
T.get=function(u){return fetch(u,{cache:'no-store'}).then(function(r){if(!r.ok)throw new Error(u);return r.json();});};
T.chip=function(s){var c=T.el('span',{'class':'chip'},T.fmt(s));c.style.background=T.col(s);return c;};
T.clear=function(n){while(n.firstChild)n.removeChild(n.firstChild);};
T.param=function(k){var m=new RegExp('[?&]'+k+'=([^&]*)').exec(location.search);return m?decodeURIComponent(m[1].replace(/\+/g,' ')):null;};
T.when=function(d){return (d.generated_at||d.run_id).slice(0,16).replace('T',' ');};
/* all runs, oldest first */
T.load=function(){return T.get('results/index.json').then(function(ix){
  return Promise.all(ix.runs.map(function(f){return T.get('results/runs/'+f).catch(function(){return null;});}));
}).then(function(rs){rs=rs.filter(Boolean);rs.sort(function(a,b){return (a.generated_at||'')<(b.generated_at||'')?-1:1;});return rs;});};
/* A model is listed only when a run answered at least T.MIN questions. */
T.MIN=5;
/* label -> {run, model} for the most recent run that includes the model; na = models never answered enough */
T.latest=function(runs){var o={},order=[],seen={};runs.forEach(function(r){r.models.forEach(function(m){seen[m.label]=1;if(!(m.answered>=T.MIN))return;if(!o[m.label])order.push(m.label);o[m.label]={run:r,model:m};});});return {by:o,labels:order,na:Object.keys(seen).filter(function(l){return !o[l];}).sort()};};
T.qscores=function(run,label,topic,diff){return run.questions.filter(function(q){return (!topic||q.topic===topic)&&(!diff||q.difficulty===diff);}).map(function(q){return q.scores?q.scores[label]:null;});};
/* pass line for a question: its own line, else the run's field line, else the old global line */
T.qline=function(run,q){return q.threshold!=null?q.threshold:(run.field_threshold!=null?run.field_threshold:(run.pass_threshold!=null?run.pass_threshold:0.7));};
T.opts=function(sel,vals,all,cur){T.clear(sel);if(all)sel.appendChild(T.el('option',{value:''},all));vals.forEach(function(v){var o=T.el('option',{value:v},v);if(v===cur)o.selected=true;sel.appendChild(o);});};
T.uniq=function(runs,k){var s={};runs.forEach(function(r){r.questions.forEach(function(q){if(q[k])s[q[k]]=1;});});return Object.keys(s);};
T.bar=function(parent,label,val,n,color){var r=T.el('div',{'class':'bar'});r.appendChild(T.el('span',null,label+(n!=null?' (n='+n+')':'')));
  var s=T.svg('svg',{viewBox:'0 0 100 22',preserveAspectRatio:'none',role:'img','aria-label':label+' '+T.fmt(val)});
  s.appendChild(T.svg('rect',{width:100,height:22,rx:3,fill:'#E3E3E0'}));
  if(val!=null)s.appendChild(T.svg('rect',{width:Math.max(0,Math.min(1,val))*100,height:22,rx:3,fill:color||T.col(val)}));
  r.appendChild(s);r.appendChild(T.el('span',{'class':'v'},T.fmt(val)));parent.appendChild(r);};
T.mlink=function(label){var a=T.el('a',{'class':'mlink',href:'model.html?m='+encodeURIComponent(label)},label);return a;};
T.fail=function(){var i=document.getElementById('intro');if(i)i.textContent='Results could not be loaded right now.';};


(function(){
  var next=0,active,position;
  window.addEventListener('resize',function(){if(position)position();});
  window.addEventListener('scroll',function(){if(position)position();},{capture:true,passive:true});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&active)active();});
  T.addSource=function(parent,m){
    if(!m||m.source!=='web_app') return;
    var wrap=T.el('span',{'class':'source-web'}), id='source-note-'+(++next);
    var b=T.el('button',{'class':'source-button',type:'button','aria-label':'Web app collection details for '+m.label,'aria-controls':id,'aria-expanded':'false'});
    var glyph=T.svg('svg',{viewBox:'0 0 20 20','aria-hidden':'true'});
    glyph.appendChild(T.svg('rect',{x:2.5,y:3,width:15,height:13,rx:2}));
    glyph.appendChild(T.svg('path',{d:'M3 7.3h14'}));
    b.appendChild(glyph);b.appendChild(document.createTextNode('Web'));
    var p=T.el('span',{'class':'source-panel',id:id,hidden:''});
    p.appendChild(T.el('strong',null,'Collected via web app'));
    p.appendChild(T.el('span',null,m.label));
    if(m.collected||m.account)p.appendChild(T.el('span',null,[m.collected,m.account?m.account[0].toUpperCase()+m.account.slice(1)+' account':''].filter(Boolean).join(' · ')));
    if(m.search_note&&m.search_note.includes('search on'))p.appendChild(T.el('span',{'class':'source-search'},m.search_note.split(', ').pop().replace(/^s/,'S')));
    var locked=false;
    function close(){p.hidden=true;b.setAttribute('aria-expanded','false');locked=false;if(active===close){active=null;position=null;}}
    function open(){if(active&&active!==close)active();active=close;p.hidden=false;b.setAttribute('aria-expanded','true');position=place;place();}
    function place(){if(!b.isConnected){close();return;}var r=b.getBoundingClientRect(),w=p.offsetWidth,h=p.offsetHeight;p.style.left=Math.max(12,Math.min(innerWidth-w-12,r.left))+'px';p.style.top=Math.max(6,r.bottom+6+h<innerHeight?r.bottom+6:r.top-h-6)+'px';}
    b.addEventListener('pointerenter',function(e){if(e.pointerType==='mouse')open();});
    wrap.addEventListener('pointerleave',function(e){if(e.pointerType==='mouse'&&!locked&&document.activeElement!==b)close();});
    b.addEventListener('focus',function(){if(matchMedia('(hover:hover)').matches)open();});
    b.addEventListener('blur',function(){if(!locked)close();});
    b.addEventListener('click',function(){if(locked){close();}else{open();locked=true;}});
    document.addEventListener('pointerdown',function(e){if(active===close&&!wrap.contains(e.target))close();});
    wrap.appendChild(b);wrap.appendChild(p);parent.appendChild(wrap);
  };
})();
