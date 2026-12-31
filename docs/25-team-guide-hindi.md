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
- **Display Order** (साइडबार → Shortcuts): होम पेज के ऊपर वाली ख़बरें। ⋮⋮ से खींचकर ऊपर-नीचे करें, ✕ से हटाएँ, नीचे ✓ लगाकर जोड़ें (अधिकतम 13; नीचे की लिस्ट में सबसे नई ख़बर सबसे ऊपर), फिर *Save order*। (Admin/Editor)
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
- **Dashboard:** Published / Drafts / Pending / Scheduled / Breaking / Push गिनती और Latest Activity। गिनती वाले कार्ड पर क्लिक करने से Articles की वही लिस्ट खुलती है (Drafts, Scheduled, Live)। जिस कार्ड पर 0 है वह क्लिक नहीं होता।
- **Articles लिस्ट के टैब:** Published · Drafts · **Scheduled** (जो ख़बरें तय समय पर पब्लिश होंगी)। सबसे नई पब्लिश हुई ख़बर सबसे ऊपर रहती है; किसी ख़बर को एडिट करने से उसकी जगह नहीं बदलती।
- **Unused Images:** साइडबार Shortcuts → Unused Images: जो फोटो कहीं use नहीं हो रही, देखकर delete करें।
- **Team फ़ील्ड:** Designation, Contact, Active (बंद करने पर लॉगिन रुकता है), Author profile (उसकी नई ख़बरों में यही byline पहले से चुना रहता है)।
- **अपना Bio (27 Dec से):** ऊपर दाईं ओर अपनी फ़ोटो → Account (अपनी प्रोफ़ाइल) → **Bio** में अपना असली परिचय लिखें → **Save**। यही परिचय वेबसाइट पर आपके लेखक पेज पर नाम के नीचे दिखता है। (Author profile जुड़ा होना चाहिए; न जुड़ा हो तो Admin जोड़ दे।)
- **Display Order:** drag & drop भी चलता है।
- **Schedule (27 Dec से):** ख़बर खोलें → **Publish** के बगल में **Schedule** → तारीख़ और समय चुनें (भारत का समय, IST) → **Save**। ख़बर अपने-आप सेव होती है, जाँच होती है (फ़ोटो, टैग, SEO), window बंद होती है और **Scheduled** लिस्ट खुलती है। ख़बर उसी समय अपने-आप लाइव होगी (सर्वर हर मिनट देखता है)। कुछ कमी हो तो window में वजह लिखी आती है, ठीक करके फिर Save करें। समय बदलना हो तो फिर Schedule दबाकर नया समय चुनें (पुराना हट जाता है); रोकना हो तो Schedule → **Remove schedule**।

## Update: Breaking, Lead aur Video
- Article form mein ab **Lead, Breaking, YouTube URL** nahi hain.
- **Breaking (red bar):** menu → **Breaking News**.
  - **News Flash (sirf headline):** menu mein Breaking News ke neeche **News Flash** → headline likho → **Publish flash** (ya Enter). Koi story, photo ya URL nahi chahiye. Headline turant red bar mein aur News Flash page par dikhti hai. Galti ho to **Edit**, hatana ho to **Remove**. Raat **12 baje** (India time) din ke saare flash red bar se apne aap hat jate hain, naya din khali shuru hota hai.
  - **Nayi breaking khabar:** **Add new** → chhota form bharo → Publish. Khabar red bar mein aa jati hai.
  - Breaking News screen par ab sirf **Add new** hai (red bar ki list aur "Add a published story" Raghav ke kehne par hataye, 26 Dec). Breaking khabar ko hatana ho to **Articles** se khabar kholkar Delete karein (Trash mein jati hai, wahan se wapas aa sakti hai).
  - Website ki red bar par **NEWS FLASH** likha hai aur **ek samay par ek** (sabse nayi) headline dikhti hai, khiskti nahi. Headline par click karne se **News Flash page** (`/news-flash`) khulta hai: aaj ke saare flash aur breaking khabrein, samay ke saath. Kuch na ho to red bar nahi dikhta.
