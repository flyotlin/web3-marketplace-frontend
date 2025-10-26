<template>
  <div class="max-w-2xl mx-auto">
    <h1 class="text-3xl font-bold mb-8">Create Escrow Order</h1>

    <div v-if="!isConnected" class="card text-center">
      <p class="mb-4">Please connect your wallet to create an order</p>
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
      <div>
        <label class="block text-sm font-medium mb-2">Seller Address</label>
        <input
          v-model="form.seller"
          type="text"
          placeholder="0x..."
          class="input"
          required
        />
      </div>

      <div>
        <label class="block text-sm font-medium mb-2">Token</label>
        <select v-model="form.token" class="input" required>
          <option value="">Select token</option>
          <option v-for="token in TOKENS" :key="token.address" :value="token.address">
            {{ token.name }} ({{ token.symbol }})
          </option>
        </select>
      </div>

      <div>
        <label class="block text-sm font-medium mb-2">Amount</label>
        <input
          v-model="form.amount"
          type="number"
          step="0.000001"
          placeholder="0.00"
          class="input"
          required
        />
        <p v-if="selectedToken" class="text-sm text-gray-500 mt-1">
          Balance: {{ tokenBalance }} {{ selectedToken.symbol }}
        </p>
      </div>

      <div>
        <label class="block text-sm font-medium mb-2">Item Description</label>
        <textarea
          v-model="form.description"
          rows="4"
          placeholder="Describe the item or service..."
          class="input"
          required
        ></textarea>
      </div>

      <div class="bg-gray-50 p-4 rounded-lg space-y-2">
        <div class="flex justify-between text-sm">
          <span>Order Amount:</span>
          <span class="font-semibold">{{ form.amount || '0' }} {{ selectedToken?.symbol }}</span>
        </div>
        <div class="flex justify-between text-sm">
          <span>Platform Fee ({{ platformFeePercent }}%):</span>
          <span class="font-semibold">{{ platformFeeAmount }} {{ selectedToken?.symbol }}</span>
        </div>
        <div class="flex justify-between text-sm border-t pt-2">
          <span>Seller Receives:</span>
          <span class="font-semibold text-success">{{ sellerReceives }} {{ selectedToken?.symbol }}</span>
        </div>
      </div>

      <button
        type="submit"
        class="btn btn-primary w-full"
        :disabled="isLoading"
      >
        <span v-if="isLoading" class="spinner mr-2"></span>
        {{ isLoading ? 'Creating Order...' : 'Create Order' }}
      </button>
    </form>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { parseUnits, formatUnits } from 'viem'
import { readContract } from '@wagmi/core'
import { config } from '@/config/wagmi'
import { useWallet } from '@/composables/useWallet'
import { usePermit2 } from '@/composables/usePermit2'
import { useEscrow } from '@/composables/useEscrow'
import { useToast } from '@/composables/useToast'
import { TOKENS, CONTRACTS } from '@/config/contracts'
import { ERC20_ABI } from '@/config/abis'

const router = useRouter()
const { isConnected, address, chainId, isCorrectChain, connectWallet, switchToSepolia } = useWallet()
const { signPermit2 } = usePermit2()
const { createOrder, getPlatformFee } = useEscrow()
const { showToast } = useToast()

const form = ref({
  seller: '',
  token: '',
  amount: '',
  description: ''
})

const isLoading = ref(false)
const tokenBalance = ref('0')
const platformFee = ref(250n) // 2.5% = 250 basis points

const selectedToken = computed(() => {
  return TOKENS.find(t => t.address === form.value.token)
})

const platformFeePercent = computed(() => {
  return (Number(platformFee.value) / 100).toFixed(1)
})

const platformFeeAmount = computed(() => {
  if (!form.value.amount || !selectedToken.value) return '0'
  const amount = parseFloat(form.value.amount)
  const fee = (amount * Number(platformFee.value)) / 10000
  return fee.toFixed(selectedToken.value.decimals)
})

const sellerReceives = computed(() => {
  if (!form.value.amount || !selectedToken.value) return '0'
  const amount = parseFloat(form.value.amount)
  const fee = (amount * Number(platformFee.value)) / 10000
  return (amount - fee).toFixed(selectedToken.value.decimals)
})

