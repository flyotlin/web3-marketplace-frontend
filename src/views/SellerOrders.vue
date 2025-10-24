<template>
  <div class="max-w-6xl mx-auto">
    <h1 class="text-3xl font-bold mb-8">My Sales (Seller)</h1>

    <div v-if="!isConnected" class="card text-center">
      <p class="mb-4">Please connect your wallet to view your sales</p>
      <button @click="connectWallet" class="btn btn-primary">
        Connect Wallet
      </button>
    </div>

    <div v-else-if="isLoading" class="text-center py-12">
      <div class="spinner w-8 h-8 mx-auto mb-4"></div>
      <p class="text-gray-600">Loading sales...</p>
    </div>

    <div v-else-if="orders.length === 0" class="card text-center">
      <p class="text-gray-600">No sales found</p>
    </div>

    <div v-else class="grid md:grid-cols-2 gap-6">
      <OrderCard
        v-for="(order, index) in orders"
        :key="index"
        :order-id="BigInt(index)"
        :order="order"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import { useWallet } from '@/composables/useWallet'
import { useEscrow } from '@/composables/useEscrow'
import { useToast } from '@/composables/useToast'
import OrderCard from '@/components/OrderCard.vue'
import type { Order } from '@/types'

const { isConnected, address, connectWallet } = useWallet()
const { getNextOrderId, getOrder, watchFundReleased } = useEscrow()
const { showToast } = useToast()

const orders = ref<Order[]>([])
const isLoading = ref(false)

const loadOrders = async () => {
  if (!address.value) return

  try {
    isLoading.value = true
    orders.value = []

    const nextId = await getNextOrderId()
    
    for (let i = 0n; i < nextId; i++) {
      try {
        const order = await getOrder(i)
        if (order.seller.toLowerCase() === address.value.toLowerCase()) {
          orders.value.push(order)
        }
      } catch (error) {
        console.error(`Failed to load order ${i}:`, error)
      }
    }
  } catch (error) {
    console.error('Failed to load orders:', error)
    showToast('Failed to load orders', 'error')
  } finally {
    isLoading.value = false
  }
}

// Watch for fund release events
onMounted(() => {
  const unwatch = watchFundReleased((logs) => {
    console.log('Fund released:', logs)
    loadOrders()
  })

  return () => unwatch()
})

// Load orders when wallet connects
watch(isConnected, (connected) => {
  if (connected) {
    loadOrders()
  }
})

onMounted(() => {
  if (isConnected.value) {
    loadOrders()
  }
})
</script>
