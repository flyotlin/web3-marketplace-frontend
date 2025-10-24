<template>
  <div class="max-w-2xl mx-auto">
    <h1 class="text-3xl font-bold mb-8">List Item</h1>

    <div v-if="!isConnected" class="card text-center">
      <p class="mb-4">Please connect your wallet to list an item</p>
      <button @click="connectWallet" class="btn btn-primary">
        Connect Wallet
      </button>
    </div>

    <div v-else-if="!isCorrectChain" class="card text-center">
      <div class="mb-4">
        <p class="text-lg font-semibold text-warning mb-2">⚠️ Wrong Network</p>
        <p class="text-gray-600">Please switch to Ethereum Sepolia testnet</p>
        <p class="text-sm text-gray-500 mt-2">Current network: {{ chainId }}</p>
      </div>
      <button @click="handleSwitchNetwork" class="btn btn-primary">
        Switch to Sepolia
      </button>
    </div>

    <form v-else @submit.prevent="handleSubmit" class="card space-y-6">
      <div class="bg-blue-50 p-4 rounded-lg">
        <p class="text-sm text-blue-800">
          💡 After listing, buyers can browse and purchase on the marketplace. Funds will enter escrow after sale and be released after delivery confirmation.
        </p>
      </div>

      <div>
        <label class="block text-sm font-medium mb-2">Payment Token</label>
        <select v-model="form.token" class="input" required>
          <option value="">Select token</option>
          <option v-for="token in TOKENS" :key="token.address" :value="token.address">
            {{ token.name }} ({{ token.symbol }})
          </option>
        </select>
      </div>

      <div>
        <label class="block text-sm font-medium mb-2">Price</label>
        <input
          v-model="form.price"
          type="number"
          step="0.000001"
          placeholder="0.00"
          class="input"
          required
        />
        <p v-if="selectedToken" class="text-sm text-gray-500 mt-1">
          Price in {{ selectedToken.symbol }} tokens
        </p>
      </div>

      <div>
        <label class="block text-sm font-medium mb-2">Item Description</label>
        <textarea
          v-model="form.description"
          rows="4"
          placeholder="Describe your item or service..."
          class="input"
          required
        ></textarea>
      </div>

      <div class="bg-gray-50 p-4 rounded-lg space-y-2">
        <div class="flex justify-between text-sm">
          <span>Item Price:</span>
          <span class="font-semibold">{{ form.price || '0' }} {{ selectedToken?.symbol }}</span>
        </div>
        <div class="flex justify-between text-sm">
          <span>Platform Fee ({{ platformFeePercent }}%):</span>
          <span class="font-semibold">{{ platformFeeAmount }} {{ selectedToken?.symbol }}</span>
        </div>
        <div class="flex justify-between text-sm border-t pt-2">
          <span>You Will Receive:</span>
          <span class="font-semibold text-success">{{ sellerReceives }} {{ selectedToken?.symbol }}</span>
        </div>
      </div>

      <button
        type="submit"
        class="btn btn-primary w-full"
        :disabled="isLoading"
      >
        <span v-if="isLoading" class="spinner mr-2"></span>
        {{ isLoading ? 'Listing...' : 'List Item' }}
      </button>
    </form>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { parseUnits } from 'viem'
import { useWallet } from '@/composables/useWallet'
import { useEscrow } from '@/composables/useEscrow'
import { useToast } from '@/composables/useToast'
import { TOKENS } from '@/config/contracts'

const router = useRouter()
const { isConnected, chainId, isCorrectChain, connectWallet, switchToSepolia } = useWallet()
const { createListing, getPlatformFee } = useEscrow()
const { showToast } = useToast()

const form = ref({
  token: '',
  price: '',
  description: ''
})

const isLoading = ref(false)
const platformFee = ref(250n) // 2.5% = 250 basis points

const selectedToken = computed(() => {
  return TOKENS.find(t => t.address === form.value.token)
})

const platformFeePercent = computed(() => {
  return (Number(platformFee.value) / 100).toFixed(1)
})

const platformFeeAmount = computed(() => {
  if (!form.value.price || !selectedToken.value) return '0'
  const amount = parseFloat(form.value.price)
  const fee = (amount * Number(platformFee.value)) / 10000
  return fee.toFixed(selectedToken.value.decimals)
})

const sellerReceives = computed(() => {
  if (!form.value.price || !selectedToken.value) return '0'
  const amount = parseFloat(form.value.price)
  const fee = (amount * Number(platformFee.value)) / 10000
  return (amount - fee).toFixed(selectedToken.value.decimals)
})

const handleSwitchNetwork = async () => {
  try {
    await switchToSepolia()
    showToast('Switched to Sepolia network', 'success')
  } catch (error: any) {
    console.error('Failed to switch network:', error)
    showToast(error.message || 'Failed to switch network', 'error')
  }
}

const handleSubmit = async () => {
  if (!selectedToken.value) return

  // Double check network before submitting
  if (!isCorrectChain.value) {
    showToast('Please switch to Sepolia network first', 'error')
    return
  }

  try {
    isLoading.value = true

    // Parse price
    const price = parseUnits(form.value.price.toString(), selectedToken.value.decimals)

    showToast('Listing item...', 'info')

    // Create listing (no Permit2 needed for seller)
    const result = await createListing(
      form.value.token as `0x${string}`,
      price,
      form.value.description
    )

    showToast('Item listed successfully!', 'success')

    // Navigate to seller orders
    setTimeout(() => {
      router.push('/seller')
    }, 1500)
  } catch (error: any) {
    console.error('Failed to create listing:', error)
    
    let errorMessage = 'Failed to list item'
    if (error.message?.includes('User rejected')) {
      errorMessage = 'User rejected transaction'
    } else if (error.message?.includes('insufficient funds')) {
      errorMessage = 'Insufficient gas fees'
    } else if (error.shortMessage) {
      errorMessage = error.shortMessage
    }
    
    showToast(errorMessage, 'error')
  } finally {
    isLoading.value = false
  }
}

onMounted(async () => {
  try {
    platformFee.value = await getPlatformFee()
  } catch (error) {
    console.error('Failed to get platform fee:', error)
  }
})
</script>

