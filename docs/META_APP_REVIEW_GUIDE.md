# Meta App Review Submission Guide — InstaPilot AI (`pilot.ai`)

**App ID:** `1579553920567627`  
**Business Portfolio:** `karthik` (`249669813272713`)  
**Login Config ID:** `1054174837704662`  
**Live App URL:** `https://pilotgram.vercel.app`  
**Webhook Callback:** `https://pilotgram-api.onrender.com/api/v1/webhooks/instagram`

---

## 1. Prerequisites Checklist (Meta Developer Console)
- [x] **App Mode:** `Published` (Live)
- [x] **Privacy Policy URL:** `https://pilotgram.vercel.app/privacy`
- [x] **Terms of Service URL:** `https://pilotgram.vercel.app/terms`
- [x] **Data Deletion URL:** `https://pilotgram.vercel.app/data-deletion`
- [x] **App Domains:** `pilotgram.vercel.app`, `pilotgram-api.onrender.com`
- [ ] **Tech Provider / Business Verification:** Complete Business Verification under **Meta Business Suite → Security Center** (Meta's App Review requires Tech Provider / Verified Business status to request Advanced Access).

---

## 2. Permissions to Submit & Copy-Paste Justifications

### A. `instagram_basic`
- **How our app uses it:**  
  Used immediately after Meta Unified Login OAuth to fetch the authenticated creator/business user's Instagram profile (`ig_user_id`, `username`, `account_type`, `profile_picture_url`) and display their Reels & Posts grid inside the Automation Builder so they can select which specific Reel/Post gets a Comment-to-DM rule.

### B. `instagram_manage_comments`
- **How our app uses it:**  
  Used to receive real-time `comments` webhooks when a follower comments a keyword (e.g. `LINK`, `PRICE`) on a selected Reel/Post, and to post an optional public reply (e.g. `"Sent you a DM! 🙌"`) via `POST /{comment_id}/replies`.

### C. `instagram_manage_messages`
- **How our app uses it:**  
  Used to send automated Private Replies (`recipient: { comment_id }`) with optional link buttons when a Reel comment matches a configured keyword, to handle `"I'm Following"` postback button taps (`messaging_postbacks`), and to power the Unified Inbox & AI DM assistant replies within Meta's 24-hour messaging window.

---

## 3. Screencast Script (2–3 Minutes, 1080p)
Record one continuous screen capture showing:
1. **OAuth Login (`0:00–0:35`):** Open `https://pilotgram.vercel.app/accounts`, click **+ Connect Instagram Account**, complete Facebook Login for Business, and show `@j.a.r.v.i.s_editz` connected.
2. **Comment-to-DM Setup (`0:35–1:15`):** Open `@j.a.r.v.i.s_editz` → **Comment Automation**, pick a Reel, set keyword `link`, add DM message + button URL, and click **Start Automation**.
3. **Live Instagram Test (`1:15–2:00`):** From a second Instagram account, comment `link` on that Reel and show the public reply + automated DM arriving on Instagram.
4. **Unified Inbox & AI DM Reply (`2:00–2:30`):** Send a DM on Instagram, show it arriving in **Unified Inbox** (`/inbox`), and show the AI / human reply delivering back to Instagram.

---

## 4. Reviewer Test Credentials
Provide Meta's App Review team with:
- **Demo Workspace URL:** `https://pilotgram.vercel.app/login`
- **Reviewer Email / Password:** Create a temporary `reviewer@pilotgram.app` workspace user in `/users` before submitting, and revoke it after approval.
