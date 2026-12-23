(()=>{
const $=s=>document.querySelector(s), menu=$('#menu'),nav=$('nav');
function toggleMenu(on){menu.setAttribute('aria-expanded',on);nav.classList.toggle('open',on)}
menu.onclick=()=>toggleMenu(!nav.classList.contains('open'));
document.addEventListener('click',e=>{if(!menu.contains(e.target))toggleMenu(false)});
const dlg=$('#booking'),form=$('#request'),result=$('#summary'),copy=$('#copy');
function edit(){form.hidden=false;result.hidden=true}
document.querySelectorAll('.book').forEach(b=>b.onclick=e=>{e.preventDefault();edit();form.service.selectedIndex=Number(b.dataset.id??(form.service.options.length-1));dlg.showModal()});
$('.close').onclick=()=>dlg.close();$('#back').onclick=edit;
form.onsubmit=e=>{e.preventDefault();form.hidden=true;result.hidden=false;copy.textContent='Скопировать';$('#summary textarea').value=`Здравствуйте! Хочу записаться на сервис.\nАвтомобиль: ${form.model.value}\nУслуга: ${form.service.value}\n${form.comment.value}`};
copy.onclick=async()=>{let t=$('#summary textarea');t.select();try{await navigator.clipboard.writeText(t.value);copy.textContent='Скопировано'}catch{copy.textContent=document.execCommand('copy')?'Скопировано':'Выделено для копирования'}};
try{
 const saved=localStorage.getItem('werk-vehicle');
 if(saved){form.model.value=saved;form.remember.checked=true}
 form.remember.onchange=()=>{if(!form.remember.checked)localStorage.removeItem('werk-vehicle')};
 form.addEventListener('submit',()=>{if(form.remember.checked)localStorage.setItem('werk-vehicle',form.model.value.trim())})
}catch{}

const grid=$('#jobs');
function selected(){
 return [...grid.querySelectorAll('.job')].filter(node=>node.getClientRects().length).map(node=>node.id.slice(4))
}
function syncViewer(){
 const current=document.querySelector('.viewer:target');
 document.querySelectorAll('.zone video').forEach(v=>{
  if(current?.contains(v)){v.currentTime=0;v.play().catch(()=>{})}else v.pause()
 });
 if(!current)return;
 const ids=selected(),index=ids.indexOf(current.id.slice(5));
 if(index>=0&&current.id.startsWith('view-')){
  current.querySelector('.prev').href='#view-'+ids[(index-1+ids.length)%ids.length];
  current.querySelector('.next').href='#view-'+ids[(index+1)%ids.length];
  current.querySelector('.pager span').textContent=(index+1)+' / '+ids.length
 }
 current.querySelector('.dismiss').focus({preventScroll:true})
}
window.addEventListener('hashchange',syncViewer);syncViewer();
document.addEventListener('keydown',e=>{
 const item=document.querySelector('.viewer:target');if(!item)return;
 if(e.key==='Escape')item.querySelector('.dismiss').click();
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
  e.preventDefault();item.querySelector(e.key==='ArrowRight'?'.next':'.prev')?.click()
 }
});
let start;
document.addEventListener('touchstart',e=>{start=e.touches[0]},{passive:true});
document.addEventListener('touchend',e=>{
 const item=document.querySelector('.viewer:target'),end=e.changedTouches[0];if(!item||!start||!end)return;
 const dx=end.clientX-start.clientX;
 if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(end.clientY-start.clientY)*1.5)item.querySelector(dx<0?'.next':'.prev')?.click();
 start=null
},{passive:true});

})();