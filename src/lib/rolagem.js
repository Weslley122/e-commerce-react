import { useEffect } from 'react'

let travas = 0

// Trava a rolagem da página de trás. Conta quantas janelas pediram a trava, porque durante
// a transição a sacola e a confirmação de mesa ficam abertas juntas por um instante.
export function useTravarRolagem(travar) {
  useEffect(() => {
    if (!travar) return
    travas += 1
    document.body.style.overflow = 'hidden'
    return () => {
      travas -= 1
      if (travas === 0) document.body.style.overflow = ''
    }
  }, [travar])
}
