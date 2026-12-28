// Reprodução de amostras gravadas. Música e ambientes continuam em streaming.
const relogioMare=(()=>{
 const buffers=new Map()
 let ctx,pronto=false
 const local=location.protocol==='file:'
 const cache=local?new Promise(resolve=>{
  const tag=document.createElement('script')
  tag.src='Audio/cache-local.js'
  tag.onload=tag.onerror=()=>resolve(window.mareArquivos)
  document.head.append(tag)
 }):Promise.resolve()
 async function iniciar(){
  if(ctx||!window.AudioContext)return
  try{
   ctx=new AudioContext({latencyHint:'interactive'})
   await ctx.resume()
   const dados=await cache
   const fila=[...new Set(Object.values(amostrasMare).flat())]
   async function ler(){
    while(fila.length){
     const f=fila.shift()
     try{
      const bytes=local?Uint8Array.from(atob(dados[f]),x=>x.charCodeAt(0)).buffer:await (await fetch('Audio/'+f)).arrayBuffer()
      buffers.set(f,await ctx.decodeAudioData(bytes))
     }catch{console.warn('Reprodução direta de',f)}
    }
   }
   await Promise.all(Array.from({length:4},ler))
   pronto=buffers.size===new Set(Object.values(amostrasMare).flat()).size
   if(dados)for(const f in dados)delete dados[f]
   delete window.mareArquivos
  }catch{console.warn('Reprodução direta dos efeitos')}
 }
 function criar(f,quando){
  const buffer=buffers.get(f)
  if(!buffer||ctx.state!=='running')return null
  const src=ctx.createBufferSource(),nivel=ctx.createGain()
  const corte=ctx.createGain()
  src.buffer=buffer;src.connect(corte);corte.connect(nivel);nivel.connect(ctx.destination)
  let fim=false,limite=0
  function encerrar(){
   if(fim)return
   fim=true;src.disconnect();corte.disconnect();nivel.disconnect();voz.onended?.()
  }
  const voz={
   currentTime:0,limitar(s){limite=s},
   set volume(x){nivel.gain.setValueAtTime(x,ctx.currentTime)},
   get volume(){return nivel.gain.value},
   pause(){if(!fim){src.stop();encerrar()}},
   async play(){
    src.onended=encerrar
    const t=ctx.currentTime+Math.max(0,quando-(typeof tempoJogo==='undefined'?performance.now():tempoJogo.agora()))/1000
    src.start(t,voz.currentTime)
    if(limite){
     corte.gain.setValueAtTime(1,t+limite-.025)
     corte.gain.linearRampToValueAtTime(0,t+limite)
     src.stop(t+limite)
    }
   }
  }
  return voz
 }
 function pausar(sim){
  if(ctx&&ctx.state!=='closed')(sim?ctx.suspend():ctx.resume()).catch(()=>{})
 }
 return {iniciar,criar,pausar,get pronto(){return pronto&&ctx.state==='running'}}
})()
