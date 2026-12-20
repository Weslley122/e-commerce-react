import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Clock, Info, MessageCircle, Minus, Plus, ShoppingBag, Star, Trash, X } from 'lucide-react'
import { site } from '../../data/site'
import { SAIDA, chamarAtencao, useListaComSaida, usePresenca, usePrimeiraVolta } from '../../lib/animacao'
import { itensPorId, salvarUltimoPedido, useCarrinho } from '../../lib/carrinho'
import { linkWhatsapp, preco } from '../../lib/formato'
import { statusAgora, textoStatus } from '../../lib/horario'
import { useMesa } from '../../lib/mesa'
import { mensagemDoPedido, mesaDaUrl } from '../../lib/pedido'
import { useTravarRolagem } from '../../lib/rolagem'
import { CAMINHO_CARDAPIO, naPaginaDoCardapio } from '../../lib/rota'
import { servidorConfigurado } from '../../lib/servidor'
import Numero from '../Numero'
import Selo from '../Selo'
import Seletor from './Seletor'

// Sem o sistema de mesas, vale a mesa do QR Code ou a digitada aqui na sacola
const MESA_DO_QR = servidorConfigurado ? '' : mesaDaUrl()

const ID_LONG_NECK = 'long-neck'
const ID_BALDE = 'balde-long-neck'
const NO_BALDE = 6

// Os dados do formulário ficam aqui fora do painel para não se perderem
// quando o cliente fecha a sacola e volta ao cardápio.
export default function Sacola() {
  const { aberta, fechar, limpar } = useCarrinho()
  const [form, setForm] = useState({ mesa: MESA_DO_QR, nome: '', observacao: '', maior18: false })
  const [enviado, setEnviado] = useState(false)

  // Os itens entram em sequência só na primeira vez que a sacola abre. Quem volta para
  // conferir o pedido já sabe o que tem ali e quer ver tudo de uma vez.
  const [jaAbriu, setJaAbriu] = useState(false)

  // "Fazer outro pedido" esvazia a sacola só depois que o painel saiu, para a tela de
  // pedido pronto não virar "sacola vazia" no meio da saída
  const [recomecar, setRecomecar] = useState(false)
  const { montado, saindo } = usePresenca(aberta, SAIDA.sacola, () => {
    if (!recomecar) return
    setRecomecar(false)
    setEnviado(false)
    setForm((f) => ({ ...f, observacao: '', maior18: false }))
    limpar()
  })

  if (!montado) return null
  return (
    <Painel
      form={form}
      setForm={setForm}
      enviado={enviado}
      setEnviado={setEnviado}
      saindo={saindo}
      emSequencia={!jaAbriu}
      fechar={() => {
        setJaAbriu(true)
        fechar()
      }}
      aoRecomecar={() => setRecomecar(true)}
    />
  )
}

