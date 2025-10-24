<template>
  <div class="max-w-3xl mx-auto">
    <div class="mb-6">
      <button @click="$router.back()" class="btn btn-secondary">
        ← Back
      </button>
    </div>

    <div v-if="isLoading" class="text-center py-12">
      <div class="spinner w-8 h-8 mx-auto mb-4"></div>
      <p class="text-gray-600">Loading order...</p>
    </div>

    <div v-else-if="order" class="card">
      <div class="flex justify-between items-start mb-6">
        <div>
          <h1 class="text-3xl font-bold">Order #{{ orderId }}</h1>
          <p class="text-gray-500">{{ formatDate(order.createdAt) }}</p>
        </div>
        <span :class="['badge text-lg', statusClass]">
          {{ statusText }}
        </span>
      </div>

      <div class="space-y-6">
        <div class="grid md:grid-cols-2 gap-6">
          <div>
            <h3 class="text-sm font-medium text-gray-600 mb-2">Buyer</h3>
            <p class="font-mono text-sm">{{ order.buyer }}</p>
          </div>
          <div>
            <h3 class="text-sm font-medium text-gray-600 mb-2">Seller</h3>
            <p class="font-mono text-sm">{{ order.seller }}</p>
          </div>
        </div>

        <div>
          <h3 class="text-sm font-medium text-gray-600 mb-2">Token</h3>
          <div class="flex items-center space-x-2">
            <span class="font-mono text-sm">{{ order.token }}</span>
            <span class="badge badge-pending">{{ tokenSymbol }}</span>
          </div>
        </div>

        <div class="bg-gray-50 p-4 rounded-lg space-y-2">
          <div class="flex justify-between">
            <span class="text-gray-600">Order Amount:</span>
            <span class="font-semibold">{{ formatAmount(order.amount) }} {{ tokenSymbol }}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-gray-600">Platform Fee ({{ platformFeePercent }}%):</span>
            <span class="font-semibold">{{ platformFeeAmount }} {{ tokenSymbol }}</span>
          </div>
          <div class="flex justify-between border-t pt-2">
            <span class="text-gray-600">Seller Receives:</span>
            <span class="font-semibold text-success">{{ sellerReceives }} {{ tokenSymbol }}</span>
          </div>
        </div>

        <div>
          <h3 class="text-sm font-medium text-gray-600 mb-2">Item Description</h3>
          <p class="text-sm bg-gray-50 p-4 rounded-lg">{{ order.itemDescription }}</p>
        </div>

        <div v-if="canRelease" class="pt-4">
          <button
            @click="handleRelease"
            class="btn btn-success w-full"
            :disabled="isReleasing"
          >
            <span v-if="isReleasing" class="spinner mr-2"></span>
            Release Funds to Seller
          </button>
        </div>
      </div>
    </div>

    <div v-else class="card text-center">
      <p class="text-gray-600">Order not found</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { formatUnits } from 'viem'
import { useWallet } from '@/composables/useWallet'
import { useEscrow } from '@/composables/useEscrow'
import { useToast } from '@/composables/useToast'
import type { Order } from '@/types'
import { OrderStatus } from '@/types'
import { TOKENS } from '@/config/contracts'

const route = useRoute()
const router = useRouter()
const { address } = useWallet()
const { getOrder, releaseFund, getPlatformFee } = useEscrow()
const { showToast } = useToast()

const orderId = computed(() => BigInt(route.params.id as string))
const order = ref<Order | null>(null)
const isLoading = ref(false)
const isReleasing = ref(false)
const platformFee = ref(250n)

const statusClass = computed(() => {
  return order.value?.status === OrderStatus.Completed 
    ? 'badge-completed' 
    : 'badge-pending'
})

const statusText = computed(() => {
  return order.value?.status === OrderStatus.Completed 
    ? 'Completed' 
    : 'Pending'
})

const tokenSymbol = computed(() => {
  if (!order.value) return ''
  const token = TOKENS.find(t => 
    t.address.toLowerCase() === order.value!.token.toLowerCase()
  )
  return token?.symbol || 'TOKEN'
})

const canRelease = computed(() => {
  return order.value &&
         order.value.status === OrderStatus.Created &&
         address.value &&
         order.value.buyer.toLowerCase() === address.value.toLowerCase()
})

const platformFeePercent = computed(() => {
  return (Number(platformFee.value) / 100).toFixed(1)
})

const platformFeeAmount = computed(() => {
  if (!order.value) return '0'
  const token = TOKENS.find(t => 
    t.address.toLowerCase() === order.value!.token.toLowerCase()
  )
  const amount = Number(formatUnits(order.value.amount, token?.decimals || 18))
  const fee = (amount * Number(platformFee.value)) / 10000
  return fee.toFixed(token?.decimals || 6)
})

const sellerReceives = computed(() => {
  if (!order.value) return '0'
  const token = TOKENS.find(t => 
    t.address.toLowerCase() === order.value!.token.toLowerCase()
  )
  const amount = Number(formatUnits(order.value.amount, token?.decimals || 18))
  const fee = (amount * Number(platformFee.value)) / 10000
  return (amount - fee).toFixed(token?.decimals || 6)
})

const formatAmount = (amount: bigint) => {
  if (!order.value) return '0'
  const token = TOKENS.find(t => 
    t.address.toLowerCase() === order.value!.token.toLowerCase()
  )
  return formatUnits(amount, token?.decimals || 18)
}

const formatDate = (timestamp: bigint) => {
  return new Date(Number(timestamp) * 1000).toLocaleString()
}

const loadOrder = async () => {
  try {
    isLoading.value = true
    order.value = await getOrder(orderId.value)
  } catch (error) {
    console.error('Failed to load order:', error)
    showToast('Failed to load order', 'error')
  } finally {
    isLoading.value = false
  }
}

const handleRelease = async () => {
  try {
    isReleasing.value = true
    showToast('Releasing funds...', 'info')

    await releaseFund(orderId.value)

    showToast('Funds released successfully!', 'success')
    
    // Reload order
    await loadOrder()
  } catch (error: any) {
    console.error('Failed to release funds:', error)
    showToast(error.message || 'Failed to release funds', 'error')
  } finally {
    isReleasing.value = false
  }
}

onMounted(async () => {
  await loadOrder()
  
  try {
    platformFee.value = await getPlatformFee()
  } catch (error) {
    console.error('Failed to get platform fee:', error)
  }
})
</script>
