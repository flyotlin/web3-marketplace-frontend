import { createConfig, http } from '@wagmi/core'
import { sepolia } from '@wagmi/core/chains'
import { injected, walletConnect } from '@wagmi/connectors'

export const config = createConfig({
  chains: [sepolia],
  connectors: [
    injected(),
  ],
  transports: {
    [sepolia.id]: http(import.meta.env.VITE_RPC_URL)
  }
})
