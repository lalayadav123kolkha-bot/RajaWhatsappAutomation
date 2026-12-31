import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { ConversionSection } from './ConversionSection';
import type { Language } from '../i18n/translations';

export type LegalModalKey = 'privacy' | 'terms' | 'disclaimer' | 'contact';
export type InfoModalKey = 'about' | LegalModalKey;

interface SiteFooterProps {
  lang: Language;
  className?: string;
}

const CONTACT_EMAIL = 'lalayadav123kolkha@gmail.com';

interface PolicyDoc {
  title: string;
  paragraphs: string[];
}

export const POLICIES: Record<
  Language,
  {
    aboutLabel: string;
    aboutTitle: string;
    labels: Record<LegalModalKey, string>;
    docs: Record<LegalModalKey, PolicyDoc>;
    close: string;
    copyright: string;
  }
> = {
  en: {
    aboutLabel: 'About Us',
    aboutTitle: 'About Us — RelayDesk',
    labels: {
      privacy: 'Privacy Policy',
      terms: 'Terms of Use',
      disclaimer: 'Disclaimer',
      contact: 'Contact',
    },
    close: 'Close',
    copyright: '© 2026 RelayDesk. Independent automation utility.',
    docs: {
      privacy: {
        title: 'Privacy Policy',
        paragraphs: [
          'RelayDesk respects your privacy. If you sign in with Google or Email, we store only your basic account identifiers (UID, email, and display name) along with the schedules and automation rules you explicitly create.',
          'If you use Guest Mode, your schedules and rules stay locally in your browser storage. When you link a WhatsApp number, the encrypted session data needed to keep your link active is isolated to your own session and can be deleted immediately at any time from the menu.',
          'If you optionally supply your own Gemini API key for per-rule AI replies, it is stored privately in your account settings and is never shared with other users. Third-party ad networks (such as Monetag) may use cookies or similar technologies to serve ads in compliance with their own privacy policies.',
        ],
      },
      terms: {
        title: 'Terms of Use',
        paragraphs: [
          'By using RelayDesk, you agree to use automated messaging responsibly and in compliance with all applicable laws and WhatsApp terms of service.',
          'Bulk spamming, unsolicited promotional blasts, harassment, or unlawful content are strictly prohibited. RelayDesk enforces rate limits, single-recipient scheduling, and a maximum of 5 targets per auto-forward rule to help protect user accounts.',
          'RelayDesk is provided "as is" without warranties of uninterrupted uptime or permanent compatibility with third-party messaging services. You are solely responsible for the messages sent from your linked account.',
        ],
      },
      disclaimer: {
        title: 'Disclaimer',
        paragraphs: [
          'RelayDesk is an independent web automation tool and is NOT affiliated with, associated with, authorized by, endorsed by, or in any way officially connected with WhatsApp LLC, Meta Platforms, Inc., or any of their subsidiaries.',
          'The names "WhatsApp" and "Meta" as well as related names, marks, emblems, and images are registered trademarks of their respective owners.',
          'Automated messaging on unofficial web clients carries a risk of temporary or permanent account restrictions if misused. Always follow safe messaging habits and avoid sending unwanted messages.',
        ],
      },
      contact: {
        title: 'Contact & Support',
        paragraphs: [
          'Have a question, bug report, feature suggestion, or privacy request regarding RelayDesk?',
          `Email us directly at: ${CONTACT_EMAIL}`,
          'We typically respond within 24–48 hours. Please include a brief description of your issue without sharing passwords or sensitive API keys.',
        ],
      },
    },
  },
  hi: {
    aboutLabel: 'About Us (हमारे बारे में)',
    aboutTitle: 'About Us — RelayDesk',
    labels: {
      privacy: 'Privacy Policy',
      terms: 'Terms of Use',
      disclaimer: 'Disclaimer',
      contact: 'Contact',
    },
    close: 'बंद करें',
    copyright: '© 2026 RelayDesk. स्वतंत्र ऑटोमेशन टूल।',
    docs: {
      privacy: {
        title: 'गोपनीयता नीति (Privacy Policy)',
        paragraphs: [
          'RelayDesk आपकी निजता का सम्मान करता है। Google या ईमेल से लॉगिन करने पर हम केवल आपकी बुनियादी अकाउंट जानकारी (UID, ईमेल, नाम) और आपके द्वारा बनाए गए शेड्यूल व नियम सेव करते हैं।',
          'गेस्ट मोड में आपके नियम केवल आपके ब्राउज़र में रहते हैं। WhatsApp लिंक करने पर सेशन डेटा केवल आपके अकाउंट तक सीमित रहता है और आप इसे मेनू से कभी भी तुरंत डिलीट कर सकते हैं।',
          'यदि आप अपनी Gemini API Key जोड़ते हैं तो वह पूरी तरह निजी रहती है। विज्ञापन दिखाने वाले थर्ड-पार्टी नेटवर्क (जैसे Monetag) अपनी गोपनीयता नीति के अनुसार कुकीज़ का उपयोग कर सकते हैं।',
        ],
      },
      terms: {
        title: 'उपयोग की शर्तें (Terms of Use)',
        paragraphs: [
          'RelayDesk का उपयोग करके आप सहमत होते हैं कि आप ऑटोमेटेड मैसेजिंग का उपयोग जिम्मेदारी से और लागू कानूनों तथा WhatsApp की शर्तों के अनुसार करेंगे।',
          'बल्क स्पैमिंग, अनचाहे प्रचार संदेश या गलत उपयोग पूरी तरह वर्जित है। सुरक्षा के लिए RelayDesk रेट-लिमिट और प्रति नियम अधिकतम 5 फॉरवर्ड टारगेट लागू करता है।',
          'यह सेवा "जैसी है" (as is) प्रदान की जाती है। आपके लिंक किए गए नंबर से भेजे जाने वाले सभी संदेशों की जिम्मेदारी आपकी होगी।',
        ],
      },
      disclaimer: {
        title: 'अस्वीकरण (Disclaimer)',
        paragraphs: [
          'RelayDesk एक स्वतंत्र वेब टूल है और इसका WhatsApp LLC, Meta Platforms, Inc. या उनकी किसी भी सहायक कंपनी से कोई आधिकारिक संबंध, मान्यता या साझेदारी नहीं है।',
          '"WhatsApp" और "Meta" तथा उनसे जुड़े सभी चिह्न उनके संबंधित मालिकों के पंजीकृत ट्रेडमार्क हैं।',
          'ऑटोमेटेड मैसेजिंग का गलत उपयोग करने पर WhatsApp द्वारा अकाउंट पर रोक लग सकती है। कृपया सुरक्षित तरीके से और केवल सहमति वाले चैट्स पर ही इसका उपयोग करें।',
        ],
      },
      contact: {
        title: 'संपर्क और सहायता (Contact)',
        paragraphs: [
          'RelayDesk से जुड़ा कोई सवाल, समस्या, सुझाव या गोपनीयता अनुरोध हो तो हमसे संपर्क करें:',
          `ईमेल: ${CONTACT_EMAIL}`,
          'कृपया अपने संदेश में पासवर्ड या निजी API Key न भेजें। हम आमतौर पर 24–48 घंटे में जवाब देते हैं।',
        ],
      },
    },
  },
};

