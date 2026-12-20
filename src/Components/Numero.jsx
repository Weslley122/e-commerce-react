import { useState } from 'react'

// Número que troca com um movimento curto: sobe quando aumenta, desce quando diminui.
// É o gesto mais repetido do site, por isso é rápido e não anima ao abrir a página.
export default function Numero({ valor, children }) {
  const [antes, setAntes] = useState(valor)
  const [sentido, setSentido] = useState('')

  if (valor !== antes) {
    setAntes(valor)
    setSentido(valor > antes ? 'numero--sobe' : 'numero--desce')
  }

  return (
    <span key={valor} className={`numero ${sentido}`}>
      {children ?? valor}
    </span>
  )
}
