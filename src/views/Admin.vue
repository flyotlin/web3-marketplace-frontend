<template>
  <div class="max-w-3xl mx-auto">
    <h1 class="text-3xl font-bold mb-8">Admin Panel</h1>

    <div v-if="!isConnected" class="card text-center">
      <p class="mb-4">Please connect your wallet</p>
      <button @click="connectWallet" class="btn btn-primary">
        Connect Wallet
      </button>
    </div>

    <div v-else-if="!isOwner" class="card text-center">
      <p class="text-error">You are not the contract owner</p>
    </div>

    <div v-else class="space-y-6">
      <div class="card">
        <h2 class="text-xl font-bold mb-4">Platform Fee</h2>
        
        <div class="mb-4">
          <p class="text-sm text-gray-600 mb-2">Current Fee</p>
          <p class="text-3xl font-bold">{{ currentFeePercent }}%</p>
        </div>

        <form @submit.prevent="handleUpdateFee" class="space-y-4">
          <div>
            <label class="block text-sm font-medium mb-2">New Fee (%)</label>
            <input
              v-model="newFee"
              type="number"
              step="0.1"
              min="0"
              max="10"
              placeholder="2.5"
              class="input"
              required
            />
            <p class="text-sm text-gray-500 mt-1">
              Enter percentage (e.g., 2.5 for 2.5%)
            </p>
          </div>

          <button
            type="submit"
            class="btn btn-primary w-full"
            :disabled="isUpdating"
          >
            <span v-if="isUpdating" class="spinner mr-2"></span>
            Update Platform Fee
          </button>
        </form>
      </div>

      <div class="card">
        <h2 class="text-xl font-bold mb-4">Contract Information</h2>
        
        <div class="space-y-3">
          <div>
            <p class="text-sm text-gray-600">Contract Address</p>
            <p class="font-mono text-sm">{{ CONTRACTS.ESCROW }}</p>
          </div>
          <div>
            <p class="text-sm text-gray-600">Owner Address</p>
            <p class="font-mono text-sm">{{ ownerAddress }}</p>
          </div>
          <div>
            <p class="text-sm text-gray-600">Permit2 Address</p>
            <p class="font-mono text-sm">{{ CONTRACTS.PERMIT2 }}</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useWallet } from '@/composables/useWallet'
import { useEscrow } from '@/composables/useEscrow'
import { useToast } from '@/composables/useToast'
import { CONTRACTS } from '@/config/contracts'

const { isConnected, address, connectWallet } = useWallet()
const { getPlatformFee, setPlatformFee, getOwner } = useEscrow()
const { showToast } = useToast()

const currentFee = ref(250n)
const newFee = ref('')
const isUpdating = ref(false)
const ownerAddress = ref<`0x${string}` | null>(null)

const isOwner = computed(() => {
  return isConnected.value && 
         address.value && 
         ownerAddress.value &&
         address.value.toLowerCase() === ownerAddress.value.toLowerCase()
})

const currentFeePercent = computed(() => {
  return (Number(currentFee.value) / 100).toFixed(1)
})

const loadData = async () => {
  try {
    const [fee, owner] = await Promise.all([
      getPlatformFee(),
      getOwner()
    ])
    
    currentFee.value = fee
    ownerAddress.value = owner
  } catch (error) {
    console.error('Failed to load admin data:', error)
    showToast('Failed to load admin data', 'error')
  }
}

const handleUpdateFee = async () => {
  try {
    isUpdating.value = true
    
    // Convert percentage to basis points (e.g., 2.5% = 250)
    const feeInBasisPoints = BigInt(Math.round(parseFloat(newFee.value) * 100))
    
    if (feeInBasisPoints < 0n || feeInBasisPoints > 1000n) {
      showToast('Fee must be between 0% and 10%', 'error')
      return
    }

    showToast('Updating platform fee...', 'info')

    await setPlatformFee(feeInBasisPoints)

    showToast('Platform fee updated successfully!', 'success')
    
    // Reload data
    await loadData()
    newFee.value = ''
  } catch (error: any) {
    console.error('Failed to update fee:', error)
    showToast(error.message || 'Failed to update fee', 'error')
  } finally {
    isUpdating.value = false
  }
}

onMounted(loadData)
</script>
