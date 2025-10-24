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

      // 使用 SignatureTransfer 不需要預先授權，每次簽名都是獨立的
      // 使用隨機數 + 時間戳來確保 nonce 唯一性
      const nonce = BigInt(Date.now()) * 1000000n + BigInt(Math.floor(Math.random() * 1000000))

      // 要簽的東西
      const permitTransferFrom: PermitTransferFrom = {
        permitted: {
          token,
          amount,
        },
        spender: CONTRACTS.ESCROW,  // TODO: 這樣對嗎？
        nonce,
        deadline,
      }

      // 把要簽的東西轉成 EIP-712 的格式
      const { domain, types, values } = SignatureTransfer.getPermitData(
        permitTransferFrom,
        CONTRACTS.PERMIT2,
        account.chainId!
      )

      // 用 wagmi 簽名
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

      // 返回 permit 給智能合約（不包含 spender，因為鏈上會從 msg.sender 獲取）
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
