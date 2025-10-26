<template>
  <div class="max-w-4xl mx-auto">
    <div class="text-center mb-12">
      <h1 class="text-4xl font-bold mb-4">Escrow Marketplace</h1>
      <p class="text-xl text-gray-600 mb-8">
        Safe peer-to-peer trading with on-chain escrow
      </p>
      
      <div class="flex flex-wrap justify-center gap-4">
        <router-link to="/marketplace" class="btn btn-primary btn-lg">
          🛍️ Browse Market
        </router-link>
        <router-link to="/create-listing" class="btn btn-primary btn-lg">
          📦 List Item
        </router-link>
        <router-link to="/create" class="btn btn-secondary btn-lg">
          📝 Create Order
        </router-link>
        <router-link to="/buyer" class="btn btn-secondary btn-lg">
          📋 My Orders
        </router-link>
      </div>
    </div>

    <div class="grid md:grid-cols-3 gap-6 mb-12">
      <div class="card text-center">
        <div class="text-4xl mb-4">🔒</div>
        <h3 class="text-lg font-semibold mb-2">Secure Escrow</h3>
        <p class="text-sm text-gray-600">
          Funds locked on-chain until delivery confirmation
        </p>
      </div>

      <div class="card text-center">
        <div class="text-4xl mb-4">⚡</div>
        <h3 class="text-lg font-semibold mb-2">Gasless Authorization</h3>
        <p class="text-sm text-gray-600">
          Seamless token transfer using Permit2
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

    <div class="card mb-6">
      <h2 class="text-2xl font-bold mb-4">Two Trading Modes</h2>
      
      <div class="grid md:grid-cols-2 gap-6">
        <div class="border border-gray-200 rounded-lg p-6">
          <h3 class="text-lg font-semibold mb-3 flex items-center">
            <span class="text-2xl mr-2">🛍️</span>
            Marketplace Mode (Recommended)
          </h3>
          <ol class="space-y-3 text-sm">
            <li class="flex items-start">
              <span class="font-semibold text-primary mr-2">1.</span>
              <span><strong>Seller Lists Item</strong> - Set price and description, no payment required</span>
            </li>
            <li class="flex items-start">
              <span class="font-semibold text-primary mr-2">2.</span>
              <span><strong>Buyer Browses & Purchases</strong> - Browse marketplace and buy items</span>
            </li>
            <li class="flex items-start">
              <span class="font-semibold text-primary mr-2">3.</span>
              <span><strong>Funds Locked</strong> - Buyer's payment enters escrow</span>
            </li>
            <li class="flex items-start">
              <span class="font-semibold text-primary mr-2">4.</span>
              <span><strong>Confirm Receipt</strong> - Seller receives payment after buyer confirmation</span>
            </li>
          </ol>
          <div class="mt-4">
            <router-link to="/marketplace" class="text-primary hover:underline text-sm">
              → Browse Marketplace
            </router-link>
          </div>
        </div>

        <div class="border border-gray-200 rounded-lg p-6">
          <h3 class="text-lg font-semibold mb-3 flex items-center">
            <span class="text-2xl mr-2">📝</span>
            Direct Order Mode
          </h3>
          <ol class="space-y-3 text-sm">
            <li class="flex items-start">
              <span class="font-semibold text-primary mr-2">1.</span>
              <span><strong>Buyer Creates Order</strong> - Specify seller address, token and amount</span>
            </li>
            <li class="flex items-start">
              <span class="font-semibold text-primary mr-2">2.</span>
              <span><strong>Sign Permit2</strong> - Authorize token transfer (gasless)</span>
            </li>
            <li class="flex items-start">
              <span class="font-semibold text-primary mr-2">3.</span>
              <span><strong>Funds Escrowed</strong> - Tokens locked in contract</span>
            </li>
            <li class="flex items-start">
              <span class="font-semibold text-primary mr-2">4.</span>
              <span><strong>Release Payment</strong> - Release funds to seller upon receipt</span>
            </li>
          </ol>
          <div class="mt-4">
            <router-link to="/create" class="text-primary hover:underline text-sm">
              → Create Direct Order
            </router-link>
          </div>
        </div>
      </div>
    </div>

    <div class="card">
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