function Painel({ form, setForm, enviado, setEnviado, saindo, emSequencia, fechar, aoRecomecar }) {
  const { linhas, totalItens, total, temAlcool } = useCarrinho()
  const naTela = useListaComSaida(linhas, { emSequencia, duracao: SAIDA.linha })
  const campoMesa = useRef(null)
  const campoIdade = useRef(null)
  const { ativo: mesaComTrava, sessao, conferir, abrirCheckin, sair, registrarPedido } = useMesa()
  const [status] = useState(() => statusAgora(site.horarios))

  // A loja pode ter liberado a mesa enquanto o cliente escolhia
  useEffect(() => {
    conferir()
  }, [conferir])

  // Na saída a página de trás já volta a rolar, sem esperar a animação
  useTravarRolagem(!saindo)

  // Esc fecha
  useEffect(() => {
    const aoTeclar = (e) => e.key === 'Escape' && fechar()
    document.addEventListener('keydown', aoTeclar)
    return () => document.removeEventListener('keydown', aoTeclar)
  }, [fechar])

  const campo = (nome) => (e) => {
    const valor = e.target.type === 'checkbox' ? e.target.checked : e.target.value
    setForm((f) => ({ ...f, [nome]: valor }))
  }

  const mesa = mesaComTrava ? (sessao ? String(sessao.mesa) : '') : form.mesa.trim()

  function confirmarMesa() {
    fechar()
    abrirCheckin(true)
  }

  // O que falta para enviar, na ordem. Com "acao", o botão do rodapé vira esse próximo passo
  // e leva a pessoa até ele, em vez de ficar apagado sem dizer por quê.
  const pendencias = []
  if (!mesa && mesaComTrava) {
    pendencias.push({ texto: 'Confirme a sua mesa para enviar.', acao: 'Confirmar mesa' })
  } else if (!mesa) {
    pendencias.push({ texto: 'Informe o número da mesa para enviar.', acao: 'Informar a mesa', campo: 'mesa' })
  }
  if (temAlcool && !form.maior18) {
    pendencias.push({
      texto: 'Confirme que tem 18 anos ou mais para enviar.',
      acao: 'Confirmar idade',
      campo: 'idade',
    })
  }
  if (!site.whatsapp) pendencias.push({ texto: 'O WhatsApp da loja ainda não foi configurado.' })
  const pendencia = pendencias[0]

  function resolverPendencia() {
    if (pendencia.campo === 'mesa') chamarAtencao(campoMesa.current)
    else if (pendencia.campo === 'idade') chamarAtencao(campoIdade.current)
    else confirmarMesa()
  }

  const link =
    !pendencia && linhas.length > 0
      ? linkWhatsapp(
          site.whatsapp,
          mensagemDoPedido({
            linhas,
            total,
            mesa,
            codigo: sessao?.codigo,
            nome: form.nome.trim(),
            observacao: form.observacao.trim(),
          }),
        )
      : null

  // O botão de enviar só "acorda" quando a última pendência é resolvida com a sacola aberta
  const [abriuPronta] = useState(Boolean(link))

  function novoPedido() {
    aoRecomecar()
    fechar()
  }

  return (
    <div className={`sacola ${saindo ? 'sacola--saindo' : ''}`} inert={saindo}>
      <div className="sacola__fundo" onClick={fechar} />

      <aside className="sacola__painel" role="dialog" aria-modal="true" aria-labelledby="sacola-titulo">
        <header className="sacola__topo">
          <div>
            <h2 id="sacola-titulo">Sua sacola</h2>
            {totalItens > 0 && !enviado && <span>{totalItens === 1 ? '1 item' : `${totalItens} itens`}</span>}
          </div>
          <button type="button" className="icone-botao" onClick={fechar} aria-label="Fechar sacola" autoFocus>
            <X size={20} />
          </button>
        </header>

        {enviado ? (
          <PedidoPronto mesa={mesa} totalItens={totalItens} total={total} link={link} novoPedido={novoPedido} />
        ) : linhas.length === 0 ? (
          <div className="sacola__estado">
            <ShoppingBag size={40} strokeWidth={1.5} className="sacola__estado-icone" />
            <h3>Sua sacola está vazia</h3>
            <p>Escolha no cardápio e toque em adicionar.</p>
            {naPaginaDoCardapio ? (
              <button type="button" className="botao botao--laranja" onClick={fechar}>
                Voltar ao cardápio
              </button>
            ) : (
              <a href={CAMINHO_CARDAPIO} className="botao botao--laranja">
                Ver cardápio
              </a>
            )}
          </div>
        ) : (
          <>
            <div className="sacola__corpo">
              <ul className="sacola__linhas">
                {naTela.map((l) => (
                  <Linha key={l.chave} linha={l} />
                ))}
              </ul>

              <SugestaoBalde />

              <div className="sacola__form">
                {mesaComTrava ? (
                  sessao ? (
                    <div className="sacola__mesa">
                      <p>
                        Mesa <strong>{sessao.mesa}</strong>
                      </p>
                      <span>Código {sessao.codigo}</span>
                      {/* Confirmou a mesa errada: esquece neste celular e abre a confirmação de novo,
                          que volta para a sacola quando terminar */}
                      <button
                        type="button"
                        className="sacola__mesa-trocar"
                        onClick={() => {
                          sair()
                          confirmarMesa()
                        }}
                      >
                        Trocar mesa
                      </button>
                    </div>
                  ) : (
                    <div className="sacola__mesa sacola__mesa--pendente">
                      <p>Confirme a sua mesa para a loja saber onde entregar.</p>
                      <button
                        type="button"
                        className="botao botao--contorno botao--pequeno"
                        onClick={confirmarMesa}
                      >
                        Confirmar mesa
                      </button>
                    </div>
                  )
                ) : MESA_DO_QR ? (
                  <p className="sacola__mesa">
                    Mesa <strong>{MESA_DO_QR}</strong>
                  </p>
                ) : (
                  <label className="campo" ref={campoMesa}>
                    <span>Número da mesa</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={3}
                      placeholder="Está no cartão da mesa"
                      value={form.mesa}
                      onChange={(e) => setForm((f) => ({ ...f, mesa: e.target.value.replace(/\D/g, '') }))}
                    />
                  </label>
                )}

                <label className="campo">
                  <span>
                    Seu nome <small>(opcional)</small>
                  </span>
                  <input type="text" maxLength={40} placeholder="Para separar a conta" value={form.nome} onChange={campo('nome')} />
                </label>

                <label className="campo">
                  <span>
                    Observação <small>(opcional)</small>
                  </span>
                  <textarea
                    rows={2}
                    maxLength={200}
                    placeholder="Ex.: caipirinha com pouco açúcar"
                    value={form.observacao}
                    onChange={campo('observacao')}
                  />
                </label>

                {temAlcool && (
                  <label className="checagem" ref={campoIdade}>
                    <input type="checkbox" checked={form.maior18} onChange={campo('maior18')} />
                    <span>Tenho 18 anos ou mais. O atendente pode pedir documento na entrega.</span>
                  </label>
                )}

                {!status.aberto && (
                  <p className="sacola__nota sacola__nota--alerta">
                    <Clock size={16} />
                    {textoStatus(status)}.
                  </p>
                )}
              </div>
            </div>

            <footer className="sacola__rodape">
              <div className="sacola__total">
                <span>Total</span>
                <strong>
                  <Numero valor={total}>{preco(total)}</Numero>
                </strong>
              </div>

              {link ? (
                <a
                  href={link}
                  target="_blank"
                  rel="noreferrer"
                  className={`botao botao--laranja botao--largo ${abriuPronta ? '' : 'botao--acordou'}`}
                  onClick={() => {
                    registrarPedido()
                    salvarUltimoPedido(linhas)
                    setEnviado(true)
                  }}
                >
                  <MessageCircle size={18} /> Enviar pedido pelo WhatsApp
                </a>
              ) : pendencia?.acao ? (
                <button type="button" className="botao botao--proximo botao--largo" onClick={resolverPendencia}>
                  {pendencia.acao} <ArrowRight size={18} />
                </button>
              ) : (
                <button type="button" className="botao botao--laranja botao--largo" disabled>
                  <MessageCircle size={18} /> Enviar pedido pelo WhatsApp
                </button>
              )}

              {pendencia ? (
                <p className="sacola__nota">{pendencia.texto}</p>
              ) : (
                <p className="sacola__nota">
                  <Info size={14} />
                  O pedido abre no WhatsApp da loja já escrito. Só falta tocar em enviar. O pagamento é no balcão: o
                  site nunca pede cartão, Pix ou senha.
                </p>
              )}

              <p className="sacola__nota sacola__legal">
                Ao enviar, você concorda com os{' '}
                <a href="/termos" target="_blank" rel="noreferrer">
                  termos de uso
                </a>{' '}
                e a{' '}
                <a href="/privacidade" target="_blank" rel="noreferrer">
                  política de privacidade
                </a>
                .
              </p>
            </footer>
          </>
        )}
      </aside>
    </div>
  )
}

