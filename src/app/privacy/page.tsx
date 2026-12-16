import type { Metadata } from "next";
import { getDictionary } from "@/lib/i18n/server";
import { Card } from "@/components/ui/card";
import { CorrectionForm } from "@/components/buses/correction-form";

export const metadata: Metadata = { title: "Privacy policy" };

const content = {
  en: {
    title: "Privacy policy",
    updated: "Draft for MVP — have this reviewed by counsel (DPDP Act, 2023) before launch.",
    sections: [
      ["What we collect", "Report details (registration number, place, time, categories, description), optional photos/videos, your name and an email or phone number. We store a one-way hash of your IP address to prevent spam; we never store the raw IP."],
      ["What is public", "Only reports approved by a moderator, using a moderator-reviewed summary. Your name is shown only as a first name, and only if you did not choose to hide it. Your contact details are never public."],
      ["Evidence", "Original uploads are stored in a private bucket accessible only to moderators. A file is published only after a moderator confirms that faces, other vehicles' plates and personal details are redacted."],
      ["Drivers and third parties", "We do not publish drivers' names, photos of faces or any personal information. Descriptions containing personal details are edited or rejected."],
      ["Sharing with authorities", "Reviewed report summaries may be shared with Rajasthan transport authorities. Your contact details are shared only with your consent or when legally required."],
      ["Retention", "Rejected reports and unused uploads are deleted after 90 days. Approved reports are retained while relevant to road safety, and you may request deletion at any time."],
      ["Your rights", "You may request access, correction or deletion of your data, or report a privacy concern, using the form below. We aim to respond within 15 days."],
    ],
    formTitle: "Correction, removal and privacy requests",
  },
  hi: {
    title: "गोपनीयता नीति",
    updated: "MVP मसौदा — लॉन्च से पहले विधिक समीक्षा (DPDP अधिनियम, 2023) करवाएँ।",
    sections: [
      ["हम क्या एकत्र करते हैं", "रिपोर्ट का विवरण (रजिस्ट्रेशन नंबर, स्थान, समय, श्रेणियाँ, विवरण), वैकल्पिक फ़ोटो/वीडियो, आपका नाम और ईमेल या फ़ोन नंबर। स्पैम रोकने के लिए हम आपके IP पते का एकतरफ़ा हैश रखते हैं; मूल IP कभी नहीं।"],
      ["क्या सार्वजनिक है", "केवल मॉडरेटर द्वारा स्वीकृत रिपोर्ट, मॉडरेटर-समीक्षित सारांश के साथ। आपका नाम केवल पहले नाम के रूप में और तभी दिखेगा जब आपने उसे छिपाना न चुना हो। संपर्क जानकारी कभी सार्वजनिक नहीं।"],
      ["सबूत", "मूल अपलोड निजी स्टोरेज में रहते हैं जिन्हें केवल मॉडरेटर देख सकते हैं। चेहरे, अन्य वाहनों की प्लेट और निजी विवरण छिपाने की पुष्टि के बाद ही फ़ाइल प्रकाशित होती है।"],
      ["चालक और अन्य व्यक्ति", "हम चालकों के नाम, चेहरों की तस्वीरें या कोई निजी जानकारी प्रकाशित नहीं करते।"],
      ["प्राधिकरणों के साथ साझा करना", "समीक्षित रिपोर्ट सारांश राजस्थान परिवहन प्राधिकरणों के साथ साझा किए जा सकते हैं। आपकी संपर्क जानकारी केवल आपकी सहमति या क़ानूनी आवश्यकता पर साझा होगी।"],
      ["भंडारण अवधि", "अस्वीकृत रिपोर्ट और अप्रयुक्त अपलोड 90 दिनों बाद हटा दिए जाते हैं। आप कभी भी हटाने का अनुरोध कर सकते हैं।"],
      ["आपके अधिकार", "नीचे दिए फ़ॉर्म से आप अपने डेटा तक पहुँच, सुधार या हटाने का अनुरोध कर सकते हैं। हम 15 दिनों में जवाब देने का प्रयास करते हैं।"],
    ],
    formTitle: "सुधार, हटाने और गोपनीयता अनुरोध",
  },
};

export default async function PrivacyPage() {
  const { locale } = await getDictionary();
  const c = content[locale];
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-4xl font-bold sm:text-5xl">{c.title}</h1>
      <p className="mt-3 text-sm text-muted">{c.updated}</p>
      <div className="mt-8 space-y-6">
        {c.sections.map(([h, body]) => (
          <section key={h}>
            <h2 className="text-xl font-bold">{h}</h2>
            <p className="mt-1 leading-relaxed text-neutral-700">{body}</p>
          </section>
        ))}
      </div>
      <Card id="corrections" className="mt-12 scroll-mt-24 border-ink p-5 sm:p-8">
        <h2 className="text-2xl font-bold">{c.formTitle}</h2>
        <div className="mt-5"><CorrectionForm defaultKind="removal" /></div>
      </Card>
    </div>
  );
}