interface InfoPolicyModalProps {
  activeKey: InfoModalKey | null;
  lang: Language;
  onSelectKey?: (key: InfoModalKey) => void;
  onClose: () => void;
}

export function InfoPolicyModal({
  activeKey,
  lang,
  onSelectKey,
  onClose,
}: InfoPolicyModalProps) {
  const pack = POLICIES[lang];

  useEffect(() => {
    if (!activeKey) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeKey, onClose]);

  if (!activeKey) return null;

  const isAbout = activeKey === 'about';
  const activeDoc = isAbout ? null : pack.docs[activeKey];
  const policyKeys: LegalModalKey[] = ['privacy', 'terms', 'disclaimer', 'contact'];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="policy-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className={`w-full ${
          isAbout ? 'max-w-3xl' : 'max-w-lg'
        } max-h-[88vh] overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 sticky top-0 bg-white dark:bg-slate-900 z-10">
          <h3
            id="policy-modal-title"
            className="text-base font-semibold text-slate-900 dark:text-slate-100"
          >
            {isAbout ? pack.aboutTitle : activeDoc?.title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={pack.close}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6">
          {isAbout ? (
            <div className="space-y-6">
              <ConversionSection lang={lang} />
              {onSelectKey && (
                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
                  <span>{pack.copyright}</span>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                    {policyKeys.map((key) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => onSelectKey(key)}
                        className="hover:text-emerald-700 dark:hover:text-emerald-400 font-medium underline-offset-2 hover:underline cursor-pointer"
                      >
                        {pack.labels[key]}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {activeDoc?.paragraphs.map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
              {activeKey === 'contact' && (
                <div className="pt-1">
                  <a
                    href={`mailto:${CONTACT_EMAIL}?subject=RelayDesk%20Support`}
                    className="inline-flex items-center px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 text-white text-xs font-medium transition-colors"
                  >
                    {CONTACT_EMAIL}
                  </a>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="px-5 sm:px-6 py-3.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
          {!isAbout && onSelectKey ? (
            <button
              type="button"
              onClick={() => onSelectKey('about')}
              className="text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
            >
              ← {pack.aboutLabel}
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] px-4 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-medium transition-colors cursor-pointer"
          >
            {pack.close}
          </button>
        </div>
      </div>
    </div>
  );
}

export function SiteFooter({ lang, className = '' }: SiteFooterProps) {
  const [activeModal, setActiveModal] = useState<InfoModalKey | null>(null);
  const pack = POLICIES[lang];
  const keys: LegalModalKey[] = ['privacy', 'terms', 'disclaimer', 'contact'];

  return (
    <>
      <footer
        className={`w-full border-t border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/70 px-4 py-6 sm:px-6 ${className}`}
      >
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <p className="text-center sm:text-left">{pack.copyright}</p>
          <nav
            aria-label="Legal and support links"
            className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2"
          >
            <button
              type="button"
              onClick={() => setActiveModal('about')}
              className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors cursor-pointer whitespace-nowrap"
            >
              {pack.aboutLabel}
            </button>
            {keys.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveModal(key)}
                className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors cursor-pointer whitespace-nowrap"
              >
                {pack.labels[key]}
              </button>
            ))}
          </nav>
        </div>
      </footer>

      <InfoPolicyModal
        activeKey={activeModal}
        lang={lang}
        onSelectKey={setActiveModal}
        onClose={() => setActiveModal(null)}
      />
    </>
  );
}
