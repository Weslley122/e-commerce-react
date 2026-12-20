import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import expresso from '../../assets/abertura/expresso.png'
import conveniencia from '../../assets/abertura/conveniencia.png'
import { site } from '../../data/site'
import { marcarAberturaVista } from '../../lib/abertura'
import { useTravarRolagem } from '../../lib/rolagem'
import { criarDesenho, LINHAS, T } from './desenho'

// Internet lenta: se as imagens da marca não chegarem nesse tempo, a abertura começa assim mesmo
const ESPERA_MAXIMA = 1500

const carregar = (src) => {
  const img = new Image()
  img.src = src
  return img.decode().catch(() => {})
}

// Introdução que cobre o site ao entrar ou recarregar. Tocar na tela, em "Pular" ou
// apertar Esc vai direto para o site. Roda mesmo com "reduzir movimento", como o resto.
// aoRevelar: chamado quando o fundo escuro começa a sumir, para liberar a página de trás.
export default function Abertura({ aoRevelar }) {
  const intro = useRef(null)
  const pular = useRef(null)
  const [etapa, setEtapa] = useState('tocando') // tocando -> revelando -> fim
  useTravarRolagem(etapa === 'tocando')

  const revelar = useEffectEvent(() => {
    marcarAberturaVista()
    setEtapa('revelando')
    aoRevelar()
  })

  // Pinta o primeiro instante antes de aparecer, senão o logotipo pronto pisca na tela
  useLayoutEffect(() => {
    criarDesenho(intro.current).desenhar(0)
  }, [])

  useEffect(() => {
    const { medir, desenhar } = criarDesenho(intro.current)
    let quadro = 0
    let inicio = null // marcado no primeiro quadro: em aba de fundo, espera a pessoa chegar
    let partida = 0
    let revelou = false
    let cancelado = false

    const passo = (agora) => {
      inicio ??= agora - partida * 1000
      const t = (agora - inicio) / 1000
      desenhar(t)
      if (t >= T.revela && !revelou) {
        revelou = true
        revelar()
      }
      if (t < T.fim) quadro = requestAnimationFrame(passo)
      else setEtapa('fim')
    }

    const tocar = () => {
      if (cancelado || quadro) return
      medir()
      quadro = requestAnimationFrame(passo)
    }

    pular.current = () => {
      if (revelou) return
      cancelAnimationFrame(quadro)
      quadro = 0
      inicio = null
      partida = T.revela
      tocar()
    }

    const aoTeclar = (e) => e.key === 'Escape' && pular.current()
    const espera = setTimeout(tocar, ESPERA_MAXIMA)
    Promise.all([carregar(expresso), carregar(conveniencia)]).then(tocar)
    window.addEventListener('resize', medir)
    document.addEventListener('keydown', aoTeclar)

    return () => {
      cancelado = true
      clearTimeout(espera)
      cancelAnimationFrame(quadro)
      window.removeEventListener('resize', medir)
      document.removeEventListener('keydown', aoTeclar)
    }
  }, [])

  if (etapa === 'fim') return null

  return (
    <div
      ref={intro}
      className={`abertura ${etapa === 'revelando' ? 'abertura--revelando' : ''}`}
      onClick={() => pular.current?.()}
    >
      <div className="abertura__palco" data-parte="palco">
        <svg data-parte="logo" viewBox="0 0 720 137" role="img" aria-label={site.nome}>
          <defs>
            <clipPath id="abertura-topo">
              <rect data-parte="recorte-topo" x="216" y="0" width="504" height="100" />
            </clipPath>
            <clipPath id="abertura-base">
              <rect data-parte="recorte-base" x="216" y="95" width="504" height="45" />
            </clipPath>
          </defs>

          <g clipPath="url(#abertura-topo)">
            <image data-parte="imagem-topo" href={expresso} x="216" y="12" width="504" height="83" />
          </g>
          <g clipPath="url(#abertura-base)">
            <image data-parte="imagem-base" href={conveniencia} x="218" y="97" width="502" height="40" />
          </g>

          {/* O carrinho do favicon, em vetor, nas coordenadas 720x720 do ícone */}
          <g data-parte="carrinho">
            <g data-parte="faiscas" className="abertura__faiscas" opacity="0">
              <line />
              <line />
              <line />
              <line />
            </g>
            <g data-parte="linhas" className="abertura__linhas">
              {LINHAS.map(([x, y, w]) => (
                <rect key={y} x={x - w - 15} y={y - 15} width={w + 30} height="30" rx="15" />
              ))}
            </g>
            <g data-parte="corpo">
              <g fill="none" stroke="#fff" strokeLinecap="round" strokeLinejoin="round">
                <path
                  d="M268 212 H334 Q348 212 352 226 L396 376 Q402 396 422 396 H540 Q556 396 562 382 L614 266 H414"
                  strokeWidth="38"
                />
                <path d="M392 448 H548" strokeWidth="30" />
              </g>
              <g fill="#fff">
                <circle cx="425" cy="500" r="26" />
                <circle cx="512" cy="500" r="26" />
              </g>
            </g>
          </g>
        </svg>
      </div>

      {etapa === 'tocando' && (
        <button type="button" className="abertura__pular" aria-label="Pular abertura">
          Pular
        </button>
      )}
    </div>
  )
}
