import { useEffect, useState } from 'react'
import Abertura from './Components/abertura/Abertura'
import CarrinhoProvider from './Components/CarrinhoProvider'
import Cabecalho from './Components/landing/Cabecalho'
import Passos from './Components/landing/Passos'
import Beneficios from './Components/landing/Beneficios'
import OndeEstamos from './Components/landing/OndeEstamos'
import Duvidas from './Components/landing/Duvidas'
import Rodape from './Components/landing/Rodape'
import PaginaCardapio from './Components/cardapio/PaginaCardapio'
import PaginaLegal from './Components/PaginaLegal'
import MesaProvider from './Components/MesaProvider'
import CheckinMesa from './Components/mesa/CheckinMesa'
import PaginaPainel from './Components/painel/PaginaPainel'
import Sacola from './Components/sacola/Sacola'
import BarraSacola from './Components/sacola/BarraSacola'
import { documentos } from './data/legal'
import { deveTocarAbertura } from './lib/abertura'
import { caminho, naPaginaDoCardapio, naPaginaDoPainel } from './lib/rota'

const documento = documentos.find((d) => d.caminho === caminho)

// A introdução toca ao entrar no site e ao recarregar, menos no painel da loja e nas páginas legais
const COM_ABERTURA = !naPaginaDoPainel && !documento && deveTocarAbertura()

const App = () => {
  const [coberto, setCoberto] = useState(COM_ABERTURA)

  // Ao chegar de outra página com âncora (ex.: /#duvidas vindo dos termos), o navegador
  // tenta rolar antes de o React montar a seção. Pula direto para ela depois de montar
  // (sem rolagem suave, que é interrompida enquanto a página ainda carrega).
  useEffect(() => {
    if (window.location.hash) {
      document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' })
    }
  }, [])

  // O painel da loja é uma tela à parte, sem cabeçalho, sacola nem rodapé do site
  if (naPaginaDoPainel) return <PaginaPainel />

  let pagina
  if (naPaginaDoCardapio) {
    pagina = <PaginaCardapio />
  } else if (documento) {
    pagina = <PaginaLegal doc={documento} />
  } else {
    pagina = (
      <main id="topo">
        <Passos esperar={coberto} />
        <Beneficios />
        <OndeEstamos />
        <Duvidas />
      </main>
    )
  }

  return (
    <CarrinhoProvider>
      <MesaProvider>
        {/* Atrás da abertura, o site já está montado e carregando, mas não recebe toque nem foco */}
        <div className={coberto ? 'site--coberto' : undefined} inert={coberto}>
          <Cabecalho />
          {pagina}
          <Rodape />
          <BarraSacola />
          <Sacola />
        </div>
        {/* A confirmação da mesa só entra depois, para a pessoa ver a janela chegar */}
        {!coberto && <CheckinMesa />}
        {COM_ABERTURA && <Abertura aoRevelar={() => setCoberto(false)} />}
      </MesaProvider>
    </CarrinhoProvider>
  )
}

export default App
