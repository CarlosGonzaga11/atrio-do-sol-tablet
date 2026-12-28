/* HTMLMediaElement funciona inclusive no lançamento local por file://. */
const somMare=(()=>{
 const padrao={geral:78,musica:38,efeitos:76,ambiente:32,mudo:false}
 const chave='mare.audio.v1',cfg={...padrao}
 try{
  const salvo=JSON.parse(localStorage.getItem(chave))
  for(const k of Object.keys(cfg))if(k==='mudo'?typeof salvo?.mudo==='boolean':Number.isFinite(salvo?.[k])&&salvo[k]>=0&&salvo[k]<=100)cfg[k]=salvo[k]
 }catch{}
 const vozes=new Set(),fundos=new Map(),ultimo={},pool=new Map()
 // Compensação por arquivo, em dB, medida em janelas de 50 ms.
 const balanco={
  knifeSlice:-4,knifeSlice2:-7,drawKnife1:15,drawKnife2:12,drawKnife3:8,
  cloth1:-6,cloth3:2,doorOpen_1:-8,doorOpen_2:-8,metalClick:4,metalLatch:-5,
  bookPlace2:-10,bookOpen:8,bookClose:-9,handleCoins:-3,handleCoins2:7,
  footstep01:-7,footstep03:-5,footstep05:-1,impactPunch:-7,impactPlank:-5,
  impactMining:-6,explosionCrunch:-6,forceField:-12,impactBell:-3,impactWood:-3,
  dor:-8,folego:-4,gota:-6,splash:-5,asas:-5,morte:4,fera:3,queda:-3
 }
 const espera={passo:130,botao:160,toque:160,folego:4200,dor:650,morte:720,
  fera:950,asas:550,morcego:620,espectro:880,slime:350,energia:400,splash:235,sino:1100}
 let pausado=false
 let iniciado=false,atual='',tempo=0,anterior='',desde=0,janela=false
 const ganho=c=>cfg.mudo||document.hidden?0:cfg.geral*cfg[c]/10000
 function ajustar(){
  for(const v of vozes)v.a.volume=Math.min(1,ganho(v.c)*v.vol)
  for(const v of fundos.values())v.a.volume=ganho(v.c)*v.vol
 }
 function arquivo(f){
  if(!pool.has(f))pool.set(f,new Audio('Audio/'+f))
  const a=pool.get(f)
  return a.paused?a:a.cloneNode()
 }
 function tocar(k,vol=.65,c='efeitos',quando=(typeof tempoJogo==='undefined'?performance.now():tempoJogo.agora()),limiteMs=0){
  if(pausado||!iniciado||!ganho(c))return
  const lista=amostrasMare[k],t=Math.max(quando,(typeof tempoJogo==='undefined'?performance.now():tempoJogo.agora())),u=ultimo[k]
  if(!lista||vol<.01||Math.abs(t-u?.t)<(espera[k]||85))return
  const iguais=[...vozes].filter(v=>v.k===k&&v.inicio<=t&&v.fim>t)
  if(iguais.length>=2){
   if(k!=='adaga'||t>(typeof tempoJogo==='undefined'?performance.now():tempoJogo.agora())+5)return
   iguais[0].a.pause();vozes.delete(iguais[0])
  }
  if(vozes.size>=10){
   if(vol<.5)return
   const velha=[...vozes].sort((a,b)=>a.a.volume-b.a.volume)[0]
   if(velha.a.volume>ganho(c)*vol)return
   velha.a.pause();vozes.delete(velha)
  }
  const op=lista.length>1?lista.filter(f=>f!==u?.f):lista
  const f=op[Math.floor(Math.random()*op.length)]
  ultimo[k]={t,f}
  const nome=f.split('/').pop().split('.')[0]
  const db=balanco[nome]??balanco[nome.split('_')[0]]??0
  const a=relogioMare.criar(f,t)||arquivo(f),v={a,k,c,inicio:t,fim:Infinity,vol:vol*10**(db/20)}
  vozes.add(v);a.volume=Math.min(1,ganho(c)*v.vol)
  a.currentTime=({knifeSlice:.062,drawKnife1:.06,cloth1:.074,cloth3:.035,miss:.055,
   creak1:.14,metalClick:.07,bookClose:.055,drawKnife3:.072,asas:.145,queda:.04,morte:.05,
   handleCoins:.035,handleCoins2:.035,clothBelt:.035,kill:.033})[nome]||0
  if((k==='adaga'||limiteMs)&&a.limitar){
   const dur=limiteMs||235
   v.fim=t+dur
   a.limitar(dur/1000)
  }
  a.onerror=a.onended=()=>vozes.delete(v)
  a.play().catch(()=>vozes.delete(v))
  return ()=>{if(vozes.delete(v))a.pause()}
 }
 function fundo(k,c){
  if(fundos.has(k))return
  const a=new Audio('Audio/'+(c==='musica'?'Musica/':'Ambiente/')+k+'.wav'),v={a,c,vol:0}
  a.loop=!['derrota','vitoria'].includes(k)
  a.volume=0;fundos.set(k,v)
  a.play().catch(()=>{if(fundos.get(k)===v)fundos.delete(k)})
 }
 function limpar(){
  for(const v of vozes)v.a.pause()
  vozes.clear()
  for(const id of Object.keys(ultimo))delete ultimo[id]
 }
 function cena(k){
  atual=k
  fundo(k,'musica')
  if(k!=='menu')fundo('caverna','ambiente')
 }
 function atualizar(now,k,aberta,tocha,mudouAndar){
  if(!iniciado||document.hidden)return
  if(mudouAndar){
   janela=aberta
   cena(k)
  }
  if(aberta!==janela){janela=aberta;tocar(aberta?'livro':'fechar')}
  if(k!==anterior){anterior=k;desde=now}
  if(k!==atual&&(now-desde>850||k==='vitoria'||k==='derrota'))cena(k)
  const local=atual!=='menu'&&(tocha?'tocha':'vento')
  if(local)fundo(local,'ambiente')
  const dt=Math.max(0,Math.min(.45,(now-tempo)/1000));tempo=now
  for(const [id,v] of fundos){
   const ativo=id===local||id===atual||id==='caverna'&&atual!=='menu'
   const teto=({vento:.4,tocha:.28,caverna:.63,chefe:.82,combate:.92})[id]||1
   v.vol=Math.max(0,Math.min(teto,v.vol+teto*(ativo?dt/1.6:-dt/1.2)))
   if(!ativo&&!v.vol){v.a.pause();v.a.removeAttribute('src');v.a.load();fundos.delete(id)}
  }
  ajustar()
  const musicas=[...fundos.values()].filter(v=>v.c==='musica')
  const total=musicas.reduce((n,v)=>n+v.vol,0)
  if(total>1)for(const v of musicas)v.a.volume/=total
 }
 function iniciar(){
  if(iniciado)return
  iniciado=true;relogioMare.iniciar();cena('menu')
  for(const k of ['passo','espada','golpe','botao','livro','arco'])arquivo(amostrasMare[k][0])
 }
 for(const tipo of ['keydown','pointerdown'])addEventListener(tipo,iniciar,{capture:true,once:true})
 document.addEventListener('visibilitychange',()=>{
  for(const v of fundos.values())if(pausado||document.hidden)v.a.pause();else if(!v.a.ended)v.a.play().catch(()=>{})
  if(document.hidden)limpar()
 })
 const painel=document.createElement('aside')
 painel.id='somMare'
 painel.innerHTML='<button aria-expanded="false" title="Configurações de áudio">♫ Áudio</button><section hidden><strong>ÁUDIO</strong></section>'
 document.body.append(painel)
 const sec=painel.lastChild,btn=painel.firstChild
 function abrir(sim){
  sec.hidden=!sim;btn.setAttribute('aria-expanded',sim)
  tocar(sim?'livro':'fechar')
 }
 btn.onclick=()=>abrir(sec.hidden)
 for(const [k,n] of Object.entries({geral:'Geral',musica:'Música',efeitos:'Efeitos',ambiente:'Ambiente',mudo:'Silenciar tudo'})){
  const l=document.createElement('label'),i=document.createElement('input'),o=document.createElement('output')
  i.type=k==='mudo'?'checkbox':'range';i.checked=cfg.mudo;i.value=cfg[k]
  function mostrar(){o.textContent=k==='mudo'?'':cfg[k]+'%'}
  i.oninput=()=>{
   cfg[k]=k==='mudo'?i.checked:+i.value;mostrar();ajustar()
   try{localStorage.setItem(chave,JSON.stringify(cfg))}catch{}
  }
  i.onchange=()=>tocar('metal')
  l.append(n,o,i);sec.append(l);mostrar()
 }
 for(const ev of ['pointerdown','mousedown','click','touchstart','wheel','keydown','keyup'])painel.addEventListener(ev,e=>{
  e.stopPropagation()
  if(e.key==='Escape'&&!sec.hidden){abrir(false);btn.focus()}
 })
 document.addEventListener('pointerdown',e=>{if(!painel.closest('dialog')&&!painel.contains(e.target)&&!sec.hidden)abrir(false)},true)
 btn.onmouseenter=()=>tocar('toque',.22)
 function pausar(sim){
  if(pausado===sim)return
  pausado=sim
  relogioMare.pausar(sim)
  for(const {a} of [...fundos.values(),...vozes]){
   if(!(a instanceof HTMLMediaElement))continue
   if(sim)a.pause()
   else if(!document.hidden&&!a.ended)a.play().catch(()=>{})
  }
 }
 return {tocar,atualizar,limpar,abrir,pausar,aberto:()=>!sec.hidden}
})()

