# WhatsApp check: step-by-step setup

This file is the full plan. The code in this repo is already ready.
You do the Meta account steps. Then you paste five values in the
server settings. The check goes live with no code change.

## What "live" means

1. A person sends a suspicious message to your WhatsApp business number.
2. Meta sends that message to your server at one web address:
   `https://scamguard-omega.vercel.app/api/whatsapp/webhook`
3. Your server checks the message once, in memory, sends back
   one reply: safe, caution or danger, with a score, and only then
   answers Meta. On Vercel the reply must go before the answer to
   Meta, or the answer can be cut off and never arrive.
4. No message is saved. No name or number is saved with the message.
5. The website button "Check on WhatsApp" opens the same number.

## The five settings

| Setting | What it is | Secret? | Where it comes from |
|---|---|---|---|
| `WHATSAPP_TOKEN` | Permanent token that lets your server send replies | Yes | Meta Business Settings, system user |
| `WHATSAPP_PHONE_ID` | Phone number ID of your business number. Not the phone number itself. | No | Meta WhatsApp Manager, API Setup page |
| `WHATSAPP_APP_SECRET` | Secret of your Meta app. Proves a webhook call really came from Meta. | Yes | Meta app dashboard, basic settings |
| `WHATSAPP_VERIFY_TOKEN` | A long random word you choose. You type the same word in Meta and in the settings. | Treat as secret | You make it up |
| `VITE_WHATSAPP_CHECK_NUMBER` | Your public business number, country code + digits only, for example `919876543210` | No. It is public. | Your new business number |

Optional: `WHATSAPP_GRAPH_VERSION`, default `v21.0`.
Change it only if Meta tells you to move to a new version.

## Where to paste each setting

- `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_ID`, `WHATSAPP_APP_SECRET`,
  `WHATSAPP_VERIFY_TOKEN`: paste them in the **server settings of your
  host** (Vercel project settings, environment variables). In Freebuff
  you can also save them under **Settings → Project settings → Secrets**.
  Never paste a secret token in chat. Never put it in code.
- `VITE_WHATSAPP_CHECK_NUMBER`: paste it in the **build settings** of
  your host, because the website reads it when it is built. On Vercel:
  Project → Settings → Environment Variables, then redeploy.
  This value is a public phone number. It is not a secret.

After you add the four server settings on Vercel, redeploy once.
Then open `https://scamguard-omega.vercel.app/api/whatsapp/status`.
It shows `ready: true` only when all four server settings are set.
It never shows the value of a setting.

## Part A: Make the Meta account (about 30 minutes)

1. Open `https://business.facebook.com` and sign in with a Facebook
   account. Use the same account you will keep for this project.
2. Open `https://developers.facebook.com/apps` and click **Create App**.
3. Give the app a name, for example `ScamGuard WhatsApp Check`.
4. Choose the use case **Connect with customers through WhatsApp**.
5. Choose an existing business portfolio, or create a new one.
   A portfolio is Meta's word for the business account that owns
   the app, the number and the billing.
6. Click **Create app**. Meta takes you to the WhatsApp quick start.
7. Click **Start using the API**.
8. Meta gives you a free **test number** at once. You can test with it
   today. The test number can message only numbers you list in advance.
   That is enough to test your own phone.

Write down two values from the **API Setup** page now, before you move on:

- the **WhatsApp Business Account ID** (you need it in Part C),
- the **phone number ID** of the test number
  (this becomes `WHATSAPP_PHONE_ID` during testing).

## Part B: Test with the free test number (about 15 minutes)

1. On the API Setup page, click **Generate access token**.
   This first token is temporary. It dies in about a day.
   Use it only for this test.
2. Send the first test message to your own phone number.
   Meta shows a ready-made `hello_world` message for this.
3. Reply to that message from your phone. This opens a **24-hour
   window**. During the window your server may reply to that person
   with a normal text message. After the window closes, your server
   may send only an approved template message (see the note in Part E).
4. Now set up the webhook, so Meta can send replies to your server:
   - In the app dashboard, open **WhatsApp → Configuration**.
   - Click **Edit** on the webhook.
   - Callback URL: `https://scamguard-omega.vercel.app/api/whatsapp/webhook`
   - Verify token: make one up now. Use a long random word with
     letters and numbers, for example `scamguard-verify-9f31x7q`.
     Write it down. This same word goes into `WHATSAPP_VERIFY_TOKEN`.
   - Click **Verify and save**. Meta calls your server.
     Your server answers only if `WHATSAPP_VERIFY_TOKEN` is already
     set on the host. So do this order:
     1. First paste the word into the host settings as
        `WHATSAPP_VERIFY_TOKEN`, and redeploy.
     2. Then click **Verify and save** in Meta.
   - Under **Webhook fields**, subscribe to **messages**.
