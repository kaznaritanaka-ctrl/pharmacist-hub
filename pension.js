(() => {
  const el = id => document.getElementById(id);
  const graph = el('graph'), ctx = graph.getContext('2d');
  const starts = [60,65,70,75], factors = [.76,1,1.42,1.84];
  const colors = ['a','b','c','d'].map(k=>'var(--'+k+')');
  const fmt = x => Math.round(x).toLocaleString('ja-JP');
  const avg = 83.86, female = 89.07;
  let series, annual, age, left, width;
  function at(a) {
    const m=(a-60)*12, i=Math.floor(m);
    return series.map(row=>row[i]+(m-i)*(row[Math.min(i+1,480)]-row[i]));
  }
  function recalc(){
    const base=el('base'), r=+el('rate').value;
    el('pct').textContent=r.toFixed(1)+'%';
    const valid=base.value && base.validity.valid;
    el('hint').textContent=valid?'':'年額は1〜9,999万円の整数で入力してください。仮に200万円で表示しています。';
    annual=factors.map(f=>f*(valid?+base.value:200));
    const growth=(1+r/100)**(1/12);
    series=annual.map((p,i)=>{
      const row=[0];
      for(let m=1;m<=480;m++) row.push(row[m-1]*growth+(m>60*i?p/12:0));
      return row;
    });
    el('key').innerHTML=starts.map((s,i)=>'<span style="color:'+colors[i]+'">● '+s+'歳開始</span>').join('');
    const rows=[65,70,75,80,avg,85,female,90,95,100];
    el('results').innerHTML='<thead><tr><th>年齢</th>'+starts.map(s=>'<th>'+s+'歳開始</th>').join('')+'</tr></thead><tbody>'+rows.map(a=>{
      const v=at(a);
      return '<tr><th scope="row">'+(a===avg?'男 ':a===female?'女 ':'')+a+'歳</th>'+v.map(x=>'<td class="'+(x>=Math.max(...v)-1e-7?'best':'')+'">'+fmt(x)+'</td>').join('')+'</tr>';
    }).join('')+'</tbody>';
    const changes=[];
    let first=0;
    for(let m=1;m<=480;m++){
      const v=series.map(row=>row[m]), hi=Math.max(...v);
      if(hi>v[first]+1e-7){
        first=v.indexOf(hi);
        changes.push((60+Math.floor(m/12))+'歳'+(m%12?m%12+'カ月':'')+'で'+starts[first]+'歳開始');
      }
    }
    el('winner').textContent=changes.length?'残高が最大になるのは、当初は60歳開始。その後は'+changes.join('、')+'に交代します（月末時点で判定）。':'100歳まで60歳開始の残高が最大です。';
    select();
  }
  function select(){
    age=+el('age').value;
    el('years').textContent=age+'歳';
    for(const [id,a] of [['avg',avg],['female',female]]) el(id).setAttribute('aria-pressed',String(age===a));
    const v=at(age);
    el('totals').innerHTML=v.map((x,i)=>'<div class="'+(x>=Math.max(...v)-1e-7?'best':'')+'"><b style="color:'+colors[i]+'">'+starts[i]+'歳開始</b><strong>'+fmt(x)+' 万円</strong><small>年金年額 '+Number(annual[i].toFixed(2))+'万円</small></div>').join('');
    draw();
  }
  function draw(){
    const w=graph.clientWidth,h=graph.clientHeight,d=devicePixelRatio||1;
    graph.width=w*d;graph.height=h*d;ctx.scale(d,d);
    const style=getComputedStyle(graph);
    const color=k=>style.getPropertyValue('--'+k).trim();
    const max=Math.max(...at(100));
    const unit=10**Math.floor(Math.log10(max/5));
    const step=[1,2,2.5,5,10].find(x=>x*unit>=max/6)*unit;
    const top=Math.ceil(max/step)*step;
    ctx.font='11px sans-serif';
    left=ctx.measureText(fmt(top)).width+10;width=w-left-15;
    const X=a=>left+width*(a-60)/40,Y=v=>h-29-(h-69)*v/top;
    function line(x,y,u,v,c){
      ctx.strokeStyle=c;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
    }
    ctx.fillStyle=color('text-soft');ctx.textAlign='right';
    for(let i=0;i<=Math.round(top/step);i++){
      const y=Y(i*step);
      line(left,y,w-15,y,color('line-strong'));ctx.fillText(fmt(i*step),left-6,y+4);
    }
    ctx.textAlign='center';
    for(let a=60;a<=100;a+=width<240?10:5)ctx.fillText(a+'歳',X(a),h-9);
    ctx.textAlign='right';
    ctx.fillText('男性 83.86歳',X(avg),16);
    ctx.fillText('女性 89.07歳',X(female)+11,30);
    ctx.setLineDash([4,4]);
    for(const mark of [avg,female]) line(X(mark),34,X(mark),Y(0),color('text-soft'));
    ctx.setLineDash([]);
    if(age!==avg && age!==female)line(X(age),34,X(age),Y(0),color('text-soft'));
    series.forEach((row,i)=>{
      // Resolve light-dark() through the legend's computed text color.
      const ink=getComputedStyle(el('key').children[i]).color;
      ctx.strokeStyle=ink;ctx.lineWidth=2.6;ctx.beginPath();
      for(let m=i*60;m<=480;m++)ctx.lineTo(X(60+m/12),Y(row[m]));
      ctx.stroke();
      if(age>=starts[i]){
        ctx.fillStyle=ink;ctx.beginPath();ctx.arc(X(age),Y(at(age)[i]),4,0,Math.PI*2);ctx.fill();
      }
    });
  }
  function point(e){
    const t=(e.clientX-graph.getBoundingClientRect().left-left)/width;
    el('age').value=Math.max(60,Math.min(100,60+40*t)).toFixed(2);select();
  }
  graph.onpointerdown=e=>{graph.setPointerCapture(e.pointerId);point(e)};
  graph.onpointermove=e=>{if(graph.hasPointerCapture(e.pointerId))point(e)};
  el('rate').oninput=el('base').oninput=recalc;
  el('age').oninput=select;
  el('avg').onclick=()=>{el('age').value=avg;select()};
  el('female').onclick=()=>{el('age').value=female;select()};
  recalc();
  new ResizeObserver(draw).observe(graph);
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change',draw);
})();
