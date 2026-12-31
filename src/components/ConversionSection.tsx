import { useState } from 'react';
import { ChevronDown, KeyRound, CalendarClock, ShieldCheck, Share2 } from 'lucide-react';
import type { Language } from '../i18n/translations';

interface ConversionSectionProps {
  lang: Language;
  className?: string;
}

const SHARE_URL = 'https://whautomatation.onrender.com';
const SHARE_TEXT = `Schedule WhatsApp messages & set AI auto-replies for free without QR scan: ${SHARE_URL}`;

interface StepItem {
  num: string;
  title: string;
  desc: string;
  icon: typeof KeyRound;
}

interface FaqItem {
  q: string;
  a: string;
}

const CONTENT: Record<
  Language,
  {
    howHeading: string;
    howSub: string;
    steps: StepItem[];
    faqHeading: string;
    faqSub: string;
    faqs: FaqItem[];
    shareTitle: string;
    shareSub: string;
    shareBtn: string;
  }
> = {
  en: {
    howHeading: 'How It Works (3 Easy Steps)',
    howSub: 'Get started in under a minute—no app download or QR scan required.',
    steps: [
      {
        num: '1',
        title: 'Enter Number & 8-Digit Code',
        desc: 'Type your WhatsApp number with country code to generate a unique 8-digit pairing code and enter it in WhatsApp → Linked Devices.',
        icon: KeyRound,
      },
      {
        num: '2',
        title: 'Set Schedules or Rules',
        desc: 'Schedule one-time or recurring messages (daily, weekly, monthly, yearly), create keyword or Gemini AI auto-replies, or configure auto-forwarding.',
        icon: CalendarClock,
      },
      {
        num: '3',
        title: 'Automate Safely 24/7',
        desc: 'RelayDesk sends messages with natural typing pauses, per-chat cooldowns, and anti-ban rate limits—even when your browser tab is closed.',
        icon: ShieldCheck,
      },
    ],
    faqHeading: 'Frequently Asked Questions (FAQ)',
    faqSub: 'Everything you need to know about pairing safety, scheduling, AI replies, and forwarding.',
    faqs: [
      {
        q: 'Is the 8-digit WhatsApp pairing code safe to use?',
        a: 'Yes. RelayDesk uses the standard Linked Devices pairing flow so you never share your password or scan a QR code. Each user session is isolated privately, and you can disconnect and wipe your session anytime from the menu or from Linked Devices inside WhatsApp.',
      },
      {
        q: 'Can I schedule WhatsApp messages to contacts and groups?',
        a: 'Yes. You can schedule messages to any single phone number with country code or pick a WhatsApp group directly from your synced recent chats. Choose from one-time, daily, weekly, monthly, or yearly repeat schedules.',
      },
      {
        q: 'How do Gemini AI auto-replies work?',
        a: 'Save your own free Gemini API key under AI API Key & Settings, then toggle on "Add AI in this rule" inside any specific Auto-Reply rule. AI only replies when that rule matches, following your custom instructions, tone, and per-chat cooldown.',
      },
      {
        q: 'Can I auto-forward messages to multiple contacts or groups?',
        a: 'Yes. Each auto-forward rule supports up to 5 target contacts or groups simultaneously with a safe 1–2 second delay between sends. You can forward all messages (including media) or filter by Greetings Only or custom keywords.',
      },
    ],
    shareTitle: 'Found RelayDesk helpful?',
    shareSub: 'Share it with friends, students, or small business owners who want free WhatsApp scheduling & AI auto-replies.',
    shareBtn: 'Share on WhatsApp / दोस्तों के साथ शेयर करें',
  },
  hi: {
    howHeading: 'यह कैसे काम करता है (3 आसान स्टेप्स)',
    howSub: 'एक मिनट से भी कम समय में शुरू करें—न कोई ऐप डाउनलोड, न QR स्कैन की ज़रूरत।',
    steps: [
      {
        num: '1',
        title: 'नंबर डालें और 8-अंकीय कोड पाएं',
        desc: 'कंट्री कोड सहित अपना WhatsApp नंबर दर्ज करें, 8-अंकीय पेयरिंग कोड जनरेट करें और WhatsApp → Linked Devices में डालें।',
        icon: KeyRound,
      },
      {
        num: '2',
        title: 'शेड्यूल या नियम सेट करें',
        desc: 'एक बार या रोज़ाना, साप्ताहिक, मासिक व वार्षिक मैसेज शेड्यूल करें, कीवर्ड या Gemini AI ऑटो-रिप्लाई बनाएं और ऑटो-फॉरवर्ड चालू करें।',
        icon: CalendarClock,
      },
      {
        num: '3',
        title: '24/7 सुरक्षित ऑटोमेशन',
        desc: 'RelayDesk नेचुरल टाइपिंग पॉज़, कूलडाउन और एंटी-बैन लिमिट के साथ सुरक्षित रूप से काम करता है—ब्राउज़र बंद होने पर भी।',
        icon: ShieldCheck,
      },
    ],
    faqHeading: 'अक्सर पूछे जाने वाले सवाल (FAQ)',
    faqSub: '8-अंकीय पेयरिंग कोड सुरक्षा, शेड्यूलिंग, Gemini AI रिप्लाई और ऑटो-फॉरवर्ड की पूरी जानकारी।',
    faqs: [
      {
        q: 'क्या 8-अंकीय WhatsApp पेयरिंग कोड सुरक्षित है?',
        a: 'हाँ। यह WhatsApp के सामान्य Linked Devices तरीके का उपयोग करता है—इसमें आपका पासवर्ड नहीं माँगा जाता और न QR स्कैन की ज़रूरत होती है। आपका सेशन अलग और निजी रहता है, जिसे आप कभी भी मेनू से या फ़ोन के Linked Devices से हटा सकते हैं।',
      },
      {
        q: 'क्या मैं कॉन्टैक्ट्स और WhatsApp ग्रुप्स दोनों में मैसेज शेड्यूल कर सकता हूँ?',
        a: 'हाँ। आप किसी भी एक फ़ोन नंबर या अपने सिंक किए गए WhatsApp ग्रुप में एक बार, रोज़ाना, साप्ताहिक, मासिक या वार्षिक (Daily / Weekly / Monthly / Yearly) मैसेज शेड्यूल कर सकते हैं।',
      },
      {
        q: 'Gemini AI ऑटो-रिप्लाई कैसे काम करता है?',
        a: 'AI API Key व सेटिंग्स में अपनी फ्री Gemini API Key सेव करें, फिर जिस खास Auto-Reply नियम में AI चाहिए उसके अंदर "इस नियम में AI जोड़ें" चालू करें। AI केवल उसी नियम के मैच होने पर आपके कस्टम निर्देशों से जवाब देगा।',
      },
      {
        q: 'क्या एक मैसेज को कई कॉन्टैक्ट्स या ग्रुप्स में ऑटो-फॉरवर्ड कर सकते हैं?',
        a: 'हाँ। प्रति नियम अधिकतम 5 कॉन्टैक्ट्स या ग्रुप्स में 1–2 सेकंड के सुरक्षित अंतर के साथ मैसेज (और मीडिया) फॉरवर्ड होते हैं। आप सभी मैसेज या सिर्फ़ Greetings व कस्टम कीवर्ड वाला फ़िल्टर चुन सकते हैं।',
      },
    ],
    shareTitle: 'क्या RelayDesk आपको उपयोगी लगा?',
    shareSub: 'अपने दोस्तों, छात्रों या बिज़नेस चलाने वाले लोगों के साथ शेयर करें ताकि वे भी मुफ़्त WhatsApp शेड्यूलिंग और AI ऑटो-रिप्लाई का लाभ ले सकें।',
    shareBtn: 'Share on WhatsApp / दोस्तों के साथ शेयर करें',
  },
};