5. Next, the app secret. In the app dashboard open
   **Settings → Basic**. Copy the **App Secret**.
   Paste it into the host settings as `WHATSAPP_APP_SECRET`
   and redeploy. From now on your server checks every Meta call
   with this secret and refuses any call without a valid check.
6. Paste the test phone number ID into the host settings as
   `WHATSAPP_PHONE_ID`. Redeploy.
7. Paste the temporary token from step B1 into the host settings as
   `WHATSAPP_TOKEN`. Redeploy. (Testing only. Part C replaces it
   with a permanent token.)
8. Test the full loop:
   - Open `https://scamguard-omega.vercel.app/api/whatsapp/status`.
     It must show `ready: true`.
   - Send a fake bank message to the test number from your phone.
   - Within a few seconds you must get a reply that starts with
     `ScamGuard: DANGER` or `ScamGuard: CAUTION`, with one short
     reason and one next-step line.
   - Send a normal message like `Meeting is at 4 pm tomorrow`.
     You must get a `SAFE` reply with a low score.
9. Read the common failures in Part F if a step fails.

## Part C: Make the token permanent (about 10 minutes)

The temporary token dies in about a day. A live service needs a
permanent token. This takes three parts.

1. Open `https://business.facebook.com/settings`.
2. **Users → System users → Add.** Name it `ScamGuard Server`.
   Role: **Admin**.
3. Open that system user. **Add assets:**
   - your app (full control),
   - your WhatsApp Business Account (full control).
4. **Generate new token** for the system user.
   Permissions (tick all three):
   - `business_management`
   - `whatsapp_business_messaging`
   - `whatsapp_business_management`
5. Copy the token **once**. Meta shows it only once.
   Paste it into the host settings as `WHATSAPP_TOKEN`, replacing
   the temporary test token. Redeploy.
6. Test the loop again (step B8). If it still replies, the permanent
   token works and the test number is live through your server.

Never paste this token in chat, in a file in the repo, or in a
screenshot. If it leaks, make a new one in the same place and
paste the new one into the host settings.

## Part D: Add your real business number (about 20 minutes)

Meta rules: a number can be on the Cloud API **or** on the normal
WhatsApp or WhatsApp Business app. It cannot be on both at the same time.
So use one of these choices:

- **Best choice:** a new SIM or eSIM with its own number.
  Your personal number stays untouched.
- Second choice: a spare number you no longer use in the app.
- Do not use your daily personal number. Moving it to the API
  removes it from the normal WhatsApp app.

Steps:

1. In WhatsApp Manager open **Phone numbers → Add phone number**.
2. Enter the new number. Choose how Meta sends the code (SMS or call).
   Enter the code.
3. Set a display name, for example `ScamGuard Check`.
   Meta approves or refuses this name. A plain, honest name passes.
4. Set a 6-digit PIN (Meta calls it two-step verification PIN).
   Write it down and keep it safe. Meta asks for it when you
   register the number, and it protects the number.
5. Register the number. In the dashboard you will see a
   **Register** step. If it asks you to call Meta's register step
   from code, use this one-time call with your permanent token:

   ```bash
   curl -X POST "https://graph.facebook.com/v21.0/<PHONE_NUMBER_ID>/register" \
     -H "Authorization: Bearer <WHATSAPP_TOKEN>" \
     -H "Content-Type: application/json" \
     -d '{"messaging_product": "whatsapp", "pin": "<YOUR_6_DIGIT_PIN>"}'
   ```

   Replace `<PHONE_NUMBER_ID>`, `<WHATSAPP_TOKEN>` and
   `<YOUR_6_DIGIT_PIN>` with your own values. Do not send this
   call with real secrets pasted in a public chat.
6. Copy the **new phone number ID** of this real number.
   Paste it into the host settings as `WHATSAPP_PHONE_ID`,
   replacing the test number ID. Redeploy.
7. Run the status page again. It must still show `ready: true`.
8. Send a fake bank message to the **real** number from a second
   phone or from a friend's phone. You must get the reply.
