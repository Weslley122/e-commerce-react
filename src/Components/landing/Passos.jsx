import { useEffect, useRef, useState } from 'react'
import Celular from '../Celular'

const passos = [
  {
    titulo: 'Escaneie o QR Code',
    texto: 'Aponte a câmera para o QR Code da mesa e confirme que está nela. Quem chega com você entra com o código da mesa.',
  },
  {
    titulo: 'Monte a sacola',
    texto: 'Escolha os itens, gelada ou natural, e ajuste as quantidades. Dá para colocar seu nome e uma observação.',
  },
  {
    titulo: 'Envie pelo WhatsApp',
    texto: 'O pedido abre no WhatsApp da loja já escrito. Você toca em enviar e a loja confirma por lá.',
  },
]

// Quanto tempo cada cena do celular fica na tela, em ms: os três passos e o agradecimento no fim
const DURACOES = [3200, 4400, 3900, 3800]

// O celular mostra os passos em sequência e volta ao começo. Só roda enquanto está
// na tela; cada vez que reaparece, recomeça do passo 1. Roda completa mesmo com
// "reduzir movimento" ligado, como o resto do site.
// esperar: ainda atrás da abertura do site; só começa quando a pessoa puder ver.
function useDemonstracao(esperar) {
  const palco = useRef(null)
  const [estado, setEstado] = useState({ cena: 0, rodada: 0, rodando: false })

  useEffect(() => {
    if (esperar) return
    const observador = new IntersectionObserver(
      ([entrada]) => {
        setEstado((e) => {
          if (entrada.isIntersecting) return e.rodando ? e : { ...e, cena: 0, rodada: e.rodada + 1, rodando: true }
          return { ...e, rodando: false }
        })
      },
      { threshold: 0.3 },
    )
    observador.observe(palco.current)
    return () => observador.disconnect()
  }, [esperar])

  useEffect(() => {
    if (!estado.rodando) return
    const id = setTimeout(
      () => setEstado((e) => ({ ...e, cena: (e.cena + 1) % DURACOES.length })),
      DURACOES[estado.cena],
    )
    return () => clearTimeout(id)
  }, [estado.rodando, estado.cena, estado.rodada])

  const modo = estado.rodando ? 'rodando' : 'pausado'

  return { palco, modo, ...estado }
}

// Primeira seção da página inicial: o título é o h1, e o respiro de cima conta o cabeçalho fixo
export default function Passos({ esperar = false }) {
  const { palco, modo, cena, rodada } = useDemonstracao(esperar)

  return (
    <section className="secao secao--primeira" id="como-funciona">
      {/* No computador: título e passos à esquerda, celular à direita */}
      <div className="container passos__grade">
        <div className="secao__cabeca passos__cabeca">
          <h1>Três passos, do QR Code ao pedido na mesa.</h1>
        </div>

        <div className="passos__palco" ref={palco}>
          <Celular cena={cena} modo={modo} rodada={rodada} />
        </div>

        {/* O passo que está no celular fica aceso, com uma barra marcando o tempo da cena
            na linha embaixo dele */}
        <ol className="passos passos--demo">
          {passos.map((p, i) => {
            let estadoPasso = ''
            if (i === cena) estadoPasso = 'passos__item--ativo'
            else if (i < cena) estadoPasso = 'passos__item--feito'

            return (
              <li key={p.titulo} className={estadoPasso}>
                <span className="passos__numero">{i + 1}</span>
                <h3>{p.titulo}</h3>
                <p>{p.texto}</p>
                {i === cena && modo === 'rodando' && (
                  <span
                    key={`${rodada}-${cena}`}
                    className="passos__barra"
                    style={{ animationDuration: `${DURACOES[cena]}ms` }}
                  />
                )}
              </li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}
