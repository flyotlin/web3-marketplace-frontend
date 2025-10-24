<template>
  <div class="max-w-6xl mx-auto">
    <div class="mb-8">
      <h1 class="text-3xl font-bold mb-2">Marketplace</h1>
      <p class="text-gray-600">Browse and purchase listed items</p>
    </div>

    <div v-if="!isConnected" class="card text-center">
      <p class="mb-4">Please connect your wallet to browse the marketplace</p>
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

    <div v-else>
      <!-- Loading State -->
      <div v-if="isLoading" class="card text-center py-12">
        <div class="spinner mx-auto mb-4"></div>
        <p class="text-gray-600">Loading listings...</p>
      </div>

      <!-- Empty State -->
      <div v-else-if="listings.length === 0" class="card text-center py-12">
        <p class="text-gray-600 mb-4">No listings available at the moment</p>
        <p class="text-sm text-gray-500">Check back later!</p>
      </div>

      <!-- Listings Grid -->
      <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div
          v-for="listing in listings"
          :key="listing.orderId"
          class="card hover:shadow-lg transition-shadow"
          :class="{ 'border-2 border-warning': isOwnListing(listing) }"
        >
          <div class="mb-4">
            <div class="flex items-start justify-between mb-2">
              <h3 class="font-semibold text-lg line-clamp-2">
                {{ listing.itemDescription }}
              </h3>
              <span v-if="isOwnListing(listing)" class="badge badge-warning ml-2 flex-shrink-0">
                Your Item
              </span>
            </div>
            
            <div class="space-y-2 text-sm">
              <div class="flex justify-between">
                <span class="text-gray-600">Seller:</span>
                <span class="font-mono text-xs">
                  {{ formatAddress(listing.seller) }}
                </span>
              </div>
              
              <div class="flex justify-between">
                <span class="text-gray-600">Price:</span>
                <span class="font-semibold text-lg text-primary">
                  {{ formatAmount(listing.amount, listing.token) }}
                </span>
              </div>
              
              <div class="flex justify-between">
                <span class="text-gray-600">Token:</span>
                <span class="font-mono text-xs">
                  {{ getTokenSymbol(listing.token) }}
                </span>
              </div>
            </div>
          </div>

          <button
            @click="handleBuyListing(listing)"
            class="btn w-full"
            :class="isOwnListing(listing) ? 'btn-secondary cursor-not-allowed' : 'btn-primary'"
            :disabled="listing.isPurchasing || isOwnListing(listing)"
          >
            <span v-if="listing.isPurchasing" class="spinner mr-2"></span>
            {{ isOwnListing(listing) ? 'Cannot buy your own item' : (listing.isPurchasing ? 'Purchasing...' : 'Buy Now') }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { formatUnits, parseUnits } from 'viem'
import { readContract } from '@wagmi/core'
import { config } from '@/config/wagmi'
import { useWallet } from '@/composables/useWallet'
import { usePermit2 } from '@/composables/usePermit2'
import { useEscrow } from '@/composables/useEscrow'
import { useToast } from '@/composables/useToast'
import { TOKENS, CONTRACTS } from '@/config/contracts'
import { ERC20_ABI } from '@/config/abis'
import type { Order } from '@/types'
import type { Address } from 'viem'

interface ListingWithPurchasing extends Order {
  orderId: bigint
  isPurchasing: boolean
}

const router = useRouter()
const { isConnected, address, chainId, isCorrectChain, connectWallet, switchToSepolia } = useWallet()
const { signPermit2 } = usePermit2()
const { getActiveListings, getOrder, buyListing } = useEscrow()
const { showToast } = useToast()

const listings = ref<ListingWithPurchasing[]>([])
const isLoading = ref(false)

const isOwnListing = (listing: ListingWithPurchasing) => {
  if (!address.value) return false
  return listing.seller.toLowerCase() === address.value.toLowerCase()
}

const formatAddress = (addr: string) => {
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`
}

const getTokenSymbol = (tokenAddress: string) => {
  const token = TOKENS.find(t => t.address.toLowerCase() === tokenAddress.toLowerCase())
  return token?.symbol || 'Unknown'
}

const formatAmount = (amount: bigint, tokenAddress: string) => {
  const token = TOKENS.find(t => t.address.toLowerCase() === tokenAddress.toLowerCase())
  if (!token) return amount.toString()
  
  const formatted = formatUnits(amount, token.decimals)
  return `${parseFloat(formatted).toFixed(4)} ${token.symbol}`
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

const loadListings = async () => {
  if (!isConnected.value || !isCorrectChain.value) return

  try {
    isLoading.value = true
    
    // Get all active listing IDs
    const listingIds = await getActiveListings()
    
    // Fetch details for each listing
    const listingPromises = listingIds.map(async (id) => {
      const order = await getOrder(id)
      return {
        ...order,
        orderId: id,
        isPurchasing: false
      }
    })
    
    listings.value = await Promise.all(listingPromises)
  } catch (error) {
    console.error('Failed to load listings:', error)
    showToast('Failed to load listings', 'error')
  } finally {
    isLoading.value = false
  }
}

const handleBuyListing = async (listing: ListingWithPurchasing) => {
  if (!address.value) return

  // Double check network
  if (!isCorrectChain.value) {
    showToast('Please switch to Sepolia network first', 'error')
    return
  }

  // Check if trying to buy own listing
  if (isOwnListing(listing)) {
    showToast('Cannot purchase your own listing', 'error')
    return
  }

  try {
    listing.isPurchasing = true

    const token = TOKENS.find(t => t.address.toLowerCase() === listing.token.toLowerCase())
    if (!token) {
      showToast('Unsupported token', 'error')
      return
    }

    // Check balance
    const balance = await readContract(config, {
      address: listing.token as `0x${string}`,
      abi: ERC20_ABI,
      functionName: 'balanceOf',
      args: [address.value]
    })

    if (balance < listing.amount) {
      showToast('Insufficient token balance', 'error')
      return
    }

    // Check if token is approved for Permit2
    showToast('Checking token approval status...', 'info')
    
    const allowance = await readContract(config, {
      address: listing.token as `0x${string}`,
      abi: ERC20_ABI,
      functionName: 'allowance',
      args: [address.value, CONTRACTS.PERMIT2]
    })

    // If not approved or insufficient allowance, request approval
    if (allowance < listing.amount) {
      showToast('Token approval needed for Permit2, please confirm transaction...', 'info')
      
      const { writeContract: writeContract2 } = await import('@wagmi/core')
      const approveHash = await writeContract2(config, {
        address: listing.token as `0x${string}`,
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
      listing.token as `0x${string}`,
      listing.amount,
      deadline
    )

    showToast('Purchasing listing...', 'info')

    // Buy listing
    await buyListing(
      listing.orderId,
      permit,
      signature
    )

    showToast('Purchase successful!', 'success')

    // Navigate to buyer orders
    setTimeout(() => {
      router.push('/buyer')
    }, 1500)
  } catch (error: any) {
    console.error('Failed to buy listing:', error)
    
    let errorMessage = 'Purchase failed'
    if (error.message?.includes('User rejected')) {
      errorMessage = 'User rejected transaction'
    } else if (error.message?.includes('insufficient funds')) {
      errorMessage = 'Insufficient gas fees'
    } else if (error.message?.includes('execution reverted')) {
      errorMessage = 'Transaction rejected'
    } else if (error.shortMessage) {
      errorMessage = error.shortMessage
    }
    
    showToast(errorMessage, 'error')
  } finally {
    listing.isPurchasing = false
  }
}

onMounted(() => {
  loadListings()
})

// Watch for connection and network changes
import { watch } from 'vue'
watch([isConnected, isCorrectChain], () => {
  if (isConnected.value && isCorrectChain.value) {
    loadListings()
  }
})
</script>

