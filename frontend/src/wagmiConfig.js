import { createConfig, http } from 'wagmi'
import { mainnet, sepolia, hardhat } from 'wagmi/chains'
import { getDefaultConfig } from '@rainbow-me/rainbowkit'

export const config = getDefaultConfig({
    appName: 'Biometric Web ID',
    projectId: '04309ed1007e463f10ef9539d0d36636', // Placeholder for development
    chains: [hardhat, sepolia, mainnet],
    transports: {
        [hardhat.id]: http('http://127.0.0.1:8545'),
        [sepolia.id]: http(),
        [mainnet.id]: http(),
    },
})
