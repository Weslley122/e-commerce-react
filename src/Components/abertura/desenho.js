// Desenho da abertura: o carrinho chega correndo, freia, revela a marca e sai em disparada.
// criarDesenho devolve desenhar(t), que pinta o instante t (em segundos) direto no SVG,
// sem passar pelo React, porque muda a cada quadro.

// Linhas de velocidade do favicon: [x da ponta direita, y, comprimento]
export const LINHAS = [
  [303, 275, 138],
  [320, 328, 217],
  [335, 382, 137],
]
const ORDEM = [1, 0, 2] // a linha do meio puxa, as outras vêm atrás

const FAISCAS = [
  [-0.3, 1],
  [-0.55, 0.8],
  [-0.15, 0.7],
  [-0.8, 0.55],
]

const SUMIR = 0.4 // o fundo escuro some revelando o site

// Linha do tempo, em segundos
export const T = {
  chega: [0.22, 1.02], // carrinho entra da esquerda e freia
  topo: [1.18, 1.68], // EXPRESSO aparece
  base: [1.42, 1.94], // CONVENIÊNCIA aparece
  recua: [2.56, 2.88], // antecipação: puxa para trás
  sai: [2.88, 3.36], // dispara para a direita
  revela: 3.22, // o site começa a aparecer por baixo
  fim: 3.22 + SUMIR,
}

const limitar = (v, a, b) => Math.min(b, Math.max(a, v))
const fase = (t, a, b) => limitar((t - a) / (b - a), 0, 1)
const outCubic = (p) => 1 - (1 - p) ** 3
const outQuart = (p) => 1 - (1 - p) ** 4
const inOutSine = (p) => -(Math.cos(Math.PI * p) - 1) / 2

export function criarDesenho(intro) {
  const parte = (nome) => intro.querySelector(`[data-parte="${nome}"]`)
  const palco = parte('palco')
  const logo = parte('logo')
  const carrinho = parte('carrinho')
  const corpo = parte('corpo')
  const linhas = [...parte('linhas').children]
  const faisca = parte('faiscas')
  const palavras = [
    { recorte: parte('recorte-topo'), imagem: parte('imagem-topo'), tempo: T.topo },
    { recorte: parte('recorte-base'), imagem: parte('imagem-base'), tempo: T.base },
  ]

  // De onde o carrinho vem e até onde vai, conforme a largura da tela (em unidades do logotipo)
  let xIni = -1400
  let xFim = 1400

  function medir() {
    const r = logo.getBoundingClientRect()
    const k = r.width / 720 || 1
    xIni = -(r.left / k) - 260
    xFim = (window.innerWidth - r.left) / k + 1000
  }

  // Posição horizontal do carrinho (0 = encaixado no logotipo)
  function posX(t) {
    if (t < T.chega[0]) return xIni
    if (t < T.chega[1]) return xIni + (12 - xIni) * outQuart(fase(t, ...T.chega))
    if (t < T.recua[0]) {
      // mola amortecida depois da freada
      const s = t - T.chega[1]
      return 12 * Math.exp(-7 * s) * Math.cos(13 * s)
    }
    if (t < T.sai[0]) return -16 * inOutSine(fase(t, ...T.recua))
    return -16 + (xFim + 16) * fase(t, ...T.sai) ** 2.6
  }

  const DT = 1 / 240
  const velocidade = (t) => (posX(t + DT) - posX(t - DT)) / (2 * DT)
  const aceleracao = (t) => (velocidade(t + DT) - velocidade(t - DT)) / (2 * DT)

  function desenharCarrinho(t, x) {
    const v = velocidade(t)
    carrinho.setAttribute('transform', `translate(${65 + x} 0) scale(.408) translate(-250 -192)`)

    // a freada mergulha a frente, a arrancada empina
    const giro = limitar(-aceleracao(t) * 0.0016, -9, 9)
    const pivo = giro >= 0 ? '512 526' : '425 526'
    const arrasto = limitar(-v * 0.0045, -16, 16)
    const pulo = -Math.abs(Math.sin(t * 46)) * limitar(Math.abs(v) * 0.004, 0, 7)
    corpo.setAttribute(
      'transform',
      `translate(0 ${pulo.toFixed(2)}) rotate(${giro.toFixed(2)} ${pivo}) translate(0 526) skewX(${arrasto.toFixed(2)}) translate(0 -526)`,
    )

    // as linhas esticam com a velocidade, com um pequeno atraso entre elas
    const encolhe = t > T.recua[0] && t < T.sai[0] ? 1 - 0.3 * Math.sin(Math.PI * fase(t, ...T.recua)) : 1
    ORDEM.forEach((i, n) => {
      const [ponta, , largura] = LINHAS[i]
      const comprimento = largura * (1 + limitar(Math.abs(velocidade(t - n * 0.035)) * 0.0042, 0, 9)) * encolhe
      linhas[i].setAttribute('x', (ponta - comprimento - 15).toFixed(1))
      linhas[i].setAttribute('width', (comprimento + 30).toFixed(1))
    })
  }

  function desenharFaiscas(t) {
    const p = fase(t, 0.9, 1.38)
    if (p <= 0 || p >= 1) {
      faisca.setAttribute('opacity', 0)
      return
    }
    faisca.setAttribute('opacity', (1 - p).toFixed(3))
    FAISCAS.forEach(([angulo, forca], i) => {
      const d = (20 + 120 * outCubic(p)) * forca
      const x = 548 + Math.cos(angulo) * d
      const y = 524 + Math.sin(angulo) * d
      const tamanho = 22 * (1 - p) * forca + 4
      const linha = faisca.children[i]
      linha.setAttribute('x1', x.toFixed(1))
      linha.setAttribute('y1', y.toFixed(1))
      linha.setAttribute('x2', (x + Math.cos(angulo) * tamanho).toFixed(1))
      linha.setAttribute('y2', (y + Math.sin(angulo) * tamanho).toFixed(1))
    })
  }

  // Revela da esquerda para a direita; na saída, o carrinho leva a palavra junto
  function desenharPalavras(t, x) {
    const frente = 65 + x + 228
    for (const { recorte, imagem, tempo } of palavras) {
      const e = outCubic(fase(t, ...tempo))
      const inicio = t >= T.sai[0] ? Math.max(216, frente - 30) : 216
      recorte.setAttribute('x', inicio.toFixed(1))
      recorte.setAttribute('width', Math.max(0, 216 + 504 * e - inicio).toFixed(1))
      imagem.setAttribute('transform', `translate(${(-22 * (1 - e)).toFixed(2)} 0)`)
      imagem.setAttribute('opacity', (0.15 + 0.85 * e).toFixed(3))
    }
  }

  function desenhar(t) {
    const x = posX(t)
    desenharCarrinho(t, x)
    desenharFaiscas(t)
    desenharPalavras(t, x)

    // tremidinha na freada
    const s = t - T.chega[1]
    const tremor = s > 0 && s < 0.35 ? 3 * Math.exp(-11 * s) * Math.sin(70 * s) : 0
    palco.style.transform = `translateX(${tremor.toFixed(2)}px)`

    intro.style.opacity = (1 - outCubic(fase(t, T.revela, T.fim))).toFixed(3)
  }

  return { medir, desenhar }
}
