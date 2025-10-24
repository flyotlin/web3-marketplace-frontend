export const CONTRACTS = {
  ESCROW: import.meta.env.VITE_ESCROW_CONTRACT_ADDRESS as `0x${string}`,
  PERMIT2: import.meta.env.VITE_PERMIT2_ADDRESS as `0x${string}`,
  PYUSD: import.meta.env.VITE_PYUSD_ADDRESS as `0x${string}`,
  USDC: import.meta.env.VITE_USDC_ADDRESS as `0x${string}`,
}

export const CHAIN_ID = Number(import.meta.env.VITE_CHAIN_ID)
export const RPC_URL = import.meta.env.VITE_RPC_URL

export const TOKENS = [
  {
    address: CONTRACTS.PYUSD,
    symbol: 'PYUSD',
    name: 'PayPal USD',
    decimals: 6
  },
  {
    address: CONTRACTS.USDC,
    symbol: 'USDC',
    name: 'USD Coin',
    decimals: 6
  }
]
