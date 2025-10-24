<template>
  <div class="max-w-4xl mx-auto">
    <div class="text-center mb-12">
      <h1 class="text-4xl font-bold mb-4">Escrow Marketplace</h1>
      <p class="text-xl text-gray-600 mb-8">
        Secure peer-to-peer transactions with on-chain escrow
      </p>
      
      <div class="flex justify-center space-x-4">
        <router-link to="/create" class="btn btn-primary btn-lg">
          Create Order
        </router-link>
        <router-link to="/buyer" class="btn btn-secondary btn-lg">
          My Orders
        </router-link>
      </div>
    </div>

    <div class="grid md:grid-cols-3 gap-6 mb-12">
      <div class="card text-center">
        <div class="text-4xl mb-4">🔒</div>
        <h3 class="text-lg font-semibold mb-2">Secure Escrow</h3>
        <p class="text-sm text-gray-600">
          Funds locked on-chain until delivery confirmed
        </p>
      </div>

      <div class="card text-center">
        <div class="text-4xl mb-4">⚡</div>
        <h3 class="text-lg font-semibold mb-2">Gasless Approval</h3>
        <p class="text-sm text-gray-600">
          Use Permit2 for seamless token transfers
        </p>
      </div>

      <div class="card text-center">
        <div class="text-4xl mb-4">💰</div>
        <h3 class="text-lg font-semibold mb-2">Low Fees</h3>
        <p class="text-sm text-gray-600">
          Only {{ platformFeePercent }}% platform fee
        </p>
      </div>
    </div>

    <div class="card">
      <h2 class="text-2xl font-bold mb-4">How It Works</h2>
      
      <div class="space-y-6">
        <div class="flex items-start space-x-4">
          <div class="flex-shrink-0 w-8 h-8 bg-primary text-white rounded-full flex items-center justify-center font-bold">
            1
          </div>
          <div>
            <h3 class="font-semibold mb-1">Create Order</h3>
            <p class="text-sm text-gray-600">
              Buyer creates an order with seller address, token, amount, and item description
            </p>
          </div>
        </div>

        <div class="flex items-start space-x-4">
          <div class="flex-shrink-0 w-8 h-8 bg-primary text-white rounded-full flex items-center justify-center font-bold">
            2
          </div>
          <div>
            <h3 class="font-semibold mb-1">Sign Permit</h3>
            <p class="text-sm text-gray-600">
              Sign Permit2 message to authorize token transfer (no gas required)
            </p>
          </div>
        </div>

        <div class="flex items-start space-x-4">
          <div class="flex-shrink-0 w-8 h-8 bg-primary text-white rounded-full flex items-center justify-center font-bold">
            3
          </div>
          <div>
            <h3 class="font-semibold mb-1">Funds Locked</h3>
            <p class="text-sm text-gray-600">
              Tokens transferred to escrow contract and locked until release
            </p>
          </div>
        </div>

        <div class="flex items-start space-x-4">
          <div class="flex-shrink-0 w-8 h-8 bg-primary text-white rounded-full flex items-center justify-center font-bold">
            4
          </div>
          <div>
            <h3 class="font-semibold mb-1">Release Payment</h3>
            <p class="text-sm text-gray-600">
              After receiving item, buyer releases funds to seller (minus platform fee)
            </p>
          </div>
        </div>
      </div>
    </div>

    <div class="card mt-6">
      <h2 class="text-xl font-bold mb-4">Supported Tokens</h2>
      <div class="grid md:grid-cols-2 gap-4">
        <div v-for="token in TOKENS" :key="token.address" class="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
          <div class="w-10 h-10 bg-primary text-white rounded-full flex items-center justify-center font-bold">
            {{ token.symbol[0] }}
          </div>
          <div>
            <div class="font-semibold">{{ token.name }}</div>
            <div class="text-sm text-gray-600 font-mono">{{ token.symbol }}</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useEscrow } from '@/composables/useEscrow'
import { TOKENS } from '@/config/contracts'

const { getPlatformFee } = useEscrow()

const platformFeePercent = ref('2.5')

onMounted(async () => {
  try {
    const fee = await getPlatformFee()
    platformFeePercent.value = (Number(fee) / 100).toFixed(1)
  } catch (error) {
    console.error('Failed to get platform fee:', error)
  }
})
</script>

<style scoped>
.btn-lg {
  @apply px-8 py-3 text-lg;
}
</style>
