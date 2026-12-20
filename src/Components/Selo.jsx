import { Check } from 'lucide-react'

// Círculo que se desenha, enche e ganha o check. Marca os dois momentos altos do site:
// a mesa confirmada e o pedido pronto.
export default function Selo({ className = '' }) {
  return (
    <div className={`selo ${className}`} aria-hidden="true">
      <span className="selo__onda" />
      <svg viewBox="0 0 52 52" className="selo__circulo">
        <circle cx="26" cy="26" r="24" />
      </svg>
      <Check size={34} strokeWidth={3} className="selo__check" />
    </div>
  )
}
