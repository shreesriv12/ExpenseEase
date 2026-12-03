const config = () => ({
  accountSid: process.env.TWILIO_ACCOUNT_SID,
  authToken: process.env.TWILIO_AUTH_TOKEN,
  messagingServiceSid: process.env.TWILIO_MESSAGING_SERVICE_SID,
});

export async function sendSms({ to, body }) {
  const { accountSid, authToken, messagingServiceSid } = config();
  if (!accountSid && !authToken && !messagingServiceSid) return false;
  if (!accountSid || !authToken || !messagingServiceSid)
    throw new Error("Twilio credentials are incomplete");
  if (!/^\+[1-9]\d{7,14}$/.test(to))
    throw new Error("Recipient phone number must use E.164 format");

  const authorization = Buffer.from(`${accountSid}:${authToken}`).toString("base64");
  const response = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`,
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${authorization}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        To: to,
        MessagingServiceSid: messagingServiceSid,
        Body: body,
      }),
    },
  );
  if (!response.ok)
    throw new Error(`Twilio rejected the SMS request (HTTP ${response.status})`);
  return true;
}
