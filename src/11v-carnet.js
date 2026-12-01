/* ----- Carné de piloto: foto tamaño carnet (3:4). Se guarda reducida en la parte privada del perfil ----- */
function pfotoFit(file){return new Promise(res=>{if(!file||!/^image\//.test(file.type)||file.size>15e6)return res(null);const fr=new FileReader();fr.onerror=()=>res(null);fr.onload=()=>{const im=new Image();im.onerror=()=>res(null);im.onload=()=>{const W=240,H=320,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,W,H);
  const k=Math.max(W/im.width,H/im.height),w=im.width*k,h=im.height*k;x.imageSmoothingQuality='high';x.drawImage(im,(W-w)/2,(H-h)/2,w,h);let q=.82,d=c.toDataURL('image/jpeg',q);while(d.length>60000&&q>.4){q-=.1;d=c.toDataURL('image/jpeg',q)}res(d)};im.src=fr.result};fr.readAsDataURL(file)})}
Object.assign(A,{pfoto:()=>{const i=document.getElementById('pfoto-in');if(i)i.click()},
 pfotoDel:()=>{const p=me();if(!p)return;delete p.photo;save();render();toast(t('Foto eliminada','Photo removed'))}});
document.addEventListener('change',async e=>{const x=e.target;if(x.id!=='pfoto-in'||!x.files||!x.files[0])return;const d=await pfotoFit(x.files[0]);x.value='';
  if(!d){toast(t('No se pudo leer la imagen. Usa un JPG, PNG o WebP.','Could not read the image. Use a JPG, PNG or WebP.'));return}
  const p=me();if(!p)return;p.photo=d;save();render();toast(t('Foto guardada','Photo saved'))});
