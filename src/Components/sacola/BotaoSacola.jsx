import { useState } from 'react'
import { ShoppingBag } from 'lucide-react'
import { useCarrinho } from '../../lib/carrinho'
import Numero from '../Numero'

export default function BotaoSacola() {
  const { totalItens, abrir } = useCarrinho()
  const rotulo = totalItens === 1 ? '1 item' : `${totalItens} itens`

  // O contador só salta quando o primeiro item entra; depois disso, só o número troca
  const [vazia, setVazia] = useState(totalItens === 0)
  const [salta, setSalta] = useState(false)
  if (vazia !== (totalItens === 0)) {
    setVazia(totalItens === 0)
    setSalta(vazia)
  }

  return (
    <button type="button" className="botao-sacola" onClick={abrir} aria-label={`Abrir sacola, ${rotulo}`}>
      <ShoppingBag size={18} />
      <span className="botao-sacola__texto">Sacola</span>
      {totalItens > 0 && (
        <span className={`botao-sacola__qtd ${salta ? 'botao-sacola__qtd--salta' : ''}`}>
          <Numero valor={totalItens} />
        </span>
      )}
    </button>
  )
}
