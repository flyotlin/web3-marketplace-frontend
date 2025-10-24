import { readContract, writeContract, waitForTransactionReceipt, watchContractEvent } from '@wagmi/core'
import { config } from '@/config/wagmi'
import { CONTRACTS } from '@/config/contracts'
import { ESCROW_ABI } from '@/config/abis'
import type { Address } from 'viem'
import type { Order, PermitSingle } from '@/types'

export function useEscrow() {
  const createOrder = async (
    seller: Address,
    token: Address,
    amount: bigint,
    itemDescription: string,
    permit: PermitSingle,
    signature: Address
  ) => {
    try {
      const hash = await writeContract(config, {
        address: CONTRACTS.ESCROW,
        abi: ESCROW_ABI,
        functionName: 'createOrder',
        args: [seller, token, amount, itemDescription, permit, signature] as any
      })

      const receipt = await waitForTransactionReceipt(config, { hash })
      
      // Extract orderId from logs
      const log = receipt.logs.find(log => 
        log.address.toLowerCase() === CONTRACTS.ESCROW.toLowerCase()
      )
      
      return { hash, receipt, log }
    } catch (error) {
      console.error('Failed to create order:', error)
      throw error
    }
  }

  const releaseFund = async (orderId: bigint): Promise<{ hash: Address; receipt: any }> => {
    try {
      const hash = await writeContract(config, {
        address: CONTRACTS.ESCROW,
        abi: ESCROW_ABI,
        functionName: 'releaseFund',
        args: [orderId]
      })

      const receipt = await waitForTransactionReceipt(config, { hash })
      return { hash, receipt }
    } catch (error) {
      console.error('Failed to release fund:', error)
      throw error
    }
  }

  const getOrder = async (orderId: bigint): Promise<Order> => {
    try {
      const order = await readContract(config, {
        address: CONTRACTS.ESCROW,
        abi: ESCROW_ABI,
        functionName: 'getOrder',
        args: [orderId]
      })

      return order as Order
    } catch (error) {
      console.error('Failed to get order:', error)
      throw error
    }
  }

  const getNextOrderId = async (): Promise<bigint> => {
    try {
      const nextId = await readContract(config, {
        address: CONTRACTS.ESCROW,
        abi: ESCROW_ABI,
        functionName: 'nextOrderId'
      })

      return nextId as bigint
    } catch (error) {
      console.error('Failed to get next order ID:', error)
      throw error
    }
  }

  const getPlatformFee = async (): Promise<bigint> => {
    try {
      const fee = await readContract(config, {
        address: CONTRACTS.ESCROW,
        abi: ESCROW_ABI,
        functionName: 'platformFee'
      })

      return fee as bigint
    } catch (error) {
      console.error('Failed to get platform fee:', error)
      throw error
    }
  }

  const setPlatformFee = async (newFee: bigint) => {
    try {
      const hash = await writeContract(config, {
        address: CONTRACTS.ESCROW,
        abi: ESCROW_ABI,
        functionName: 'updatePlatformFee',  // Based on ABI, correct function name
        args: [newFee]
      })

      const receipt = await waitForTransactionReceipt(config, { hash })
      return { hash, receipt }
    } catch (error) {
      console.error('Failed to set platform fee:', error)
      throw error
    }
  }

  const getOwner = async (): Promise<Address> => {
    try {
      const owner = await readContract(config, {
        address: CONTRACTS.ESCROW,
        abi: ESCROW_ABI,
        functionName: 'owner'
      })

      return owner as Address
    } catch (error) {
      console.error('Failed to get owner:', error)
      throw error
    }
  }

  const watchOrderCreated = (callback: (log: any) => void) => {
    return watchContractEvent(config, {
      address: CONTRACTS.ESCROW,
      abi: ESCROW_ABI,
      eventName: 'OrderCreated',
      onLogs: callback
    })
  }

  const watchFundReleased = (callback: (log: any) => void) => {
    return watchContractEvent(config, {
      address: CONTRACTS.ESCROW,
      abi: ESCROW_ABI,
      eventName: 'FundReleased',
      onLogs: callback
    })
  }

  // New: Seller lists item
  const createListing = async (
    token: Address,
    price: bigint,
    itemDescription: string
  ) => {
    try {
      const hash = await writeContract(config, {
        address: CONTRACTS.ESCROW,
        abi: ESCROW_ABI,
        functionName: 'createListing',
        args: [token, price, itemDescription]
      })

      const receipt = await waitForTransactionReceipt(config, { hash })
      
      // Extract orderId from logs
      const log = receipt.logs.find(log => 
        log.address.toLowerCase() === CONTRACTS.ESCROW.toLowerCase()
      )
      
      return { hash, receipt, log }
    } catch (error) {
      console.error('Failed to create listing:', error)
      throw error
    }
  }

  // New: Buyer purchases listed item
  const buyListing = async (
    orderId: bigint,
    permit: PermitSingle,
    signature: Address
  ) => {
    try {
      const hash = await writeContract(config, {
        address: CONTRACTS.ESCROW,
        abi: ESCROW_ABI,
        functionName: 'buyListing',
        args: [orderId, permit, signature] as any
      })

      const receipt = await waitForTransactionReceipt(config, { hash })
      return { hash, receipt }
    } catch (error) {
      console.error('Failed to buy listing:', error)
      throw error
    }
  }

  // New: Get all active listing IDs
  const getActiveListings = async (): Promise<bigint[]> => {
    try {
      const listings = await readContract(config, {
        address: CONTRACTS.ESCROW,
        abi: ESCROW_ABI,
        functionName: 'getActiveListings'
      })

      return listings as bigint[]
    } catch (error) {
      console.error('Failed to get active listings:', error)
      throw error
    }
  }

  const watchListingCreated = (callback: (log: any) => void) => {
    return watchContractEvent(config, {
      address: CONTRACTS.ESCROW,
      abi: ESCROW_ABI,
      eventName: 'ListingCreated',
      onLogs: callback
    })
  }

  const watchListingPurchased = (callback: (log: any) => void) => {
    return watchContractEvent(config, {
      address: CONTRACTS.ESCROW,
      abi: ESCROW_ABI,
      eventName: 'ListingPurchased',
      onLogs: callback
    })
  }

  return {
    createOrder,
    createListing,
    buyListing,
    releaseFund,
    getOrder,
    getActiveListings,
    getNextOrderId,
    getPlatformFee,
    setPlatformFee,
    getOwner,
    watchOrderCreated,
    watchFundReleased,
    watchListingCreated,
    watchListingPurchased
  }
}
