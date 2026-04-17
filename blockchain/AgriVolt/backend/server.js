const express = require('express');
const cors = require('cors');
const qrcode = require('qrcode');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// Mock Databases for Hackathon
let users = []; // { id, email, password, role, walletAddress, isVerified }
let products = [];
let nextId = 1;

// --- AUTHENTICATION SYSTEM ---
app.post('/api/auth/signup', (req, res) => {
    const { email, password, role } = req.body;
    if(users.find(u => u.email === email)) return res.status(400).json({ message: "User exists" });
    const newUser = { id: users.length + 1, email, password, role, walletAddress: null, isVerified: false };
    users.push(newUser);
    res.json({ success: true, user: { id: newUser.id, email: newUser.email, role: newUser.role, isVerified: newUser.isVerified } });
});

app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body;
    const user = users.find(u => u.email === email && u.password === password);
    if(!user) return res.status(401).json({ message: "Invalid credentials" });
    res.json({ success: true, user: { id: user.id, email: user.email, role: user.role, isVerified: user.isVerified, walletAddress: user.walletAddress } });
});

app.post('/api/auth/link-wallet', (req, res) => {
    const { email, walletAddress } = req.body;
    const user = users.find(u => u.email === email);
    if(user) {
        user.walletAddress = walletAddress;
        res.json({ success: true, user });
    } else res.status(404).json({ message: "User not found" });
});

app.post('/api/farmer/verify', (req, res) => {
    const { email } = req.body;
    const user = users.find(u => u.email === email);
    if(user) {
        user.isVerified = true;
        res.json({ success: true });
    } else res.status(404).json({ message: "Not found" });
});

// --- PRODUCT MANAGEMENT ---
app.post('/api/products', async (req, res) => {
    try {
        const { name, price, quantity, location, farmerAddress, txHash } = req.body;
        const farmerUser = users.find(u => u.walletAddress === farmerAddress);
        const isVerified = farmerUser ? farmerUser.isVerified : false;

        const newProduct = {
            id: nextId++,
            name, price, quantity: parseInt(quantity), location, farmerAddress,
            txHash: txHash || "0xMockTxHash...",
            isVerifiedFarmer: isVerified,
            stage: 'Harvested',
            history: [{ stage: 'Harvested', timestamp: new Date(), by: farmerAddress, txHash: txHash || "0xMockTxHash..." }]
        };

        const qrContent = JSON.stringify({ id: newProduct.id, name, farmer: farmerAddress, isVerified });
        newProduct.qrCode = await qrcode.toDataURL(qrContent);

        products.push(newProduct);
        res.status(201).json({ success: true, product: newProduct });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

app.get('/api/products', (req, res) => {
    res.json(products);
});

app.get('/api/products/:id', (req, res) => {
    const product = products.find(p => p.id === parseInt(req.params.id));
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
    res.json(product);
});

// --- DELIVERY & SUPPLY CHAIN ---
app.post('/api/products/:id/purchase', (req, res) => {
    const { buyer, purchaseQuantity, txHash } = req.body;
    const product = products.find(p => p.id === parseInt(req.params.id));
    if (!product) return res.status(404).json({ message: 'Product not found' });
    
    const qty = parseInt(purchaseQuantity);
    if (product.quantity < qty) return res.status(400).json({ message: 'Not enough quantity' });

    product.quantity -= qty;
    const stage = product.quantity === 0 ? 'Sold Out' : 'Packed';
    product.stage = stage;
    product.history.push({ stage: 'Purchased & Packed', timestamp: new Date(), by: buyer, txHash });

    res.json({ success: true, product });
});

app.post('/api/products/:id/stage', (req, res) => {
    const { stage, updatedBy } = req.body;
    const product = products.find(p => p.id === parseInt(req.params.id));
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });

    product.stage = stage;
    product.history.push({ stage, timestamp: new Date(), by: updatedBy, txHash: "0xUpdateTxHash..." });

    res.json({ success: true, product });
});

// --- ANALYTICS & AI ---
app.get('/api/analytics/:address', (req, res) => {
    const address = req.params.address.toLowerCase();
    const farmerProducts = products.filter(p => p.farmerAddress && p.farmerAddress.toLowerCase() === address);
    let totalListed = farmerProducts.length, totalSold = 0, totalEarnings = 0;
    farmerProducts.forEach(p => {
        if(p.stage === 'Sold Out' || p.stage === 'Packed' || p.stage === 'In Transit' || p.stage === 'Delivered') {
            totalSold++;
            totalEarnings += (p.price * 1); // Mock simplification
        }
    });
    res.json({ totalListed, totalSold, totalEarnings, activeListings: totalListed - totalSold });
});

app.get('/api/ai/predict-price', (req, res) => {
    const { cropName } = req.query;
    if(!cropName) return res.json({ recommendedPrice: 0, trend: 'stable', confidence: 0 });
    const seed = cropName.length * 7;
    const basePrice = (seed % 20) + 2; 
    const volatility = Math.random() * 0.3;
    const finalPrice = basePrice * (1 + volatility);
    const trend = volatility > 0.15 ? 'High Demand 📈' : 'Stable Market 📊';
    res.json({ recommendedPrice: finalPrice.toFixed(2), trend, confidence: Math.floor(80 + Math.random() * 19) });
});

app.get('/qr/:productId', (req, res) => {
    const product = products.find(p => p.id === parseInt(req.params.productId));
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
    res.json(product);
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`AgriVolt Backend running on port ${PORT}`);
});