// Fim do pedido, o momento que fica na memória: o laranja toma o painel a partir do botão de
// enviar, o selo se desenha e o resumo entra linha por linha. O WhatsApp abre por cima do site
// na mesma hora, então tudo roda de novo, uma vez, quando a pessoa volta para esta aba.
function PedidoPronto({ mesa, totalItens, total, link, novoPedido }) {
  const voltou = usePrimeiraVolta()

  return (
    <div className="fim" key={voltou}>
      <Selo className="fim__selo" />
      <h3>Pedido pronto no WhatsApp</h3>
      <p>Confira a mensagem no WhatsApp e toque em enviar. A loja confirma o pedido por lá.</p>

      <dl className="fim__resumo">
        <div>
          <dt>Mesa</dt>
          <dd>{mesa}</dd>
        </div>
        <div>
          <dt>{totalItens === 1 ? 'Item' : 'Itens'}</dt>
          <dd>{totalItens}</dd>
        </div>
        <div>
          <dt>Total no balcão</dt>
          <dd>{preco(total)}</dd>
        </div>
      </dl>

      <div className="fim__acoes">
        <button type="button" className="botao fim__principal" onClick={novoPedido}>
          Fazer outro pedido
        </button>
        <a href={link ?? undefined} target="_blank" rel="noreferrer" className="botao fim__secundario">
          Abrir o WhatsApp de novo
        </a>
      </div>

      {site.avaliacaoGoogle && (
        <div className="fim__avaliar">
          <p>Gostou de pedir pela mesa? Uma avaliação no Google ajuda mais gente a achar a loja.</p>
          <a href={site.avaliacaoGoogle} target="_blank" rel="noreferrer" className="botao fim__secundario">
            <Star size={16} /> Avaliar no Google
          </a>
        </div>
      )}
    </div>
  )
}