- **Home page ka upar wala hissa (26 Dec se):** sirf **Display Order** wali khabrein dikhti hain, usi kram mein: **number 1** sabse badi, baaki (12 tak) chhote card. Nayi khabar publish hone se ye khabrein hat-ti **nahi**; Display Order khali ho to upar ka hissa nahi dikhta. Khabar jodne ke liye: menu → **Display Order** → neeche **Add stories** mein khabron ke aage ✓ lagao (ek saath kai) → **+ Add selected** → **Save order**. Kram badalne ke liye ⋮⋮ pakad kar kheencho: box ungli/mouse ke saath chalta dikhta hai. Jis published khabar mein koi badlav abhi publish nahi hua (draft), woh bhi Display Order mein ja sakti hai: sirf kram badalta hai, draft waisa hi rehta hai. Sirf kabhi publish na hui khabar mana hoti hai.
- **Category list:** jis category ka "Show in menu" band hai (abhi Crime aur Politics) wo story form ki category list mein nahi dikhti. Jis purani story mein wo pehle se hai, usmein dikhti rehti hai. Dubara dikhane ke liye Categories mein "Show in menu" on karo.
- **Video:** Body mein `/` dabao → **YouTube Video**. YouTube ka link akela ek line mein paste karo to bhi video ban jata hai.
- **Tweet (X post):** Body mein `/` dabao → **Tweet (X post)**, ya X ka link akela ek line mein paste karo. Website par poora tweet dikhta hai (text, photo, video). Link vakya ke beech mein ho to wo sirf link rehta hai.
- **Photo / video body ke beech (26 Dec se):** editor ke toolbar mein sabse pehle **📷 Photo**, **🎬 Video**, **▶ YouTube** button hain. Photo/Video: ek chhota box khulta hai (31 Dec se): bada **⬆ Upload video / Upload photo** button → file chuno → "kis baare mein hai" aur credit (pehle se "Sachet Today") → **Upload and add to the story**; upload ka % dikhta hai, page band mat karna. Pehle se upload ki hui file ke liye neeche **Choose an already uploaded …** (video: MP4 ya WebM, 90 MB tak). YouTube: box mein link daalo. Site par photo/video ke neeche **caption (credit)** dikhta hai, jaise "बर्फ़बारी (PTI)".
- **Publish ke baad:** khabar, Breaking ya Tag publish/save hote hi page us section ke **main page** par aa jata hai (khabar → Articles list, Breaking → Breaking News list, Tag → Tags list), taaki agla turant bana sako. Publish na ho paye (jaise photo nahi) to form khula rehta hai aur galti likhi aati hai.
- **Articles** ab menu mein sabse upar (Home ke neeche, Breaking News se upar) hai.
- **Photo chunne ke baad** form mein uski badi preview dikhti hai.
- **SEO score:** har line par ginti aur limit dikhti hai: Heading x/110 (kam se kam 25), Meta Title x/60, Description x/160 (kam se kam 70).


## ख़बर में सब-हेडिंग और Meta Keywords (2026-12-21)
- किसी लाइन को Heading 2 / 3 / 4 बनाना: लाइन पर टैप करें, फिर ऊपर टूलबार में "Normal Text" → Heading 2। फ़ोन पर कीबोर्ड खुला हो तब भी टूलबार और Save पट्टी ऊपर दिखती रहती है।
- सबसे आसान: जिस लाइन पर टैप करें, उसके ठीक ऊपर "Text · H2 · H3 · H4" की छोटी पट्टी आती है। H2 = बड़ी, H3 = मध्यम, H4 = छोटी हेडिंग; Text = सामान्य लाइन।
- छोटा तरीका: नई लाइन की शुरुआत में `/` लिखें, मेनू से Heading 2 / 3 / 4 चुनें।
- Meta Keywords: पूरी लिस्ट कॉमा (,) के साथ लिखें या पेस्ट करें; हर keyword अलग बन जाएगा। (2026-12-24 से) Enter दबाना ज़रूरी नहीं, बॉक्स से बाहर क्लिक करते ही keywords बच जाते हैं। ये पेज के keywords टैग (Tags के साथ) में जाते हैं; पहले 10 news_keywords में।
- Tags (2026-12-22): जो टैग ख़बर में लगाए हैं, वे ख़बर के नीचे "टैग: #…" में दिखते हैं। इसलिए हर ख़बर में सही और साफ़ टैग लगाएँ, जैसे "Gold Price Today"।

