import { ref, computed } from 'vue'
import { connect, disconnect, getAccount, watchAccount, switchChain } from '@wagmi/core'
import { config } from '@/config/wagmi'
import { injected } from '@wagmi/connectors'
import { sepolia } from '@wagmi/core/chains'

const account = ref(getAccount(config))

watchAccount(config, {
  onChange(data) {
    account.value = data
  }
})

export function useWallet() {
  const isConnected = computed(() => account.value.isConnected)
  const address = computed(() => account.value.address)
  const chainId = computed(() => account.value.chainId)
  const isCorrectChain = computed(() => chainId.value === sepolia.id)

  const connectWallet = async () => {
    try {
      await connect(config, { connector: injected() })
    } catch (error) {
      console.error('Failed to connect wallet:', error)
      throw error
    }
  }

  const disconnectWallet = async () => {
    try {
      await disconnect(config)
    } catch (error) {
      console.error('Failed to disconnect wallet:', error)
      throw error
    }
  }

  const switchToSepolia = async () => {
    try {
      await switchChain(config, { chainId: sepolia.id })
    } catch (error) {
      console.error('Failed to switch chain:', error)
      throw error
    }
  }

  return {
    isConnected,
    address,
    chainId,
    isCorrectChain,
    connectWallet,
    disconnectWallet,
    switchToSepolia
  }
}
