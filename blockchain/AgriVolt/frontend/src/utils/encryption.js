import CryptoJS from 'crypto-js';

// Warning: In a real production app, never hardcode encryption keys in the frontend.
// This is done here strictly for a Hackathon proof-of-concept.
const SECRET_KEY = "AGRIVOLT_HACKATHON_SECRET_VAULT_KEY";

export const encryptData = (base64Data) => {
    return CryptoJS.AES.encrypt(base64Data, SECRET_KEY).toString();
};

export const decryptData = (encryptedData) => {
    const bytes = CryptoJS.AES.decrypt(encryptedData, SECRET_KEY);
    return bytes.toString(CryptoJS.enc.Utf8);
};

export const fileToBase64 = (file) => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result);
        reader.onerror = error => reject(error);
    });
};
