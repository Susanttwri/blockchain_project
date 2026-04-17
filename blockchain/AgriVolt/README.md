# 🌱 AgriVolt Chain - Hackathon MVP Start Guide

AgriVolt Chain is a blockchain-powered agricultural supply chain platform. This MVP provides a modern UI with an AI price predictor, QR code generation for supply chain transparency, and smart contract connections for the blockchain elements.

## 📂 Project Structure
- **`/contracts`**: Solidity smart contract (`AgriVolt.sol`) for on-chain product listing, supply tracking, and purchasing.
- **`/backend`**: Node.js/Express server (`server.js`) that handles QR code generation, mock database, and an AI mock endpoint.
- **`/frontend`**: React frontend `App.jsx` which contains a Marketplace, Farmer Dashboard, and a QR Tracker UI styled beautifully with TailwindCSS.

---

## 🚀 Step 1: Smart Contract Deployment
You have two options for the hackathon: Local (Hardhat) or Remix.

### via Remix IDE (Fastest for Hackathons)
1. Go to [Remix IDE](https://remix.ethereum.org/).
2. Create a new file `AgriVolt.sol` and paste the contents from `/contracts/AgriVolt.sol`.
3. Compile the contract under the Solidity Compiler tab.
4. Go to "Deploy & Run Transactions", choose "Injected Provider - MetaMask" to deploy to Polygon Mumbai/Amoy or a local testnet.
5. Click **Deploy** and confirm in MetaMask.
6. Copy the **Contract Address** after deployment. You will need this to wire up the React components properly during your final integration.

---

## 💻 Step 2: Running the Backend

The backend provides crucial APIs including QR code generation for product tracking and AI price prediction.

1. Open a terminal and navigate to the backend directory:
   ```bash
   cd AgriVolt/backend
   npm install
   ```
2. Run the server:
   ```bash
   npm start
   ```
   *The server will start on `http://localhost:5000`.*

---

## 🎨 Step 3: Running the Frontend

The frontend is built for Vite to allow extremely fast Hot Module Replacement during the hackathon. Let's set it up quickly:

1. Open another terminal and create the Vite app framework in the frontend folder if you haven't:
   ```bash
   cd AgriVolt/frontend
   npx -y create-vite@latest . --template react
   npm install
   npm install react-router-dom ethers tailwindcss postcss autoprefixer
   ```
2. Initialize TailwindCSS:
   ```bash
   npx tailwindcss init -p
   ```
3. Add Tailwind directives to your `index.css`:
   ```css
   @tailwind base;
   @tailwind components;
   @tailwind utilities;

   body {
     background-color: #111827; /* gray-900 */
     color: white;
   }
   ```
4. Configure your `tailwind.config.js`:
   ```javascript
   /** @type {import('tailwindcss').Config} */
   export default {
     content: [
       "./index.html",
       "./src/**/*.{js,ts,jsx,tsx}",
     ],
     theme: {
       extend: {},
     },
     plugins: [],
   }
   ```
5. Overwrite the default `src/App.jsx` with the one provided in this directory.
6. Run the frontend:
   ```bash
   npm run dev
   ```

---

## 🌟 Hackathon Demo Flow
1. **Connect Wallet:** Click "Connect Wallet" on the nav bar. Your MetaMask will pop up.
2. **Farmer Dashboard:** Navigate to the Farmer page. Type in a crop name (e.g. "Wheat") and watch the mock **AI Price Predictor** kick in. Fill out the forms and submit.
3. **QR Tracker:** Because of our mock backend, the backend automatically generates a QR base64 code and attaches it to the newly created crop. Navigate to the QR Tracker, type in ID `1`, and hit "Track Now". You will see an awesome supply chain timeline.
4. **Marketplace:** Switch to the marketplace to see it live!
