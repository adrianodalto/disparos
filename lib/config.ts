
export const config = {
    accessToken: process.env.WHATSAPP_ACCESS_TOKEN || '',
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID || '',
    verifyToken: process.env.WEBHOOK_VERIFY_TOKEN || 'my_secure_token',
    version: 'v18.0'
};