// Conta do balde, ou null quando ele não compensa ou já está na sacola
function contaDoBalde(linhas) {
  const avulsa = itensPorId.get(ID_LONG_NECK)
  const balde = itensPorId.get(ID_BALDE)
  if (!avulsa || !balde || linhas.some((l) => l.id === ID_BALDE)) return null

  const avulsas = linhas.filter((l) => l.id === ID_LONG_NECK)
  const qtd = avulsas.reduce((soma, l) => soma + l.qtd, 0)
  if (qtd < NO_BALDE - 1) return null

  // Quanto o cliente paga hoje pelas long necks que vão sair da sacola, e a diferença para o balde
  const trocadas = Math.min(qtd, NO_BALDE)
  const hoje = trocadas * avulsa.preco
  const diferenca = balde.preco - hoje

  if (diferenca < 0) {
    return {
      avulsas,
      trocadas,
      texto: `${trocadas} long necks avulsas saem ${preco(hoje)}. O balde traz ${NO_BALDE}, com gelo, por ${preco(balde.preco)}: ${preco(-diferenca)} a menos.`,
    }
  }
  if (qtd < NO_BALDE && diferenca <= avulsa.preco) {
    return {
      avulsas,
      trocadas,
      texto: `Suas ${qtd} long necks saem ${preco(hoje)}. Por mais ${preco(diferenca)}, o balde traz ${NO_BALDE}, com gelo.`,
    }
  }
  return null
}

// Com 5 ou mais long necks avulsas na sacola, mostra a conta do balde (6 com gelo) usando os
// preços do cardápio e troca na hora. Some se o balde não compensar ou se já estiver na sacola.
function SugestaoBalde() {
  const { linhas, adicionar, mudarQuantidade, qtdDe } = useCarrinho()
  const balde = itensPorId.get(ID_BALDE)
  const [marca, setMarca] = useState(balde?.opcoes?.[0] ?? null)

  const conta = contaDoBalde(linhas)
  const { montado, saindo } = usePresenca(Boolean(conta), SAIDA.cartao)

  // Guarda o último texto, para ele continuar ali enquanto o cartão recolhe
  const [texto, setTexto] = useState(conta?.texto)
  if (conta && conta.texto !== texto) setTexto(conta.texto)

  if (!montado) return null

  function trocar() {
    let falta = conta.trocadas
    for (const l of conta.avulsas) {
      if (falta === 0) break
      const tira = Math.min(l.qtd, falta)
      mudarQuantidade(l.chave, -tira)
      falta -= tira
    }
    adicionar(ID_BALDE, marca)
  }

  return (
    <div className={`recolhe ${saindo ? 'recolhe--saindo' : ''}`} inert={saindo}>
      <div className="recolhe__dentro">
        <section className="sugestao" aria-labelledby="sugestao-titulo">
          <h3 id="sugestao-titulo">Leve no balde</h3>
          <p>{texto}</p>
          <div className="sugestao__acao">
            {balde.opcoes && (
              <Seletor
                opcoes={balde.opcoes}
                valor={marca}
                aoMudar={setMarca}
                rotulo="Marca do balde"
                qtdDe={(o) => qtdDe(ID_BALDE, o)}
              />
            )}
            <button type="button" className="botao botao--laranja" onClick={trocar}>
              Trocar pelo balde
            </button>
          </div>
        </section>
      </div>
    </div>
  )
}

function Linha({ linha }) {
  const { mudarQuantidade, remover } = useCarrinho()
  const { chave, item, opcao, qtd, subtotal, saindo, ordem } = linha

  return (
    <li className={`recolhe ${saindo ? 'recolhe--saindo' : ''}`} inert={saindo}>
      <div className="recolhe__dentro">
        <div className={`linha ${ordem === null ? '' : 'linha--entra'}`} style={{ '--ordem': ordem ?? 0 }}>
          <div className="linha__info">
            <strong>{item.nome}</strong>
            {opcao && <span className="linha__opcao">{opcao}</span>}
            <small>{preco(item.preco)} cada</small>
          </div>

          <div className="linha__lado">
            <strong>{preco(subtotal)}</strong>
            <div className="contador">
              <button
                type="button"
                onClick={() => (qtd === 1 ? remover(chave) : mudarQuantidade(chave, -1))}
                aria-label={qtd === 1 ? `Remover ${item.nome}` : `Diminuir ${item.nome}`}
              >
                {qtd === 1 ? <Trash size={15} /> : <Minus size={15} />}
              </button>
              <span aria-live="polite">
                <Numero valor={qtd} />
              </span>
              <button type="button" onClick={() => mudarQuantidade(chave, 1)} aria-label={`Aumentar ${item.nome}`}>
                <Plus size={15} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </li>
  )
}
