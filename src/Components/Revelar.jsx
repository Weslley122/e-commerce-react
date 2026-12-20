import { useEffect, useRef, useState } from 'react'

// Faz o bloco subir e aparecer de leve quando entra na tela, uma vez só.
// O movimento fica no CSS (.revelar) e roda mesmo com "reduzir movimento" ligado.
// atraso: em milissegundos, para escalonar blocos lado a lado.
// grupo: em vez do bloco, anima os filhos diretos, um depois do outro.
// imediato: aparece pronto, sem animar (resultados de busca, por exemplo).
export default function Revelar({ children, className = '', atraso = 0, grupo = false, imediato = false }) {
  const ref = useRef(null)
  const [visivel, setVisivel] = useState(imediato)

  useEffect(() => {
    if (imediato) return
    const observador = new IntersectionObserver(
      ([entrada]) => {
        if (entrada.isIntersecting) {
          setVisivel(true)
          observador.disconnect()
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -40px 0px' },
    )
    observador.observe(ref.current)
    return () => observador.disconnect()
  }, [imediato])

  return (
    <div
      ref={ref}
      className={`${grupo ? 'revelar-grupo' : 'revelar'} ${visivel || imediato ? 'revelar--visivel' : ''} ${imediato ? 'revelar--imediato' : ''} ${className}`}
      style={atraso ? { transitionDelay: `${atraso}ms` } : undefined}
    >
      {children}
    </div>
  )
}
