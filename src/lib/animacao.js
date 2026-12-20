import { useEffect, useEffectEvent, useState } from 'react'

// Quanto dura cada saída, em ms. Iguais às animações "-sai" do index.css: o React só tira
// o elemento da tela depois que ela termina. Sair é sempre mais rápido do que entrar.
export const SAIDA = { lista: 110, linha: 200, janela: 180, barra: 180, cartao: 240, sacola: 220 }

// Mantém o elemento na tela enquanto a animação de saída roda.
// saindo: hora de colocar a classe "--saindo" nele.
// aoSair: chamado quando ele já saiu da tela, se não tiver sido reaberto no meio.
export function usePresenca(aberto, duracao, aoSair) {
  const [montado, setMontado] = useState(aberto)
  if (aberto && !montado) setMontado(true)

  const terminar = useEffectEvent(() => {
    setMontado(false)
    aoSair?.()
  })

  useEffect(() => {
    if (aberto || !montado) return
    const id = setTimeout(terminar, duracao)
    return () => clearTimeout(id)
  }, [aberto, montado, duracao])

  return { montado: montado || aberto, saindo: montado && !aberto }
}

function mesclar(antes, agora) {
  const atuais = new Map(agora.map((l) => [l.chave, l]))
  const jaNaTela = new Set(antes.map((l) => l.chave))
  return [
    ...antes.map((l) =>
      atuais.has(l.chave) ? { ...atuais.get(l.chave), ordem: l.ordem } : { ...l, saindo: true },
    ),
    ...agora.filter((l) => !jaNaTela.has(l.chave)).map((l) => ({ ...l, ordem: 0 })),
  ]
}

// O mesmo para uma lista: quem foi removido fica mais um instante, marcado como "saindo".
// ordem: posição na entrada em sequência; null = já aparece no lugar, sem animar.
export function useListaComSaida(linhas, { emSequencia, duracao }) {
  const [base, setBase] = useState(linhas)
  const [naTela, setNaTela] = useState(() => linhas.map((l, i) => ({ ...l, ordem: emSequencia ? i : null })))

  if (base !== linhas) {
    setBase(linhas)
    setNaTela(mesclar(naTela, linhas))
  }

  const temSaindo = naTela.some((l) => l.saindo)
  useEffect(() => {
    if (!temSaindo) return
    const id = setTimeout(() => setNaTela((ls) => ls.filter((l) => !l.saindo)), duracao)
    return () => clearTimeout(id)
  }, [temSaindo, naTela, duracao])

  return naTela
}

// Conta a primeira volta para esta aba (0 ou 1). O WhatsApp abre por cima do site: sem isso,
// a animação do fim do pedido rodaria inteira sem ninguém ver.
export function usePrimeiraVolta() {
  const [voltou, setVoltou] = useState(0)

  useEffect(() => {
    if (voltou) return
    const aoMudar = () => document.visibilityState === 'visible' && setVoltou(1)
    document.addEventListener('visibilitychange', aoMudar)
    return () => document.removeEventListener('visibilitychange', aoMudar)
  }, [voltou])

  return voltou
}

// Leva a pessoa até o que falta preencher: rola, foca o campo e balança de leve com um
// contorno laranja. Só em resposta a um toque, nunca sozinho.
export function chamarAtencao(el) {
  if (!el) return
  el.querySelector('input, button')?.focus({ preventScroll: true })
  el.scrollIntoView({ block: 'center', behavior: 'smooth' })
  el.animate(
    [0, -7, 6, -4, 2, 0].map((x) => ({ transform: `translateX(${x}px)` })),
    { duration: 380, delay: 160, easing: 'ease-out' },
  )
  el.animate(
    [
      { outline: '2px solid rgba(235, 90, 36, 1)', outlineOffset: '6px' },
      { outline: '2px solid rgba(235, 90, 36, 1)', outlineOffset: '6px', offset: 0.6 },
      { outline: '2px solid rgba(235, 90, 36, 0)', outlineOffset: '6px' },
    ],
    { duration: 1400 },
  )
}
