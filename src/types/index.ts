export interface Order {
  buyer: `0x${string}`
  seller: `0x${string}`
  token: `0x${string}`
  amount: bigint
  itemDescription: string
  status: OrderStatus
  createdAt: bigint
}

export enum OrderStatus {
  Created = 0,
  Completed = 1
}

export interface Token {
  address: `0x${string}`
  symbol: string
  name: string
  decimals: number
}

export interface PermitSingle {
  permitted: {
    token: `0x${string}`
    amount: bigint
  }
  nonce: bigint
  deadline: bigint
}

export interface ToastMessage {
  id: string
  type: 'success' | 'error' | 'info' | 'warning'
  message: string
}
