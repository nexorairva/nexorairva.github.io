/* Normativa pública: el staff sigue escribiendo texto plano; aquí solo se muestra mejor (párrafos, apartados y listas).
   Reglas (sin sintaxis nueva): línea en blanco = párrafo; «1.», «1)», «-», «•» = lista; línea corta sin punto final que empieza por «Artículo/Capítulo/Sección» o por número, en MAYÚSCULAS o acabada en «:» = apartado. */
function docRich(txt){
  const X=esc,mk=/^\s*(?:([-•*–])|(\d{1,3})[.)])\s+(.*)$/,hd=l=>{const s=l.trim();if(!s||s.length>90)return false;
    if(/^(art[íi]culo|cap[íi]tulo|secci[óo]n|t[íi]tulo|anexo)\b/i.test(s)&&!/[.;]$/.test(s))return true;
    if(/^\d{1,3}(\.\d{1,2})*[.)]?\s+\S/.test(s)&&!/[.;,]$/.test(s)&&s.length<=70)return true;
    if(s.length>=4&&s===s.toUpperCase()&&/[A-ZÁÉÍÓÚÑ]/.test(s)&&!/\d{3,}/.test(s))return true;
    return /:$/.test(s)&&s.length<=70};
  const blocks=String(txt||'').replace(/\r/g,'').split(/\n{2,}/).map(b=>b.replace(/^\n+|\n+$/g,'')).filter(b=>b.trim());let out='';
  blocks.forEach(b=>{const L=b.split('\n');
    if(L.length===1&&hd(L[0])&&!mk.test(L[0])||L.length===1&&hd(L[0])&&/^\d/.test(L[0].trim())&&L[0].trim().length<=70){out+=`<h3 class="dh">${X(L[0].trim())}</h3>`;return}
    let i=0;while(i<L.length){
      if(i===0&&L.length>1&&hd(L[0])&&(!mk.test(L[0])||(/^\d/.test(L[0].trim())&&!mk.test(L[1])))){out+=`<h3 class="dh">${X(L[0].trim())}</h3>`;i=1;continue}
      const m=mk.exec(L[i]);
      if(m){const num=!!m[2],items=[];let start=num?+m[2]:1;
        while(i<L.length){const q=mk.exec(L[i]);if(q&&!!q[2]===num){items.push(q[3]);i++}else if(items.length&&L[i].trim()&&!q){items[items.length-1]+='\n'+L[i].trim();i++}else break}
        out+=(num?`<ol class="dl" start="${start}">`:`<ul class="dl">`)+items.map(x=>`<li>${X(x).replace(/\n/g,'<br>')}</li>`).join('')+(num?'</ol>':'</ul>');continue}
      const p=[];while(i<L.length&&!mk.test(L[i])){p.push(L[i].trim());i++}
      out+=`<p class="dp">${p.map(X).join('<br>')}</p>`}});
  return out||`<p class="dp">${X(String(txt||''))}</p>`}
/* Índice de la página Normativa: desplaza hasta el apartado (los # de la web son rutas) */
A.nvgo=(id)=>{const e=document.getElementById(id);if(e)e.scrollIntoView({behavior:'smooth',block:'start'})};