## टॉपिक पेज और लेखक पेज (2026-12-23)
- हर टैग का अपना टॉपिक पेज है: `/topic/<URL>`, जैसे `/topic/gold-price-today`। ख़बर के नीचे टैग पर टैप करने से यही पेज खुलता है, जिसमें उस टैग की सारी ख़बरें होती हैं।
- टैग बनाते समय URL ख़ाली छोड़ दें, नाम से अपने-आप बन जाता है। Description में 1–2 लाइन लिखें; वह टॉपिक पेज पर सबसे ऊपर दिखती है।
- जिस टैग में 3 से कम ख़बरें हैं, उसका पेज Google को नहीं दिखाया जाता। इसलिए एक ही विषय के लिए एक ही टैग बार-बार इस्तेमाल करें, नए मिलते-जुलते टैग न बनाएँ।
- लेखक पेज: `/author/<URL>`। Admin → Team → Authors में अपनी फ़ोटो, पद (Role), असली परिचय (Bio) और X / LinkedIn जैसे लिंक भरें। ख़बर में Author में अपना नाम चुनें, तभी ख़बर आपके पेज पर दिखेगी और नाम पर टैप करने से आपका पेज खुलेगा ("न्यूज़ डेस्क" वाली ख़बरें किसी लेखक के पेज पर नहीं आतीं)।

## SEO के लिए सेटिंग (2026-12-23)
- Admin → Site settings → Social → **X**: साइट का X (Twitter) अकाउंट लिंक, अभी `https://x.com/Sachet_today`। इससे हर पेज पर `twitter:site` टैग लगता है।
- Site settings → Social में जिस अकाउंट का लिंक भरा है, सिर्फ़ उसी का आइकन फुटर में दिखता है। खाली छोड़ें तो आइकन छिप जाता है (अभी YouTube और Instagram खाली हैं)। लिंक `https://` से शुरू होना चाहिए।
- Admin → Site settings → **Facebook App ID**: सिर्फ़ तब भरें जब Facebook App बना हो (सिर्फ़ नंबर)। नहीं है तो ख़ाली छोड़ दें।
- Admin → Team → Authors → अपना नाम → **Profile links**: Label `X` और URL `https://x.com/<आपका-नाम>` डालें। आपकी ख़बरों पर `twitter:creator` टैग में आपका X हैंडल आएगा।
- "अपडेट" का समय ख़बर पर तभी दिखता है जब ख़बर में बड़ा बदलाव करके **Significant update** टिक करें। छोटे सुधार में टिक न करें (Google का नियम)।

## मुख्य बातें और शब्द गिनती (2026-12-24)
- ख़बर के बॉडी के ठीक नीचे **Words / Characters / Without spaces** की गिनती अपने-आप दिखती है और लिखते समय बदलती रहती है (हेडिंग और लिस्ट भी गिनी जाती हैं)।
- ख़बर में दिखने वाली "मुख्य बातें" AI नहीं हैं। पहली बात ख़बर का पहला वाक्य होती है; बाकी 2 बातें **अलग-अलग पैराग्राफ़** से चुनी जाती हैं (26 Dec से), जिनमें अंक, तारीख़ या रकम हो उन्हें पहले। "हालांकि…", "उन्होंने…" जैसे पिछले वाक्य पर टिके वाक्य नहीं चुने जाते। 3 से कम वाक्य हों तो यह बॉक्स नहीं दिखता।

## सारे ड्राफ़्ट एक साथ पब्लिश करना (2026-12-23)
- Articles की लिस्ट में ऊपर लाल बटन **Publish all drafts** है। यह सिर्फ़ Admin और Editor को दिखता है।
- बटन दबाने पर पहले सारे ड्राफ़्ट की लिस्ट आती है। जिस ख़बर को अभी लाइव नहीं करना, उसका टिक हटा दें, फिर **Next** दबाएँ।
- दूसरी बार पूछा जाता है "Are you sure?"। **Yes, publish** दबाते ही चुनी हुई ख़बरें वेबसाइट पर लाइव हो जाती हैं।
- जो ख़बर अधूरी है (फ़ोटो, सार, टैग, Meta वगैरह नहीं), वह ड्राफ़्ट ही रहती है, और स्क्रीन पर लिखा आता है कि क्या कमी है।
- Schedule की हुई ख़बरें इस लिस्ट में नहीं आतीं; वे अपने तय समय पर ही लाइव होंगी। जो ख़बर पहले से लाइव है और उसमें बदलाव अधूरा है, उसे यह बटन नहीं छूता।

## वेबसाइट बदलाव (26 Dec 2026, Raghav)
- होम पेज और ख़बरों के बीच से विज्ञापन (खाली "Advertisement" बॉक्स भी) अभी हटा दिए गए हैं।
- ख़बर के आख़िर में "ख़बर में कोई ग़लती दिखी?" हटा दिया।
- शेयर बटन: WhatsApp, Facebook, X, Telegram, Reddit, लिंक कॉपी।
- होम पेज पर लोगो या "होम" दबाने से पेज नया लोड होता है। एडिट के बाद होम पेज तुरंत बदलता है (ब्राउज़र का पुराना पेज अब ज़्यादा से ज़्यादा 30 सेकंड रहता है, पहले 5 मिनट)।
- नाम: "ताजा खबरें", "दिल्ली-NCR", "Utility"। कैटेगरी के नाम CMS में भी बदले जा सकते हैं (Categories)।