export function ConversionSection({ lang, className = '' }: ConversionSectionProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const copy = CONTENT[lang];
  const shareHref = `https://wa.me/?text=${encodeURIComponent(SHARE_TEXT)}`;

  return (
    <section
      aria-label={copy.howHeading}
      className={`w-full max-w-4xl mx-auto space-y-10 ${className}`}
    >
      {/* 3-Step How It Works */}
      <div className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {copy.howHeading}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">{copy.howSub}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {copy.steps.map((step) => {
            const Icon = step.icon;
            return (
              <article
                key={step.num}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2.5"
              >
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200/80 dark:border-emerald-800/60 text-xs font-semibold font-mono">
                    {step.num}
                  </span>
                  <Icon className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                </div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {step.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {step.desc}
                </p>
              </article>
            );
          })}
        </div>
      </div>

      {/* Share on WhatsApp CTA */}
      <div className="bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <h3 className="text-sm sm:text-base font-semibold text-emerald-950 dark:text-emerald-100">
            {copy.shareTitle}
          </h3>
          <p className="text-xs sm:text-sm text-emerald-900/80 dark:text-emerald-200/80 leading-relaxed">
            {copy.shareSub}
          </p>
        </div>
        <a
          href={shareHref}
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-[44px] px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs sm:text-sm font-medium rounded-xl transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
        >
          <Share2 className="w-4 h-4 shrink-0" />
          <span>{copy.shareBtn}</span>
        </a>
      </div>

      {/* FAQ Accordion */}
      <div className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {copy.faqHeading}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">{copy.faqSub}</p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-200 dark:divide-slate-800 overflow-hidden">
          {copy.faqs.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
                >
                  <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {item.q}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
