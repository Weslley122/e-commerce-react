import { useState } from 'react'
import { ShoppingBag } from 'lucide-react'
import { SAIDA, usePresenca } from '../../lib/animacao'
import { useCarrinho } from '../../lib/carrinho'
import { preco } from '../../lib/formato'
import Numero from '../Numero'

// Atalho fixo no rodapé da tela do celular enquanto a sacola tem itens
export default function BarraSacola() {
  const { totalItens, total, aberta, abrir } = useCarrinho()
  const { montado, saindo } = usePresenca(totalItens > 0 && !aberta, SAIDA.barra)

  // Ao esvaziar a sacola, a barra desce com os últimos números, sem mostrar "0 itens"
  const [visto, setVisto] = useState({ totalItens, total })
  if (totalItens > 0 && (visto.totalItens !== totalItens || visto.total !== total)) setVisto({ totalItens, total })

  if (!montado) return null

  return (
    <>
      <div className="barra-sacola__espaco" />
      <div className={`barra-sacola ${saindo ? 'barra-sacola--saindo' : ''}`}>
        <button type="button" className="barra-sacola__botao" onClick={abrir}>
          <span>
            <ShoppingBag size={18} />
            Ver sacola
            <small>{visto.totalItens === 1 ? '1 item' : `${visto.totalItens} itens`}</small>
          </span>
          <strong>
            <Numero valor={visto.total}>{preco(visto.total)}</Numero>
          </strong>
        </button>
      </div>
    </>
  )
}
