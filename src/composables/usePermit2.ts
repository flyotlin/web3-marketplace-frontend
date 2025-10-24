import { readContract, signTypedData, getAccount } from '@wagmi/core'
import { config } from '@/config/wagmi'
import { CONTRACTS } from '@/config/contracts'
import { PERMIT2_ABI } from '@/config/abis'
import type { PermitSingle } from '@/types'

export function usePermit2() {
  const getPermit2Allowance = async (token: `0x${string}`, owner: `0x${string}`) => {
    try {
      const result = await readContract(config, {
        address: CONTRACTS.PERMIT2,
        abi: PERMIT2_ABI,
        functionName: 'allowance',
        args: [owner, token, CONTRACTS.ESCROW]
      })
      
      return {
        amount: result[0],
        expiration: result[1],
        nonce: result[2]
      }
    } catch (error) {
      console.error('Failed to get Permit2 allowance:', error)
      throw error
    }
  }

  const signPermit2 = async (
    token: `0x${string}`,
    amount: bigint,
    deadline: bigint
  ): Promise<{ permit: PermitSingle; signature: `0x${string}` }> => {
    try {
      const account = getAccount(config)
      if (!account.address) throw new Error('Wallet not connected')

      const allowance = await getPermit2Allowance(token, account.address)
      const nonce = allowance.nonce

      const permit: PermitSingle = {
        permitted: {
          token,
          amount
        },
        nonce: BigInt(nonce),
        deadline
      }

      const domain = {
        name: 'Permit2',
        chainId: account.chainId!,
        verifyingContract: CONTRACTS.PERMIT2
      }

      const types = {
        PermitSingle: [
          { name: 'permitted', type: 'TokenPermissions' },
          { name: 'spender', type: 'address' },
          { name: 'nonce', type: 'uint256' },
          { name: 'deadline', type: 'uint256' }
        ],
        TokenPermissions: [
          { name: 'token', type: 'address' },
          { name: 'amount', type: 'uint256' }
        ]
      }

      const message = {
        permitted: {
          token: permit.permitted.token,
          amount: permit.permitted.amount
        },
        spender: CONTRACTS.ESCROW,
        nonce: permit.nonce,
        deadline: permit.deadline
      }

      const signature = await signTypedData(config, {
        domain,
        types,
        primaryType: 'PermitSingle',
        message
      })

      return { permit, signature }
    } catch (error) {
      console.error('Failed to sign Permit2:', error)
      throw error
    }
  }

  return {
    getPermit2Allowance,
    signPermit2
  }
}
