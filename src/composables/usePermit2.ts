import { signTypedData, getAccount } from '@wagmi/core'
import { config } from '@/config/wagmi'
import { CONTRACTS } from '@/config/contracts'
import { PermitTransferFrom, SignatureTransfer } from '@uniswap/permit2-sdk'
import type { Address } from 'viem'
import type { PermitSingle } from '@/types'


export function usePermit2() {
  const signPermit2 = async (
    token: Address,
    amount: bigint,
    deadline: bigint
  ): Promise<{ permit: PermitSingle; signature: Address }> => {
    try {
      const account = getAccount(config)
      if (!account.address) throw new Error('Wallet not connected')

      // SignatureTransfer doesn't require pre-approval, each signature is independent
      // Use random number + timestamp to ensure nonce uniqueness
      const nonce = BigInt(Date.now()) * 1000000n + BigInt(Math.floor(Math.random() * 1000000))

      // Data to sign
      const permitTransferFrom: PermitTransferFrom = {
        permitted: {
          token,
          amount,
        },
        spender: CONTRACTS.ESCROW,
        nonce,
        deadline,
      }

      // Convert to EIP-712 format
      const { domain, types, values } = SignatureTransfer.getPermitData(
        permitTransferFrom,
        CONTRACTS.PERMIT2,
        account.chainId!
      )

      // Sign with wagmi
      const signature = await signTypedData(config, {
        domain: {
          name: domain.name,
          chainId: account.chainId!,
          verifyingContract: domain.verifyingContract as `0x${string}`
        },
        types,
        primaryType: 'PermitTransferFrom',
        message: values as unknown as Record<string, unknown>
      })

      // Return permit to smart contract (no spender as it's obtained from msg.sender on-chain)
      const permitSingle: PermitSingle = {
        permitted: {
          token: permitTransferFrom.permitted.token as `0x${string}`,
          amount: BigInt(permitTransferFrom.permitted.amount.toString()),
        },
        nonce: BigInt(permitTransferFrom.nonce.toString()),
        deadline: BigInt(permitTransferFrom.deadline.toString()),
      }

      return { 
        permit: permitSingle,
        signature: signature,
       }
    } catch (error) {
      console.error('Failed to sign Permit2:', error)
      throw error
    }
  }

  return {
    signPermit2
  }
}
