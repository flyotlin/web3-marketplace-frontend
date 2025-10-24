<template>
  <div class="card hover:shadow-md transition-shadow">
    <div class="flex justify-between items-start mb-4">
      <div>
        <h3 class="text-lg font-semibold">Order #{{ orderId }}</h3>
        <p class="text-sm text-gray-500">{{ formatDate(order.createdAt) }}</p>
      </div>
      <span :class="['badge', statusClass]">
        {{ statusText }}
      </span>
    </div>

    <div class="space-y-2 mb-4">
      <div class="flex justify-between text-sm">
        <span class="text-gray-600">Buyer:</span>
        <span class="font-mono">{{ formatAddress(order.buyer) }}</span>
      </div>
      <div class="flex justify-between text-sm">
        <span class="text-gray-600">Seller:</span>
        <span class="font-mono">{{ formatAddress(order.seller) }}</span>
      </div>
      <div class="flex justify-between text-sm">
        <span class="text-gray-600">Amount:</span>
        <span class="font-semibold">{{ formatAmount(order.amount) }} {{ tokenSymbol }}</span>
      </div>
    </div>

    <div class="mb-4">
      <p class="text-sm text-gray-600 mb-1">Item Description:</p>
      <p class="text-sm">{{ order.itemDescription }}</p>
    </div>

    <div class="flex space-x-2">
      <router-link
        :to="`/order/${orderId}`"
        class="btn btn-secondary flex-1"
      >
        View Details
      </router-link>
      
      <button
        v-if="canRelease"
        @click="$emit('release', orderId)"
        class="btn btn-success flex-1"
        :disabled="isReleasing"
      >
        <span v-if="isReleasing" class="spinner mr-2"></span>
        Release Fund
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { formatUnits } from 'viem'
import type { Order } from '@/types'
import { OrderStatus } from '@/types'
import { TOKENS } from '@/config/contracts'

interface Props {
  orderId: bigint
  order: Order
  canRelease?: boolean
  isReleasing?: boolean
}

const props = defineProps<Props>()

defineEmits<{
  release: [orderId: bigint]
}>()

const statusClass = computed(() => {
  return props.order.status === OrderStatus.Completed 
    ? 'badge-completed' 
    : 'badge-pending'
})

const statusText = computed(() => {
  return props.order.status === OrderStatus.Completed 
    ? 'Completed' 
    : 'Pending'
})

const tokenSymbol = computed(() => {
  const token = TOKENS.find(t => 
    t.address.toLowerCase() === props.order.token.toLowerCase()
  )
  return token?.symbol || 'TOKEN'
})

const formatAddress = (addr: string) => {
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`
}

const formatAmount = (amount: bigint) => {
  const token = TOKENS.find(t => 
    t.address.toLowerCase() === props.order.token.toLowerCase()
  )
  return formatUnits(amount, token?.decimals || 18)
}

const formatDate = (timestamp: bigint) => {
  return new Date(Number(timestamp) * 1000).toLocaleDateString()
}
</script>