const loadTokenBalance = async () => {
  if (!address.value || !form.value.token || !selectedToken.value) return

  try {
    const balance = await readContract(config, {
      address: form.value.token as `0x${string}`,
      abi: ERC20_ABI,
      functionName: 'balanceOf',
      args: [address.value]
    })

    tokenBalance.value = formatUnits(balance, selectedToken.value.decimals)
  } catch (error) {
    console.error('Failed to load token balance:', error)
  }
}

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
  if (!selectedToken.value || !address.value) return

  // Double check network before submitting
  if (!isCorrectChain.value) {
    showToast('Please switch to Sepolia network first', 'error')
    return
  }

  try {
    isLoading.value = true

    // Validate seller address
    if (!form.value.seller.match(/^0x[a-fA-F0-9]{40}$/)) {
      showToast('Invalid seller address format', 'error')
      return
    }

    // Parse amount
    const amount = parseUnits(form.value.amount.toString(), selectedToken.value.decimals)

    // Check balance
    const balance = await readContract(config, {
      address: form.value.token as `0x${string}`,
      abi: ERC20_ABI,
      functionName: 'balanceOf',
      args: [address.value]
    })

    if (balance < amount) {
      showToast('Insufficient token balance', 'error')
      return
    }

    // Check if token is approved for Permit2
    showToast('Checking token approval status...', 'info')
    
    const allowance = await readContract(config, {
      address: form.value.token as `0x${string}`,
      abi: ERC20_ABI,
      functionName: 'allowance',
      args: [address.value, CONTRACTS.PERMIT2]
    })

    // If not approved or insufficient allowance, request approval
    if (allowance < amount) {
      showToast('Token approval needed for Permit2, please confirm transaction...', 'info')
      
      const { writeContract: writeContract2 } = await import('@wagmi/core')
      const approveHash = await writeContract2(config, {
        address: form.value.token as `0x${string}`,
        abi: ERC20_ABI,
        functionName: 'approve',
        args: [CONTRACTS.PERMIT2, BigInt('0xffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff')] // Max approval
      })

      showToast('Waiting for approval transaction confirmation...', 'info')
      const { waitForTransactionReceipt: waitForTx } = await import('@wagmi/core')
      await waitForTx(config, { hash: approveHash })
      showToast('Token approval successful!', 'success')
    }

    showToast('Please sign Permit2 message...', 'info')

    // Sign Permit2
    const deadline = BigInt(Math.floor(Date.now() / 1000) + 3600) // 1 hour
    const { permit, signature } = await signPermit2(
      form.value.token as `0x${string}`,
      amount,
      deadline
    )

    showToast('Creating order...', 'info')

    // Create order
    console.log('========== createOrder 參數 ==========')
    console.log('seller:', form.value.seller)
    console.log('token:', form.value.token)
    console.log('amount:', amount.toString())
    console.log('description:', form.value.description)
    console.log('permit:', permit)
    console.log('signature:', signature)
    console.log('======================================')
    
    await createOrder(
      form.value.seller as `0x${string}`,
      form.value.token as `0x${string}`,
      amount,
      form.value.description,
      permit,
      signature
    )

    showToast('Order created successfully!', 'success')

    // Navigate to buyer orders
    setTimeout(() => {
      router.push('/buyer')
    }, 1500)
  } catch (error: any) {
    console.error('Failed to create order:', error)
    
    // More detailed error messages
    let errorMessage = 'Failed to create order'
    if (error.message?.includes('User rejected')) {
      errorMessage = 'User rejected transaction'
    } else if (error.message?.includes('insufficient funds')) {
      errorMessage = 'Insufficient gas fees'
    } else if (error.message?.includes('execution reverted')) {
      errorMessage = 'Transaction rejected. Possible reasons:\n1. Invalid Permit2 signature\n2. Insufficient token approval\n3. Contract state check failed'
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

// Watch token selection to load balance
import { watch } from 'vue'
watch(() => form.value.token, loadTokenBalance)
</script>
