<template>
  <header class="bg-white border-b border-gray-200">
    <div class="container mx-auto px-4">
      <div class="flex items-center justify-between h-16">
        <div class="flex items-center space-x-8">
          <router-link to="/" class="text-xl font-bold text-primary">
            Escrow Marketplace
          </router-link>
          
          <nav class="hidden md:flex space-x-4">
            <router-link to="/marketplace" class="nav-link">Marketplace</router-link>
            <router-link to="/create-listing" class="nav-link">List Item</router-link>
            <router-link to="/create" class="nav-link">Create Order</router-link>
            <router-link to="/buyer" class="nav-link">My Orders</router-link>
            <router-link to="/seller" class="nav-link">My Sales</router-link>
            <router-link v-if="isOwner" to="/admin" class="nav-link">Admin</router-link>
          </nav>
        </div>

        <div class="flex items-center space-x-4">
          <div v-if="isConnected" class="flex items-center space-x-3">
            <div v-if="!isCorrectChain" class="flex items-center space-x-2 px-3 py-1 bg-warning bg-opacity-10 rounded-lg">
              <span class="text-sm text-warning font-medium">⚠️ Wrong Network</span>
              <button @click="switchToSepolia" class="text-xs text-warning hover:underline">
                Switch
              </button>
            </div>
            <div v-else class="flex items-center space-x-2 px-3 py-1 bg-success bg-opacity-10 rounded-lg">
              <span class="text-xs text-success">● Sepolia</span>
            </div>
            <div class="text-sm text-gray-600">
              {{ formatAddress(address!) }}
            </div>
          </div>
          
          <button
            v-if="!isConnected"
            @click="connectWallet"
            class="btn btn-primary"
          >
            Connect Wallet
          </button>
          
          <button
            v-else
            @click="disconnectWallet"
            class="btn btn-secondary"
          >
            Disconnect
          </button>
        </div>
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useWallet } from '@/composables/useWallet'
import { useEscrow } from '@/composables/useEscrow'

const { isConnected, address, isCorrectChain, connectWallet, disconnectWallet, switchToSepolia } = useWallet()
const { getOwner } = useEscrow()

const owner = ref<`0x${string}` | null>(null)

const isOwner = computed(() => {
  return isConnected.value && 
         address.value && 
         owner.value &&
         address.value.toLowerCase() === owner.value.toLowerCase()
})

const formatAddress = (addr: string) => {
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`
}

onMounted(async () => {
  try {
    owner.value = await getOwner()
  } catch (error) {
    console.error('Failed to get owner:', error)
  }
})
</script>

<style scoped>
.nav-link {
  @apply text-gray-600 hover:text-primary transition-colors px-3 py-2 rounded-lg hover:bg-gray-50;
}

.router-link-active.nav-link {
  @apply text-primary bg-blue-50;
}
</style>