9. Turn on the website button:
   - Set `VITE_WHATSAPP_CHECK_NUMBER` to the real number with
     country code, digits only, for example `919876543210`.
   - Redeploy the website. The build reads this value.
   - Open the site. The card under the text box now shows a green
     **Check on WhatsApp** button instead of the "coming" note.
10. Update the QR poster text if you print new posters later.
    The old poster still works: it opens the website, and the
    website now shows the live button.

## Part E: Billing, limits and rules you must know

### What Meta charges (India, from 1 October 2026)

- A person messaging you costs nothing. Incoming messages are free.
- Your reply inside the 24-hour window is a **service message**.
- The first **1,000 service replies per month per number are free**.
- After that, Meta charges **₹0.115 per delivered reply**, plus 18% GST.
  That is about ₹0.136 per reply with tax.
  Examples: 1,000 extra replies ≈ ₹136. 10,000 extra replies ≈ ₹1,357.
- There is no charge if a reply is not delivered.
- Marketing messages (ads you start) cost more, about ₹0.8631 each.
  This service sends no marketing messages, so you do not pay that rate.

### What you must set up before real users arrive

1. **Payment method.** In Business Settings open **Billing**.
   Add a card or UPI method Meta accepts for India.
   Without it, Meta stops sending after the free tier ends.
2. **Business verification.** Meta asks your business to verify
   itself (documents). Do it in Business Settings → Business info.
   Until then your daily new-user limit stays low (about 250 people
   a day). After verification it rises (2,000 a day and more).
   For a test with family and friends, the free test number in
   Part B is enough and needs no payment method.
3. **The 24-hour rule.** Your server can reply with a normal text
   only inside 24 hours of the person's last message. That fits
   this service: the person writes first, your server answers at once.
   If a person writes again later, a new 24-hour window opens.
   You never need an approved template for this flow.
   Do not use the number for ads or bulk sends. That is a different
   kind of message, with different price and approval rules.

### Choose direct Meta, or a provider?

- **Direct Meta (this setup):** you pay Meta's rates only.
  No monthly fee. You own the number, the app and the token.
  This repo is already built for this path. **Recommended.**
- **A provider** (for example Twilio, Wati, Interakt, AiSensy):
  costs a monthly fee plus Meta's rates, and adds their dashboard.
  Use one only if you want a ready-made inbox, team seats or
  template tools, and you accept the extra monthly cost.
  If you pick a provider later, the webhook in this repo is not
  used. The provider gives you its own webhook. That is a new
  small code change, not a new server.

## Part F: If something fails

| Symptom | Likely cause | Fix |
|---|---|---|
| Status page shows `ready: false` | A setting is missing or empty on the host | Open the `missing` list on that page. Paste each named setting. Redeploy. |
| Meta says "Verify and save" failed | `WHATSAPP_VERIFY_TOKEN` on the host does not match the word in Meta | Paste the same word in both places. Redeploy the host first, then verify in Meta again. |
| Meta webhook calls get 503 | `WHATSAPP_APP_SECRET` is not set on the host | Paste it in the host settings. Redeploy. |
| User sends a message, no reply arrives | Token or phone number ID is wrong, or the 24-hour window closed | Check `WHATSAPP_TOKEN` and `WHATSAPP_PHONE_ID` on the host. Ask the user to send a new message to open a fresh window. |
| Reply works on the test number, not on the real number | The host still holds the test number ID | Paste the real number ID as `WHATSAPP_PHONE_ID`. Redeploy. |
| Website button still shows "Coming" | `VITE_WHATSAPP_CHECK_NUMBER` is empty, or the site was not rebuilt | Set it in the build settings with country code, digits only. Redeploy the website. |
| "Token expired" errors after a day | The temporary token from Part B is still in use | Do Part C. Use the permanent system-user token. |
| Meta stops replies after some use | Free tier ended and no payment method is set | Add the payment method in Business Settings → Billing (Part E). |

## Part G: Final switch-on checklist

- [ ] Status page shows `ready: true`.
- [ ] A fake bank message to the real number gets a `DANGER` reply.
- [ ] A normal message to the real number gets a `SAFE` reply.
- [ ] The website shows the green **Check on WhatsApp** button.
- [ ] The button opens WhatsApp to your real number with a help text ready.
- [ ] Payment method is added in Business Settings → Billing.
- [ ] The permanent token (Part C) is in the host settings.
- [ ] The number ID in the host settings is the **real** number, not the test number.
- [ ] No secret value exists in chat, in code, or in a screenshot.

When every box is ticked, the WhatsApp check is live.
No code change is needed at switch-on time.
