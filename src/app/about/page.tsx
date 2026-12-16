import type { Metadata } from "next";
import Link from "next/link";
import { getDictionary } from "@/lib/i18n/server";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = { title: "About" };

const content = {
  en: {
    title: "About LAGAAM",
    lead: "LAGAAM is a citizen-powered platform to document dangerous bus driving on Rajasthan's roads — private buses, sleeper coaches, Rajasthan Roadways (RSRTC) and school buses.",
    sections: [
      ["Why", "Passengers and road users see reckless driving every day, but individual complaints are scattered and easy to ignore. LAGAAM collects first-hand reports in one place so recurring concerns about the same vehicle become visible."],
      ["How reports are handled", "Every report starts as Pending Review. A moderator checks it for completeness, plausibility and privacy before anything is published. Reports describing the same incident are merged so they count once. Unreviewed complaints are never shown publicly."],
      ["What we are not", "We are not the police, the transport department or a court. A report is an allegation by a citizen, not a finding of guilt. We do not publish drivers' names or personal information."],
      ["Escalation", "When a bus receives several independent, evidence-supported, reviewed reports, an administrator may prepare a structured complaint for the relevant district transport authority. Nothing is sent automatically — a human approves every escalation, verifies the recipient and records the basis for sharing evidence."],
      ["Fairness", "Operators and owners can respond to or request correction of any profile. Requests are reviewed by a moderator, usually within 15 days."],
    ],
  },
  hi: {
    title: "LAGAAM के बारे में",
    lead: "LAGAAM राजस्थान की सड़कों पर ख़तरनाक बस ड्राइविंग को दर्ज करने का नागरिक-संचालित मंच है — प्राइवेट बसें, स्लीपर कोच, राजस्थान रोडवेज़ (RSRTC) और स्कूल बसें।",
    sections: [
      ["क्यों", "यात्री और सड़क उपयोगकर्ता रोज़ लापरवाह ड्राइविंग देखते हैं, पर अलग-अलग शिकायतें बिखरी रहती हैं। LAGAAM प्रत्यक्षदर्शी रिपोर्टों को एक जगह जुटाता है ताकि एक ही वाहन से जुड़ी बार-बार की चिंताएँ दिखाई दें।"],
      ["रिपोर्ट की प्रक्रिया", "हर रिपोर्ट पहले 'समीक्षा लंबित' रहती है। प्रकाशन से पहले मॉडरेटर उसकी पूर्णता, विश्वसनीयता और गोपनीयता जाँचते हैं। एक ही घटना की रिपोर्टें जोड़ दी जाती हैं ताकि वे एक बार गिनी जाएँ। बिना समीक्षा की शिकायतें कभी सार्वजनिक नहीं होतीं।"],
      ["हम क्या नहीं हैं", "हम पुलिस, परिवहन विभाग या अदालत नहीं हैं। रिपोर्ट एक नागरिक का आरोप है, दोष का निष्कर्ष नहीं। हम चालकों के नाम या निजी जानकारी प्रकाशित नहीं करते।"],
      ["शिकायत आगे भेजना", "जब किसी बस पर कई स्वतंत्र, सबूत-समर्थित, समीक्षित रिपोर्ट हों, तो व्यवस्थापक संबंधित ज़िला परिवहन प्राधिकरण के लिए संरचित शिकायत तैयार कर सकते हैं। कुछ भी अपने-आप नहीं भेजा जाता — हर बार मनुष्य स्वीकृति देता है और प्राप्तकर्ता की पुष्टि करता है।"],
      ["निष्पक्षता", "ऑपरेटर और मालिक किसी भी प्रोफ़ाइल पर जवाब दे सकते हैं या सुधार माँग सकते हैं। अनुरोधों की समीक्षा आमतौर पर 15 दिनों में होती है।"],
    ],
  },
};

export default async function AboutPage() {
  const { locale, t } = await getDictionary();
  const c = content[locale];
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-4xl font-bold sm:text-6xl">{c.title}</h1>
      <p className="mt-5 text-xl leading-relaxed">{c.lead}</p>
      <div className="mt-10 space-y-4">
        {c.sections.map(([h, body]) => (
          <Card key={h} className="p-6">
            <h2 className="text-2xl font-bold">{h}</h2>
            <p className="mt-2 leading-relaxed text-neutral-700">{body}</p>
          </Card>
        ))}
      </div>
      <div className="mt-10 flex flex-wrap gap-3">
        <Button asChild size="lg"><Link href="/report">{t.nav.report}</Link></Button>
        <Button asChild size="lg" variant="outline"><Link href="/privacy">{t.nav.privacy}</Link></Button>
      </div>
    </div>
  );
}