## किसी एक कैटेगरी का विज्ञापन (30 Dec 2026, Raghav)
- **Banners** स्क्रीन पर ऊपर **Show on** चुनें: **All pages** (हर पेज) या **Only उत्तराखंड** जैसी कोई कैटेगरी।
- कैटेगरी चुनकर जो बैनर लगाएँगे, वह सिर्फ़ उसी कैटेगरी के पेज और उसकी ख़बरों पर दिखेगा। वहाँ वह "All pages" वाले उसी साइज़ के बैनर की जगह लेता है; बाकी पेजों पर "All pages" वाला ही रहता है।
- जिस कैटेगरी में बैनर लगा है, उसके नाम के आगे ✓ दिखता है।
- कहाँ दिखेगा: Desktop 728×90 और Mobile 300×50 = कैटेगरी पेज में सबसे ऊपर। Desktop Right Column (300×50 / 300×250 / 300×600) = कैटेगरी पेज और उसकी ख़बरों के साइड में। बाकी साइज़ अभी वेबसाइट पर कहीं नहीं दिखते (होम और ख़बर के बीच के विज्ञापन बंद हैं)।

## किसी भी साइज़ का विज्ञापन – Any size (30 Dec 2026, Raghav)
- **Banners** → **Any size** टैब। तस्वीर किसी भी साइज़ की चलेगी (जैसे 1200×600 या 1080×1080); वह स्क्रीन की चौड़ाई में अपने आप फ़िट होती है, न खिंचती है न कटती है।
- हर विज्ञापन में **Show on** चुनें: **Desktop + Mobile** (एक ही तस्वीर दोनों पर), **Desktop only** या **Mobile only**।
- तीन जगहें: **Inside the story** (ख़बर के दूसरे पैराग्राफ़ के बाद), **End of the story** (ख़बर के आख़िर में, "ये भी पढ़ें" से पहले), **Top of the page** (कैटेगरी / ताज़ा ख़बरें / लेखक पेज में सबसे ऊपर)।
- एक जगह पर कई विज्ञापन लग सकते हैं – **+ Add an ad here** से; वेबसाइट पर वे एक के नीचे एक दिखते हैं। ऊपर **Show on: Only उत्तराखंड** चुनकर लगाया विज्ञापन सिर्फ़ उत्तराखंड के पेज और ख़बरों पर दिखता है (वहाँ पहले वह, फिर "All pages" वाले)।
- फ़ोटो अपने आप हल्की हो जाती है: वेबसाइट हर फ़ोन और कंप्यूटर को उसकी चौड़ाई की छोटी WebP कॉपी भेजती है। फिर भी 10 MB से बड़ी फ़ाइल नहीं चलेगी, और GIF (चलने वाला बैनर) हल्का नहीं होता।
- हर विज्ञापन के ऊपर छोटा "विज्ञापन" लिखा आता है। हटाना हो तो **Remove**, कुछ देर रोकना हो तो **Active** का टिक हटाएँ, फिर **Save**।

## विज्ञापनों की History (31 Dec 2026, Raghav)
- **Banners** → **History** टैब: अब तक लगे हर विज्ञापन की लाइन – उसकी तस्वीर, कहाँ लगा (साइज़ / जगह / कैटेगरी), लिंक, **कब लगा और किसने**, expiry, और **कब हटा और किसने**। ऊपर **Running / Scheduled / Expired / Paused / Removed** से छाँट सकते हैं।
- **Remove** दबाने पर विज्ञापन वेबसाइट से हट जाता है, पर History में रहता है। किसी लगे विज्ञापन की तस्वीर बदलें तो पुरानी तस्वीर वाली लाइन History में रहती है और नई लाइन बनती है।
- **Expiry की तारीख़ बीत चुकी हो** (जैसे 2027 की जगह 2017 लिख दिया) तो Save पर लाल ग़लती आती है – विज्ञापन चुपचाप छिपता नहीं।
- जो साइज़ अभी वेबसाइट पर कहीं नहीं दिखता (जैसे Mobile 300×600), उसकी लाइन में लिखा आता है "this size is not on the website at the moment"।
