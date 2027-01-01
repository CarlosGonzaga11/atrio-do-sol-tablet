const fxSom=somMare.tocar
function familiaSom(u){
 const n=u.name
 if(/Morcego/.test(n))return 'morcego'
 if(/Ninheira|Corvo/.test(n))return 'asas'
 if(/Lesma|Sapo|Slime|Lodo|Gosma/i.test(n))return 'slime'
 if(/Sacerdote|Chama dos Mortos|Espectro|Fantasma|Carpideira|Alma|Arauto/i.test(n))return 'espectro'
 if(/Lobo|Colosso|Fera|Cervo|Serpente/.test(n))return 'fera'
 if(/Ósse|Osso|Esquelet|Vigia|Alabardeiro|Sentinela|Batedor/.test(n))return 'ossos'
 return 'golpe'
}
function passosSom(u){
 if(!u.evil)return fxSom('passo',u.agachado?.12:.36)
 if(!aVista(u)||!noQuadro(u.t))return
 const k=familiaSom(u)
 fxSom(k==='slime'?'slime':['morcego','asas'].includes(k)?'esquiva':'pesado',.18)
}
function ataqueSom(u,v,arte,emitir=fxSom){
 if(u.evil&&!aVista(u)&&!aVista(v))return
 const especial=arte&&({
  escudo:'bloqueio',corte:'espada',flecha:u.name==='Sentinela'?'gelo':'arco',fenda:'quebra',
  frasco:'gelo',lanca:'adaga',grade:'comporta',presas:'fera',sifao:'espectro',pena:'asas',
  osso:'explosao',teia:'esquiva',espiral:'fera',gota:'slime',chifre:'bloqueio',runa:'raio',
  caco:'gelo',brasa:'fogo',raiz:'madeira',lapide:'quebra',eco:'sino',eclipse:'energia',
  lagrima:'espectro',sal:'ossos',vela:'fogo',vidro:'gelo',pinca:'metal',fio:'adaga',lava:'explosao',alma:'espectro'
 })[arte.tipo]
 if(especial)return emitir(especial,.56)
 const arma=equipVisual(u)?.arma?.visual?.tipo
 const k=arma==='arco'||/Ivo|Arqueiro|Sentinela/.test(u.name)?'arco':
 /adaga|faca/.test(arma)?'adaga':u.name==='Maren'?'madeira':u.name==='Noa'?'energia':
 u.evil&&familiaSom(u)==='ossos'?'espada':u.evil?familiaSom(u):'espada'
 emitir(k,k==='arco'?.95:.54)
}
function feridaSom(u,forte=false,agendada=false){
 if(!aVista(u))return
 if(!u.hp){
  fxSom(u.evil?'morte':'queda',.78)
  if(u.evil)fxSom('critico',.38)
 }else if(!u.evil){
  if(!agendada)fxSom('dor',.66)
  if(u.hp<=u.max*.2)fxSom('folego',.32)
 }else if(!agendada){
  const familia=familiaSom(u)
  fxSom(forte?'critico':familia==='ossos'||familia==='slime'?familia:'golpe',.56)
 }
}
let proxMix=0,pisoDoSom
function mixJogo(now){
 if(!hero||now<proxMix)return
 proxMix=now+90
 const luta=combateAtivo()||!!fx?.v
 const tema=end?(end==='Vitória'?'vitoria':'derrota'):
 dialogo&&round===1?'menu':
 luta?(units.some(u=>u.hp&&u.evil&&(u.ativo||fx?.v===u||fx?.u===u)&&ehColosso(u))?'chefe':'combate'):
 dialogo||!units.some(u=>u.hp&&u.evil)||regiao(hero.t)?.id==='refugio'?'descanso':'explorar'
 const mudou=pisoDoSom!==undefined&&pisoDoSom!==andarAtual
 pisoDoSom=andarAtual
 somMare.atualizar(now,tema,!!(inventarioAberto||vendoEvolucao),!!tochaProxima(),mudou)
}


