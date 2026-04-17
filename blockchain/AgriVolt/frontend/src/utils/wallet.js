import { ethers } from 'ethers';

// DEMO MODE CONFIGURATION
export const DEMO_MODE = true;

export const getAvailableProviders = () => {
    const providers = [];
    if (window.ethereum) {
        if (window.ethereum.providers?.length) {
            window.ethereum.providers.forEach(p => {
                if (p.isMetaMask) providers.push({ name: 'MetaMask', provider: p });
                else if (p.isCoinbaseWallet) providers.push({ name: 'Coinbase Wallet', provider: p });
                else if (p.isBraveWallet) providers.push({ name: 'Brave Wallet', provider: p });
                else if (p.isOkxWallet || p.isOKExWallet) providers.push({ name: 'OKX Wallet', provider: p });
                else providers.push({ name: 'Injected Provider', provider: p });
            });
        } else {
            if (window.ethereum.isMetaMask) providers.push({ name: 'MetaMask', provider: window.ethereum });
            else if (window.ethereum.isCoinbaseWallet) providers.push({ name: 'Coinbase Wallet', provider: window.ethereum });
            else if (window.ethereum.isOkxWallet || window.ethereum.isOKExWallet) providers.push({ name: 'OKX Wallet', provider: window.ethereum });
            else providers.push({ name: 'Browser Wallet', provider: window.ethereum });
        }
    }
    return providers;
};

export const enforceSepolia = async (providerObj) => {
    try {
        const chainId = await providerObj.request({ method: 'eth_chainId' });
        if (chainId !== '0xaa36a7' && chainId !== 11155111n) {
            try {
                await providerObj.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: '0xaa36a7' }] });
            } catch (error) {
                if (error.code === 4902) alert("⚠️ Please add the Sepolia network to your wallet!");
                throw new Error("Wrong Network: Sepolia Required");
            }
        }
    } catch (e) { console.error("Network check failed", e); throw e; }
};

export const connectWalletService = async (selectedProvider) => {
    if(!selectedProvider && DEMO_MODE) {
        return { account: "0xDemoFarmerWallet69", balance: "10.0" };
    }
    if (!selectedProvider) throw new Error('No wallet provided or installed!');
    
    try {
        const accounts = await selectedProvider.request({ method: 'eth_requestAccounts' });
        await enforceSepolia(selectedProvider);
        
        const account = accounts[0];
        const provider = new ethers.BrowserProvider(selectedProvider);
        const balInfo = await provider.getBalance(account);
        const balance = ethers.formatEther(balInfo);
        
        return { account, balance };
    } catch (error) {
        if (error.code === 4001) throw new Error("⚠️ User rejected the request.");
        throw new Error("⚠️ Wallet connection failed.");
    }
};
