// A abertura toca ao entrar no site e sempre que a pessoa recarrega a página. Ir da página
// inicial ao cardápio por um link também carrega o site inteiro, mas aí ela não repete.
const CHAVE = 'expresso-abertura-vista'

// Recarregar de propósito (F5, botão do navegador, puxar a tela). Não conta quando o celular
// fechou a aba para poupar memória e a reabriu, como ao voltar do WhatsApp.
const recarregou = () =>
  performance.getEntriesByType('navigation')[0]?.type === 'reload' && !document.wasDiscarded

export function deveTocarAbertura() {
  if (recarregou()) return true
  try {
    return sessionStorage.getItem(CHAVE) !== '1'
  } catch {
    // Navegador sem armazenamento: melhor não tocar do que repetir em toda página
    return false
  }
}

export function marcarAberturaVista() {
  try {
    sessionStorage.setItem(CHAVE, '1')
  } catch {
    // Sem armazenamento não há o que guardar
  }
}