// Os tempos dos ataques comuns são os mesmos de cenaAtaque e desenharArte.
// Se o navegador pular quadros, emite só o último gesto vencido.
function solturaSom(g){
 return g.arte?240*.57:g.correntes?150:CORPO_LARGO[g.u.name]?.estalo||100
}
function sincronizarSom(g,ms,emitir=fxSom){
 if(g.somAtaque){
  const soltar=solturaSom(g)
  if(ms<soltar)return
  g.somAtaque=false
  if(g.correntes)emitir('comporta',.55)
  else ataqueSom(g.u,g.v,g.arte,emitir)
 }
 if(g.somEspecial===undefined)return
 const i=g.somEspecial,marcas=g.m.impacts
 let j=g.proximoSom||0
 while(j<marcas.length&&ms>=marcas[j]*1000-85)j++
 if(j===(g.proximoSom||0))return
 g.proximoSom=j
 const k=['raio','espada','fogo','esquiva','espada','adaga','adaga','energia'][i]
 if(i===0&&j===2&&g.raioEmitido)return
 if(i===0)g.raioEmitido=true
 emitir(j>1&&i===2?'madeira':j>1&&i===7?'espada':k,i===6?.37:.54)
}

// Congela as marcas da ação antes de desenhar o primeiro quadro.
// O relógio de áudio continua avançando enquanto o canvas está ocupado.
function programarGolpe(g){
 if(!relogioMare.pronto)return false
 const disparar=atraso=>(k,vol)=>fxSom(k,vol,'efeitos',g.time+atraso)
 if(g.somAtaque){
  const dur=g.animado?(g.arte||gestoDe(g.u)).preparo:240
  const instante=solturaSom(g)
  sincronizarSom(g,instante,disparar(dur*instante/240))
  if(!g.correntes)programarContato(g,g.v,g.d,dur)
 }else if(g.somEspecial!==undefined){
  for(const t of g.m.impacts){
   const ms=Math.max(0,t*1000-85)
   sincronizarSom(g,ms,disparar(ms))
  }
 }
 return true
}
// Apenas impactos não letais previsíveis. Reações condicionais continuam
// ligadas à resolução do dano, inclusive quando uma habilidade atinge uma área.
function programarContato(g,alvo,dano,ms){
 if(!alvo||!dano||alvo.hp<=dano||!aVista(alvo))return
 // A proteção pode zerar o dano ou mudar o alvo no quadro de contato.
 if(!alvo.evil&&[alvo.interpor,alvo.guardaOsso,alvo.veu,alvo.avanco,alvo.reforco].includes(round))return
 const tipo=familiaSom(alvo)
 const k=!alvo.evil?'dor':pelasCostas(g.u,alvo)?'critico':['ossos','slime'].includes(tipo)?tipo:'golpe'
 const cancelar=fxSom(k,alvo.evil?.56:.66,'efeitos',g.time+ms)
 if(cancelar){
  g.contatosSom??=new Map()
  g.contatosSom.set(alvo,cancelar)
 }
}
function programarPasso(g){
 if(!relogioMare.pronto)return
 const u=g.u
 if(u.evil&&(!aVista(u)||!noQuadro(g.b)))return
 const molhado=hidro&&imersao(u,g.b)>.3
 const k=molhado?'splash':!u.evil?'passo':({slime:'slime',morcego:'esquiva',asas:'esquiva'})[familiaSom(u)]||'pesado'
 fxSom(k,molhado?posicaoSom(g.b).v*.68:u.evil?.18:u.agachado?.12:.36,'efeitos',g.time+g.dur*.88)
 g.passoProgramado=true
}
function somComAtraso(k,ms,volume=.45,limiteMs=0){
 if(relogioMare.pronto)return fxSom(k,volume,'efeitos',(typeof tempoJogo==='undefined'?performance.now():tempoJogo.agora())+ms,limiteMs)
 else{
  const partidaAtual=epoch
  const cancelar=tempoJogo.depois(()=>{if(epoch===partidaAtual&&!document.hidden)fxSom(k,volume)},ms)
  return cancelar
 }
}
