import { Info } from 'lucide-react'

export default function Topo() {
  return (
    <section className="topo" id="topo">
      <div className="container topo__centro">
        <h1 className="entra">Peça pelo celular, direto da sua mesa.</h1>

        <p className="topo__nota entra entra--2">
          <Info size={16} />
          <span>
            <strong>Ainda não temos aplicativo.</strong> Por enquanto, tudo funciona aqui pelo site, direto no navegador
            do celular. O app está nos nossos planos.
          </span>
        </p>
      </div>
    </section>
  )
}
