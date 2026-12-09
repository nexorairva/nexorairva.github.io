/* Normativa pública: el staff sigue escribiendo texto plano; aquí solo se muestra mejor (párrafos, apartados y listas).
   Reglas (sin sintaxis nueva): línea en blanco = párrafo; «1.», «1)», «-», «•» = lista; línea corta sin punto final que empieza por «Artículo/Capítulo/Sección» o por número, en MAYÚSCULAS o acabada en «:» = apartado. */
function docRich(txt){
  const X=esc,mk=/^\s*(?:([-•*–])|(\d{1,3})[.)])\s+(.*)$/,nomk=l=>!mk.test(l);
  const strong=l=>{const s=l.trim();if(!s||s.length>90||mk.test(l))return false;
    if(/^(art[íi]culo|cap[íi]tulo|secci[óo]n|t[íi]tulo|anexo)\b/i.test(s)&&!/[.;]$/.test(s))return true;
    if(s.length>=4&&s===s.toUpperCase()&&/[A-ZÁÉÍÓÚÑ]/.test(s)&&!/\d{3,}/.test(s))return true;
    return /:$/.test(s)&&s.length<=70};
  /* línea corta, sin punto ni dos puntos: subtítulo («Qué datos tratamos») */
  const short=l=>{const s=l.trim();return s.length>=3&&s.length<=70&&s.split(/\s+/).length<=10&&!/[.;,:!?)»"]$/.test(s)&&!/:/.test(s)&&!/^https?:/i.test(s)&&nomk(l)};
  const isH=l=>nomk(l)&&(strong(l)||short(l));
  const numH=(l,prev,next)=>{const m=mk.exec(l);if(!m||!m[2])return false;const s=l.trim();return s.length<=70&&!/[.;,:]$/.test(s)&&!(prev!=null&&mk.test(prev))&&next!=null&&nomk(next)&&next.trim()!==''&&!isH(next)};
  const L=String(txt||'').replace(/\r/g,'').split('\n');let out='',para=[],list=null;
  const fP=()=>{if(para.length)out+=`<p class="dp">${para.map(X).join('<br>')}</p>`;para=[]};
  const fL=()=>{if(list){const t=list.num?`<ol class="dl" start="${list.start}">`:'<ul class="dl">';out+=t+list.items.map(x=>`<li>${X(x).replace(/\n/g,'<br>')}</li>`).join('')+(list.num?'</ol>':'</ul>');list=null}};
  const head=(h,i)=>{fP();fL();const nx=L[i+1];out+=`<h3 class="dh${nx!=null&&isH(nx)?' dh1':''}">${X(h.trim())}</h3>`};
  for(let i=0;i<L.length;i++){const l=L[i];
    if(!l.trim()){fP();fL();continue}
    const m=mk.exec(l);
    if(m){if(numH(l,L[i-1],L[i+1])){head(l,i);continue}
      fP();const num=!!m[2];if(list&&list.num!==num)fL();if(!list)list={num,start:num?+m[2]:1,items:[]};list.items.push(m[3]);continue}
    if((!para.length&&isH(l))||strong(l)){head(l,i);continue}
    if(list&&!para.length&&(/^\s/.test(l)||/^[a-záéíóúñ(«"]/.test(l.trim()))){list.items[list.items.length-1]+='\n'+l.trim();continue}
    fL();para.push(l.trim())}
  fP();fL();
  return out||`<p class="dp">${X(String(txt||''))}</p>`}
/* Índice de la página Normativa: desplaza hasta el apartado (los # de la web son rutas) */
A.nvgo=(id)=>{const e=document.getElementById(id);if(e)e.scrollIntoView({behavior:'smooth',block:'start'})};
