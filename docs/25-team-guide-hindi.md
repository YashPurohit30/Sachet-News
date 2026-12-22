# 25 टीम गाइड (आसान भाषा में) – कौन क्या कर सकता है

Admin पैनल: https://sachet-news.vercel.app/admin  (कई लोग एक साथ अपने-अपने लॉगिन से काम कर सकते हैं)

## 3 तरह के लॉगिन
| रोल | कौन | क्या कर सकता है |
|---|---|---|
| **Admin** | Yash | सब कुछ – बैनर और Team (नए लोग जोड़ना) भी |
| **Editor** | Raghav | ख़बर लिखना, **Publish** करना, पेंडिंग ख़बरें Approve करना, कैटेगरी, फोटो, लाइव ब्लॉग |
| **Writer / Intern** | कॉलेज के बच्चे | ख़बर पूरी लिख सकते हैं, पर **Publish नहीं**। Publish दबाने पर ख़बर Editor के पास "Pending Approval" में जाती है |

## नया आदमी कैसे जोड़ें (सिर्फ Admin)
1. Admin में लॉगिन → बाईं तरफ **Users** → **Create New**.
2. Email, नाम, **Role** चुनें (Editor या Writer / Intern), पासवर्ड डालें → Save.
3. उस आदमी को Email + पासवर्ड बताएँ। वह लॉगिन करके अपना पासवर्ड **Account** पेज से बदल ले।
(पासवर्ड भूल जाए तो Admin उसी यूज़र को खोलकर नया पासवर्ड डाल सकता है।)

## Writer की ख़बर कैसे छपेगी
1. Writer ख़बर लिखकर **Publish** दबाता है → ख़बर **Draft + Pending Approval** हो जाती है (साइट पर नहीं आती)।
2. Editor/Admin Dashboard में **Pending Approval** खोलकर ख़बर पढ़ता है, ठीक करता है और **Publish** दबाता है → ख़बर लाइव।

## ध्यान रखें
- एक ही ख़बर पर दो लोग एक साथ एडिट नहीं कर सकते – सिस्टम दूसरे को रोक देता है (ख़बर खोने से बचाव)।
- Publish के लिए **मुख्य फोटो** ज़रूरी है (Editor/Admin के लिए)।
- हर कोई सिर्फ़ अपना पासवर्ड बदल सकता है; Role सिर्फ़ Admin बदल सकता है।

## नए फ़ीचर (2026-12-09)
- **Display Order** (साइडबार → Shortcuts): होम स्लाइडर की टॉप ख़बरें ↑ ↓ से ऊपर-नीचे करें, ✕ से हटाएँ, नीचे से जोड़ें (अधिकतम 20), फिर *Save order*। (Admin/Editor)
- **Breaking News / Post for Approval**: साइडबार के Shortcuts में सीधे लिंक।
- **Tags**: Content Creation → Tags में बनाएँ, ख़बर के SEO टैब में चुनें। टैग के पब्लिक पेज नहीं बनते (SEO के लिए जानबूझकर)।
- **Author**: नई ख़बर में डिफ़ॉल्ट "न्यूज़ डेस्क" चुना रहता है; नामी रिपोर्टर हो तो बदलें।
- **Push Notification**: Content Creation → Push Notifications। *Send now* टिक करके Save। चलने के लिए Vercel में `ONESIGNAL_APP_ID` और `ONESIGNAL_API_KEY` डालना ज़रूरी है (OneSignal खाता बनने के बाद); तब तक "Not configured" दिखेगा, कुछ भेजा नहीं जाएगा।
- **Role बदलना + Logout (Admin)**: Team → Users → यूज़र खोलें → Role बदलें → Save → *Log out this user everywhere*। इससे नया Role तुरंत लागू होता है।

## और नए फ़ीचर (2026-12-09, दूसरा हिस्सा)
- **Revision / Reject:** Writer की Pending ख़बर खोलो → साइडबार के *Review* बॉक्स में note लिखकर *Revision required* या *Reject*। Writer को अपनी ख़बर में note दिखता है; सुधारकर फिर Publish (=Send for approval) दबाता है। ठीक लगे तो Editor सीधे *Publish* दबाए (Approve)।
- **Writer सिर्फ़ अपनी ख़बरें** एडिट कर सकता है (और सबकी छपी हुई देख सकता है)।
- **Trash:** ख़बर *Delete* करने पर Trash में जाती है; ख़बरों की लिस्ट में Trash से Restore करें।
- **Activity Log (Admin):** Team → Activity Log: किसने क्या किया (create, edit, send, approve, publish, reject, trash)।
- **Dashboard:** Published / Drafts / Pending / Scheduled / Breaking / Push गिनती और Latest Activity।
- **Unused Images:** साइडबार Shortcuts → Unused Images: जो फोटो कहीं use नहीं हो रही, देखकर delete करें।
- **Team फ़ील्ड:** Designation, Contact, Active (बंद करने पर लॉगिन रुकता है), Author profile (उसकी नई ख़बरों में यही byline पहले से चुना रहता है)।
- **Display Order:** drag & drop भी चलता है।
- **Schedule:** समय पर अपने-आप छपने के लिए एक cron चाहिए – `docs/publish-scheduled.workflow.yml` और Vercel में `CRON_SECRET` (देखें docs)।

## Update: Breaking, Lead aur Video
- Article form mein ab **Lead, Breaking, YouTube URL** nahi hain.
- **Breaking:** khabar Publish karo → menu → **Breaking News** → list se khabar chuno → **+ Add to Breaking**.
- **Lead (home slider):** menu → **Display Order** → khabar chuno → **+ Add** → **Save order**.
- **Video:** Body mein `/` dabao → **YouTube Video**.


## ख़बर में सब-हेडिंग और Meta Keywords (2026-12-21)
- किसी लाइन को Heading 2 / 3 / 4 बनाना: लाइन पर टैप करें, फिर ऊपर टूलबार में "Normal Text" → Heading 2। फ़ोन पर कीबोर्ड खुला हो तब भी टूलबार और Save पट्टी ऊपर दिखती रहती है।
- सबसे आसान: जिस लाइन पर टैप करें, उसके ठीक ऊपर "Text · H2 · H3 · H4" की छोटी पट्टी आती है। H2 = बड़ी, H3 = मध्यम, H4 = छोटी हेडिंग; Text = सामान्य लाइन।
- छोटा तरीका: नई लाइन की शुरुआत में `/` लिखें, मेनू से Heading 2 / 3 / 4 चुनें।
- Meta Keywords: पूरी लिस्ट कॉमा (,) के साथ पेस्ट करें और Enter दबाएँ; हर keyword अलग बन जाएगा। पेज पर पहले 10 keywords जाते हैं।
- Tags (2026-12-22): जो टैग ख़बर में लगाए हैं, वे ख़बर के नीचे "टैग: #…" में दिखते हैं। पाठक टैग पर टैप करे तो उस टैग वाली सारी ख़बरें खुलती हैं (खोज पेज)। इसलिए हर ख़बर में सही और साफ़ टैग लगाएँ, जैसे "Gold Price Today"।
