import { APP_ENV } from '../lib/env';

export const LANDING_CONTENT = {
  en: {
    brandName: APP_ENV.appName,
    brandTagline: APP_ENV.appTagline,
    langToggleLabel: 'हिंदी',
    langToggleAria: 'Switch language to Hindi',
    nav: {
      cities: 'Cities',
      formats: 'Ad Formats',
      estimator: 'ROI Estimator',
      howItWorks: 'How It Works',
      stories: 'Stories',
      faq: 'FAQ',
      planBtn: 'Plan Campaign →',
      bottom: {
        home: 'Home',
        cities: 'Cities',
        tracking: 'Tracking',
        estimator: 'Budget',
        stories: 'Stories'
      }
    },
    mobileHeader: {
      brandPrefix: 'e',
      brandSuffix: 'Vijay',
      notificationsTitle: 'Live Updates',
      notifications: [
        '2,400+ GPS-verified vehicles active across 10+ cities',
        'Real-time route tracking & photo-verified Stepney covers live'
      ],
      menuTitle: 'Menu & Preferences',
      menuSubtitle: 'Language, Theme & Quick Links',
      profileTitle: 'My Profile',
      changePhotoBtn: 'Update Photo',
      photoUpdatedMsg: 'Profile photo updated!',
      logoutBtn: 'Logout',
      activeCityLabel: 'Selected City',
      languageLabel: 'Language',
      themeLabel: 'Day / Night Mode',
      quickLinksTitle: 'Quick Navigation',
      roleLabels: {
        ADMIN: 'Admin Account',
        CLIENT: 'Client / Advertiser',
        PARTNER: 'Driver Partner'
      }
    },
    hero: {
      pill: 'GPS-Verified Transit Media • 10+ Cities',
      titleStart: 'Every Ride, A',
      titleHighlight: 'Moving Advertisement.',
      typedPhrases: ['Moving Advertisement.', 'Hyperlocal Brand Reach.', 'GPS-Tracked Fleet.'],
      subtitle: 'Hyperlocal E-Rickshaw & Cab ads with live GPS tracking.',
      ctaPrimary: 'Explore Ad Formats →',
      ctaSecondary: 'Estimate Budget',
      stats: [
        { value: '2,400+', label: 'Verified Vehicles', color: 'var(--primary-mauve)' },
        { value: '10+', label: 'Active Metro Cities', color: 'var(--accent-coral)' },
        { value: '99.2%', label: 'GPS Uptime Sync', color: 'var(--success)' },
        { value: '1:1', label: 'Exclusive Ad Lock', color: 'var(--info-purple)' }
      ],
      float1Title: 'LIVE GPS • Real-Time Sync',
      float1Sub: 'Gomti Nagar, Lucknow · 28 km/h',
      float2Title: 'Photo-Verified Install',
      float2Sub: 'Stepney Cover & Cab Wraps'
    },
    citiesSection: {
      label: 'Explore Live Transit Coverage by City:',
      activeZonesLabel: 'Active Zones:',
      items: [
        { name: 'Muzaffarpur', vehicles: '320+ Fleet', zones: 'Motijheel, Mithanpura, Zero Mile, Kalyani' },
        { name: 'Lucknow', vehicles: '420+ Fleet', zones: 'Gomti Nagar, Hazratganj, Charbagh, Alambagh' },
        { name: 'Gurugram', vehicles: '310+ Fleet', zones: 'Cyber Hub, MG Road, Sohna Road, Udyog Vihar' },
        { name: 'Noida', vehicles: '290+ Fleet', zones: 'Sector 18, Sector 62, Expressway, Greater Noida' },
        { name: 'Jaipur', vehicles: '240+ Fleet', zones: 'MI Road, Malviya Nagar, Vaishali Nagar, Raja Park' },
        { name: 'Kanpur', vehicles: '210+ Fleet', zones: 'Civil Lines, Kakadeo, Swaroop Nagar, Kidwai Nagar' },
        { name: 'Varanasi', vehicles: '185+ Fleet', zones: 'Lanka, Sigra, Godowlia, Cantt' },
        { name: 'Muzaffarnagar', vehicles: '140+ Fleet', zones: 'Shiv Chowk, Jansath Road, Roorkee Road, New Mandi' },
        { name: 'Agra', vehicles: '160+ Fleet', zones: 'MG Road, Sanjay Place, Tajganj, Sikandra' }
      ]
    },
    formatsSection: {
      kicker: 'Transit Ad Formats',
      title: 'Transit Formats Built for City Streets',
      subtitle: 'Pick a format to view rates and daily reach.',
      rateLabel: 'Benchmark Pricing',
      reachLabel: 'Estimated Visibility',
      corridorsLabel: 'Key Corridors:',
      ctaEstimate: 'Estimate Budget →',
      ctaWorkflow: 'See Workflow',
      items: [
        {
          id: 'stepney',
          shortTitle: 'Stepney Cover',
          badge: 'Most Popular',
          title: 'E-Rickshaw Stepney Cover',
          subtitle: '12-inch weatherproof rear cover for eye-level visibility in busy markets.',
          image: '/images/erickshaw-stepney-ad.jpg',
          imageAlt: 'E-Rickshaw rear stepney wheel cover advertisement in deep mauve and coral',
          rateRange: '₹150 – ₹220 / vehicle / day',
          dailyReach: '4,500+ Daily Impressions',
          coverage: 'Markets, Metro Feeders & Colleges',
          specs: [
            'UV-protected vinyl flex with zip-lock rim fit',
            'Timestamped photo-verified installation',
            '1 active brand per vehicle'
          ]
        },
        {
          id: 'cab',
          shortTitle: 'Taxi & Cab',
          badge: 'Corporate & Airport',
          title: 'Taxi & Cab Fleet Branding',
          subtitle: 'Side-door wraps and rooftop units across malls, IT parks, and airport routes.',
          image: '/images/cab-fleet-branding.jpg',
          imageAlt: 'Modern city taxi cab with side-door branding and glowing roof display',
          rateRange: '₹320 – ₹480 / cab / day',
          dailyReach: '7,200+ Daily Impressions',
          coverage: 'Business Parks, Airports & Highways',
          specs: [
            'Full door wrap + optional roof-top unit',
            'Live Google Maps route playback',
            'City-wise pricing & GST invoicing'
          ]
        },
        {
          id: 'network',
          shortTitle: 'Multi-Zone Fleet',
          badge: 'City-Wide Blitz',
          title: 'City-Wide Multi-Zone Fleet',
          subtitle: 'Combine E-Rickshaws for lanes and Taxi Cabs for main roads in one campaign.',
          image: '/images/hero-transit-ads.jpg',
          imageAlt: 'eVijay Ads synchronized E-Rickshaw and city cab outdoor advertising fleet',
          rateRange: 'Custom City Packages',
          dailyReach: '50,000 – 500,000+ Daily Reach',
          coverage: 'Muzaffarpur, Varanasi, Lucknow, Delhi NCR & more',
          specs: [
            'Live city & zone analytics',
            'Downloadable CSV route & proof logs',
            'Real-time photo verification'
          ]
        },
        {
          id: 'partner',
          shortTitle: 'Partner Network',
          badge: 'Zero Fee • Daily Pay',
          title: 'Driver Partner Network',
          subtitle: 'Drivers earn daily ad rent on their normal routes with verified brand covers.',
          image: '/images/partner-driver-happy.jpg',
          imageAlt: 'Smiling eVijay Ads driver partner with electric rickshaw',
          rateRange: '₹75 – ₹180 / day Driver Payout',
          dailyReach: 'Direct UPI & Bank Payouts',
          coverage: 'Works on Any Android Smartphone',
          specs: [
            'Transparent daily earnings per campaign',
            'Direct Bank & UPI withdrawal',
            'Consent-gated GPS tracking'
          ]
        }
      ],
      videoShowcase: {
        badge: 'LIVE FLEET REEL',
        title: 'eVijay Fleet on Indian Streets',
        subtitle: 'GPS-tracked E-Rickshaws & Cabs running live market campaigns.',
        highlights: [
          'Weatherproof UV stepney & rooftop units',
          'Live GPS route & photo proof',
          '1:1 exclusive brand slot'
        ],
        ctaBtn: 'Plan Your Fleet →'
      }
    },
    estimator: {
      kicker: 'Campaign Planner',
      title: 'Estimate Fleet Reach & Budget',
      subtitlePrefix: 'Adjust vehicles & days to preview impressions across',
      subtitleSuffix: 'and estimated cost.',
      eRickshawBtn: 'E-Rickshaw (₹180/d)',
      cabBtn: 'Taxi / Cab (₹350/d)',
      fleetSizeLabel: 'Fleet Size in',
      vehiclesUnit: 'Vehicles',
      durationLabel: 'Campaign Duration',
      daysUnit: 'Days',
      projectionHeader: 'Live Campaign Projection',
      impressionsLabel: 'Estimated Impressions',
      impressionsSuffix: 'L+',
      distanceLabel: 'Road Distance Covered',
      kmUnit: 'km',
      costLabel: 'Estimated Campaign Cost',
      cpmLabel: 'Cost Per 1,000 Views',
      generateBtn: 'Generate Campaign Summary',
      summaryText: (count, vehicleLabel, cityName, days, budget, lakhs) =>
        `Plan Summary: ${count} ${vehicleLabel} units in ${cityName} for ${days} days (~₹${budget}, ${lakhs}L+ impressions).`,
      vehicleNames: { E_RICKSHAW: 'E-Rickshaw', TAXI_CAB: 'Taxi/Cab' }
    },
    howSection: {
      kicker: 'Workflow',
      title: 'How eVijay Ads Works',
      subtitle: 'Switch between Brand and Driver steps.',
      advertiserTab: 'For Brands & Advertisers',
      partnerTab: 'For Driver Partners',
      stepPrefix: 'STEP',
      advertiserSteps: [
        {
          step: '01',
          title: 'Select City & Format',
          desc: 'Pick target zones, vehicle types, and transparent city pricing.'
        },
        {
          step: '02',
          title: 'Print & Photo-Verify',
          desc: 'UV vinyl ads are fitted and logged with timestamped photos.'
        },
        {
          step: '03',
          title: 'Track Live Google Maps',
          desc: 'Monitor fleet movement, route polylines, and active days live.'
        },
        {
          step: '04',
          title: 'Download Proof & GST Bills',
          desc: 'Export CSV route logs and GST invoices anytime.'
        }
      ],
      partnerSteps: [
        {
          step: '01',
          title: 'Quick Vehicle Signup',
          desc: 'Join with mobile, RC number, vehicle photo, and UPI/Bank details.'
        },
        {
          step: '02',
          title: 'Instant Ad Request',
          desc: 'Request an ad slot with one tap once approved.'
        },
        {
          step: '03',
          title: 'Drive Your Normal Route',
          desc: 'Keep GPS active while driving; completed days credit automatically.'
        },
        {
          step: '04',
          title: 'Instant UPI Withdrawals',
          desc: 'Track earnings and withdraw directly to your UPI or Bank.'
        }
      ]
    },
    storiesSection: {
      kicker: 'Success Stories',
      title: 'Trusted by Brands & Fleet Owners',
      subtitle: 'Verified city campaigns with clean creatives and timely payouts.',
      items: [
        {
          image: '/images/partner-driver-happy.jpg',
          alt: 'Driver partner earning steady monthly income with eVijay Ads',
          badge: 'Driver Story • Lucknow',
          badgeClass: 'badge-green',
          borderColor: 'var(--secondary-peach)',
          quote:
            '"I earn ₹2,400+ extra every month just by keeping a clean Stepney cover on my e-rickshaw across Gomti Nagar. Payouts hit my UPI reliably."',
          author: 'Ramesh Kumar · E-Rickshaw Partner'
        },
        {
          image: '/images/erickshaw-stepney-ad.jpg',
          alt: 'MetroFresh Dairy brand visibility on e-rickshaw stepney cover',
          badge: 'Brand Case Study • FMCG',
          badgeClass: 'badge-blue',
          borderColor: 'var(--accent-coral)',
          quote:
            '"With 20 GPS-tracked e-rickshaws, we could literally see our morning milk launch routes across Hazratganj and Indira Nagar in real time."',
          author: 'MetroFresh Dairy · Brand Campaign'
        },
        {
          image: '/images/cab-fleet-branding.jpg',
          alt: 'Cab fleet side-door wrap and rooftop branding',
          badge: 'Tech Hub Blitz • Gurugram',
          badgeClass: 'badge-purple',
          borderColor: 'var(--info-purple)',
          quote:
            '"Side-door wraps and glowing cab roof units gave our hyperlocal grocery app high-frequency recall along Cyber Hub and MG Road."',
          author: 'DesiKart Hyperlocal · Transit Blitz'
        },
        {
          image: '/images/hero-transit-ads.jpg',
          alt: 'Synchronized eVijay Ads multi-vehicle urban transit network',
          badge: 'Multi-City Fleet • 10+ Cities',
          badgeClass: 'badge-amber',
          borderColor: 'var(--primary-mauve)',
          quote:
            '"Combining E-Rickshaw neighborhood reach with Taxi/Cab arterial presence delivered 3.2x stronger brand recall vs static hoardings."',
          author: 'eVijay Ads Fleet Operations'
        }
      ]
    },
    faqSection: {
      kicker: 'Questions Answered',
      title: 'Frequently Asked Questions',
      items: [
        {
          q: 'How do advertisers verify that their ads are actually running on the road?',
          a: 'Every assigned vehicle undergoes photo-verified physical installation before going live, plus continuous GPS telemetry. Advertisers can view live vehicle pins, saved route paths, active days, and download CSV reports.'
        },
        {
          q: 'What is the one-active-ad-per-vehicle lock?',
          a: 'Our platform enforces a strict one-ad-per-vehicle policy ensuring a single vehicle carries only one active campaign at a time. Your brand never shares visual space with a competitor on the same slot.'
        },
        {
          q: 'How do E-Rickshaw and Cab drivers receive their payments?',
          a: 'Drivers earn daily rent for every active campaign day. Available earnings update automatically and can be withdrawn directly to a verified UPI ID or Bank Account.'
        },
        {
          q: 'Can brands run campaigns across multiple cities and vehicle types together?',
          a: 'Yes! eVijay Ads supports city-wise pricing for both E-Rickshaws (Stepney Cover, Side Panels, Roof Hood) and Taxi/Cabs (Side Doors, Rear Glass, Roof Topper) from one unified network.'
        }
      ]
    },
    footer: {
      desc: 'GPS-verified E-Rickshaw & Cab transit advertising across India.',
      exploreTitle: 'Explore',
      citiesTitle: 'Cities',
      contactTitle: 'Contact',
      phone: APP_ENV.supportPhone,
      email: 'hello@evijayads.com',
      location: 'Lucknow • Delhi NCR',
      copyright: 'All rights reserved.',
      bottomTag: 'GPS Transit Media • Photo Proof'
    }
  },
  hi: {
    brandName: 'ई-विजय एड्स',
    brandTagline: 'हर सवारी, एक चलता-फिरता विज्ञापन',
    langToggleLabel: 'English',
    langToggleAria: 'भाषा को अंग्रेज़ी में बदलें',
    nav: {
      cities: 'शहर',
      formats: 'विज्ञापन फॉर्मेट',
      estimator: 'खर्च कैलकुलेटर',
      howItWorks: 'कैसे काम करता है',
      stories: 'अनुभव',
      faq: 'सवाल-जवाब',
      planBtn: 'कैंपेन प्लान करें →',
      bottom: {
        home: 'होम',
        cities: 'शहर',
        tracking: 'ट्रैकिंग',
        estimator: 'बजट',
        stories: 'अनुभव'
      }
    },
    mobileHeader: {
      brandPrefix: 'e',
      brandSuffix: 'Vijay',
      notificationsTitle: 'ताज़ा अपडेट',
      notifications: [
        '10+ शहरों में 2,400+ GPS-सत्यापित वाहन सक्रिय हैं',
        'लाइव रूट ट्रैकिंग और फोटो-वेरिफाइड स्टेपनी कवर उपलब्ध'
      ],
      menuTitle: 'मेनू और सेटिंग्स',
      menuSubtitle: 'भाषा, डे/नाइट मोड और त्वरित लिंक',
      profileTitle: 'मेरी प्रोफ़ाइल',
      changePhotoBtn: 'फ़ोटो बदलें',
      photoUpdatedMsg: 'प्रोफ़ाइल फ़ोटो अपडेट हो गई!',
      logoutBtn: 'लॉगआउट',
      activeCityLabel: 'चयनित शहर',
      languageLabel: 'भाषा बदलें',
      themeLabel: 'डे / नाइट मोड',
      quickLinksTitle: 'त्वरित नेविगेशन',
      roleLabels: {
        ADMIN: 'एडमिन अकाउंट',
        CLIENT: 'क्लाइंट / विज्ञापनदाता',
        PARTNER: 'ड्राइवर पार्टनर'
      }
    },
    hero: {
      pill: 'GPS-वेरिफाइड ट्रांजिट मीडिया • 10+ शहर',
      titleStart: 'हर सवारी, एक',
      titleHighlight: 'चलता-फिरता विज्ञापन।',
      typedPhrases: ['चलता-फिरता विज्ञापन।', 'लोकल ब्रांड प्रचार।', 'लाइव GPS फ्लीट।'],
      subtitle: 'लाइव GPS ट्रैकिंग के साथ ई-रिक्शा और कैब विज्ञापन।',
      ctaPrimary: 'विज्ञापन फॉर्मेट देखें →',
      ctaSecondary: 'बजट कैलकुलेट करें',
      stats: [
        { value: '2,400+', label: 'सत्यापित वाहन', color: 'var(--primary-mauve)' },
        { value: '10+', label: 'सक्रिय मेट्रो शहर', color: 'var(--accent-coral)' },
        { value: '99.2%', label: 'GPS अपटाइम सिंक', color: 'var(--success)' },
        { value: '1:1', label: 'विशिष्ट विज्ञापन लॉक', color: 'var(--info-purple)' }
      ],
      float1Title: 'लाइव GPS • रीयल-टाइम सिंक',
      float1Sub: 'गोमती नगर, लखनऊ · 28 किमी/घंटा',
      float2Title: 'फोटो-वेरिफाइड इंस्टॉलेशन',
      float2Sub: 'स्टेपनी कवर और कैब रैप'
    },
    citiesSection: {
      label: 'शहर के अनुसार लाइव फ्लीट कवरेज देखें:',
      activeZonesLabel: 'प्रमुख क्षेत्र:',
      items: [
        { name: 'मुज़फ़्फ़रपुर', vehicles: '320+ वाहन', zones: 'मोतीझील, मिठनपुरा, ज़ीरो माइल, कल्याणी' },
        { name: 'लखनऊ', vehicles: '420+ वाहन', zones: 'गोमती नगर, हज़रतगंज, चारबाग, आलमबाग' },
        { name: 'दिल्ली NCR', vehicles: '680+ वाहन', zones: 'कनॉट प्लेस, साकेत, रोहिणी, द्वारका' },
        { name: 'गुरुग्राम', vehicles: '310+ वाहन', zones: 'साइबर हब, एमजी रोड, सोहना रोड, उद्योग विहार' },
        { name: 'नोएडा', vehicles: '290+ वाहन', zones: 'सेक्टर 18, सेक्टर 62, एक्सप्रेसवे, ग्रेटर नोएडा' },
        { name: 'जयपुर', vehicles: '240+ वाहन', zones: 'एमआई रोड, मालवीय नगर, वैशाली नगर, राजा पार्क' },
        { name: 'कानपुर', vehicles: '210+ वाहन', zones: 'सिविल लाइंस, काकादेव, स्वरूप नगर, किदवई नगर' },
        { name: 'वाराणसी', vehicles: '185+ वाहन', zones: 'लंका, सिगरा, गोदौलिया, कैंट' },
        { name: 'मुज़फ़्फ़रनगर', vehicles: '140+ वाहन', zones: 'शिव चौक, जानसठ रोड, रुड़की रोड, नई मंडी' },
        { name: 'आगरा', vehicles: '160+ वाहन', zones: 'एमजी रोड, संजय प्लेस, ताजगंज, सिकंदरा' }
      ]
    },
    formatsSection: {
      kicker: 'ट्रांजिट विज्ञापन फॉर्मेट',
      title: 'शहरों के लिए असरदार विज्ञापन माध्यम',
      subtitle: 'रेट और दैनिक पहुंच देखने के लिए फॉर्मेट चुनें।',
      rateLabel: 'अनुमानित दर',
      reachLabel: 'दैनिक दृश्यता',
      corridorsLabel: 'प्रमुख क्षेत्र:',
      ctaEstimate: 'बजट अनुमान देखें →',
      ctaWorkflow: 'प्रक्रिया जानें',
      items: [
        {
          id: 'stepney',
          shortTitle: 'स्टेपनी कवर',
          badge: 'सबसे लोकप्रिय',
          title: 'ई-रिक्शा स्टेपनी कवर',
          subtitle: 'बाज़ारों और मोहल्लों में आंखों के सामने दिखने वाला 12-इंच वाटरप्रूफ कवर।',
          image: '/images/erickshaw-stepney-ad.jpg',
          imageAlt: 'डीप मॉव और कोरल रंग में ई-रिक्शा स्टेपनी व्हील कवर विज्ञापन',
          rateRange: '₹150 – ₹220 / वाहन / दिन',
          dailyReach: '4,500+ दैनिक व्यूज़',
          coverage: 'बाज़ार, मेट्रो फीडर और कॉलेज',
          specs: [
            'ज़िप-लॉक रिम फिटिंग वाला UV विनाइल फ्लेक्स',
            'टाइमस्टैम्प फोटो के साथ इंस्टॉलेशन सबूत',
            'एक वाहन पर केवल 1 सक्रिय विज्ञापन'
          ]
        },
        {
          id: 'cab',
          shortTitle: 'टैक्सी व कैब',
          badge: 'कॉर्पोरेट व एयरपोर्ट',
          title: 'टैक्सी और कैब ब्रांडिंग',
          subtitle: 'आईटी पार्क, मॉल और हाईवे पर चलने वाली कैब्स पर साइड-डोर व रूफ विज्ञापन।',
          image: '/images/cab-fleet-branding.jpg',
          imageAlt: 'साइड-डोर ब्रांडिंग और रोशन रूफ डिस्प्ले वाली आधुनिक टैक्सी कैब',
          rateRange: '₹320 – ₹480 / कैब / दिन',
          dailyReach: '7,200+ दैनिक व्यूज़',
          coverage: 'बिज़नेस पार्क, एयरपोर्ट और हाईवे',
          specs: [
            'फुल डोर रैप + रोशन रूफ-टॉप यूनिट',
            'लाइव गूगल मैप्स रूट प्लेबैक',
            'शहर-वार प्राइसिंग और GST बिल'
          ]
        },
        {
          id: 'network',
          shortTitle: 'मल्टी-ज़ोन फ्लीट',
          badge: 'सिटी-वाइड प्रचार',
          title: 'सिटी-वाइड मल्टी-ज़ोन फ्लीट',
          subtitle: 'गली-मोहल्लों के लिए ई-रिक्शा और मुख्य सड़कों के लिए कैब को एक साथ जोड़ें।',
          image: '/images/hero-transit-ads.jpg',
          imageAlt: 'ई-विजय एड्स का समन्वित ई-रिक्शा और सिटी कैब विज्ञापन नेटवर्क',
          rateRange: 'कस्टम सिटी पैकेज',
          dailyReach: '50,000 – 5,00,000+ दैनिक पहुंच',
          coverage: 'मुजफ्फरपुर, वाराणसी, लखनऊ, दिल्ली NCR व अन्य',
          specs: [
            'शहर और ज़ोन के हिसाब से लाइव एनालिटिक्स',
            'डाउनलोड करने योग्य CSV रूट रिपोर्ट',
            'फोटो वेरिफिकेशन के साथ लाइव ट्रैकिंग'
          ]
        },
        {
          id: 'partner',
          shortTitle: 'पार्टनर नेटवर्क',
          badge: 'शून्य फीस • रोज़ाना कमाई',
          title: 'ड्राइवर पार्टनर नेटवर्क',
          subtitle: 'ड्राइवर अपने सामान्य रूट पर वेरिफाइड ब्रांड कवर लगाकर रोज़ाना कमाई करते हैं।',
          image: '/images/partner-driver-happy.jpg',
          imageAlt: 'इलेक्ट्रिक रिक्शा के साथ मुस्कुराते ई-विजय एड्स ड्राइवर पार्टनर',
          rateRange: '₹75 – ₹180 / दिन ड्राइवर कमाई',
          dailyReach: 'सीधा UPI और बैंक पेआउट',
          coverage: 'किसी भी एंड्रॉयड फोन पर आसान उपयोग',
          specs: [
            'हर कैंपेन की रोज़ाना कमाई का साफ हिसाब',
            'सीधे बैंक और UPI में निकासी',
            'सहमति-आधारित GPS ट्रैकिंग'
          ]
        }
      ],
      videoShowcase: {
        badge: 'लाइव फ्लीट वीडियो',
        title: 'सड़कों पर चलता ई-विजय नेटवर्क',
        subtitle: 'बाज़ारों में लाइव GPS-ट्रैक्ड ई-रिक्शा और कैब विज्ञापन।',
        highlights: [
          'वाटरप्रूफ UV स्टेपनी और रूफटॉप यूनिट',
          'लाइव GPS रूट और फोटो वेरिफिकेशन',
          '1 वाहन पर 1 ब्रांड की गारंटी'
        ],
        ctaBtn: 'कैंपेन प्लान करें →'
      }
    },
    estimator: {
      kicker: 'कैंपेन प्लानर',
      title: 'फ्लीट पहुंच और बजट देखें',
      subtitlePrefix: 'व्यूज़ और दूरी (',
      subtitleSuffix: ') देखने के लिए वाहन और दिन चुनें।',
      eRickshawBtn: 'ई-रिक्शा (₹180/दिन)',
      cabBtn: 'टैक्सी / कैब (₹350/दिन)',
      fleetSizeLabel: 'वाहनों की संख्या:',
      vehiclesUnit: 'वाहन',
      durationLabel: 'अभियान की अवधि',
      daysUnit: 'दिन',
      projectionHeader: 'लाइव कैंपेन अनुमान',
      impressionsLabel: 'अनुमानित व्यूज़',
      impressionsSuffix: ' लाख+',
      distanceLabel: 'तय की गई सड़क दूरी',
      kmUnit: 'किमी',
      costLabel: 'अनुमानित कुल खर्च',
      cpmLabel: 'प्रति 1,000 व्यू खर्च',
      generateBtn: 'कैंपेन समरी तैयार करें',
      summaryText: (count, vehicleLabel, cityName, days, budget, lakhs) =>
        `प्लान समरी: ${cityName} में ${days} दिनों के लिए ${count} ${vehicleLabel} वाहन (~₹${budget}, ${lakhs} लाख+ व्यूज़)।`,
      vehicleNames: { E_RICKSHAW: 'ई-रिक्शा', TAXI_CAB: 'टैक्सी/कैब' }
    },
    howSection: {
      kicker: 'कार्यप्रणाली',
      title: 'ई-विजय एड्स कैसे काम करता है',
      subtitle: 'ब्रांड या ड्राइवर चरण देखने के लिए चुनें।',
      advertiserTab: 'ब्रांड और विज्ञापनदाताओं के लिए',
      partnerTab: 'ड्राइवर पार्टनर्स के लिए',
      stepPrefix: 'चरण',
      advertiserSteps: [
        {
          step: '01',
          title: 'शहर और फॉर्मेट चुनें',
          desc: 'पसंदीदा क्षेत्र, वाहन और शहर-वार कीमतें चुनें।'
        },
        {
          step: '02',
          title: 'प्रिंट और फोटो वेरिफिकेशन',
          desc: 'UV विनाइल विज्ञापन लगवाएं और टाइमस्टैम्प फोटो से सत्यापित करें।'
        },
        {
          step: '03',
          title: 'लाइव गूगल मैप्स ट्रैकिंग',
          desc: 'GPS अपडेट और सक्रिय दिनों के साथ फ्लीट को लाइव देखें।'
        },
        {
          step: '04',
          title: 'रिपोर्ट और GST बिल पाएं',
          desc: 'CSV रूट लॉग और GST इनवॉइस कभी भी डाउनलोड करें।'
        }
      ],
      partnerSteps: [
        {
          step: '01',
          title: 'आसान वाहन रजिस्ट्रेशन',
          desc: 'मोबाइल, RC नंबर, वाहन फोटो और UPI/बैंक विवरण से जुड़ें।'
        },
        {
          step: '02',
          title: 'तुरंत विज्ञापन अनुरोध',
          desc: 'मंजूरी के बाद एक टैप में विज्ञापन स्लॉट की रिक्वेस्ट भेजें।'
        },
        {
          step: '03',
          title: 'अपना सामान्य रूट चलाएं',
          desc: 'गाड़ी चलाते समय GPS ऑन रखें; पूरे दिन अपने आप जुड़ेंगे।'
        },
        {
          step: '04',
          title: 'तुरंत UPI निकासी',
          desc: 'कमाई का साफ हिसाब देखें और सीधे UPI या बैंक में निकालें।'
        }
      ]
    },
    storiesSection: {
      kicker: 'सफलता की कहानियाँ',
      title: 'ब्रांड्स और वाहन मालिकों का भरोसा',
      subtitle: 'सत्यापित रूट्स और समय पर ड्राइवर पेआउट के साथ लाइव अभियान।',
      items: [
        {
          image: '/images/partner-driver-happy.jpg',
          alt: 'ई-विजय एड्स से हर महीने अतिरिक्त कमाई करने वाले ड्राइवर पार्टनर',
          badge: 'ड्राइवर कहानी • लखनऊ',
          badgeClass: 'badge-green',
          borderColor: 'var(--secondary-peach)',
          quote:
            '"गोमती नगर में अपने ई-रिक्शा पर साफ स्टेपनी कवर लगाकर मैं हर महीने ₹2,400+ अतिरिक्त कमाता हूँ। पैसा सीधे UPI में आता है।"',
          author: 'रमेश कुमार · ई-रिक्शा पार्टनर'
        },
        {
          image: '/images/erickshaw-stepney-ad.jpg',
          alt: 'ई-रिक्शा स्टेपनी कवर पर मेट्रोफ्रेश डेयरी का विज्ञापन',
          badge: 'ब्रांड केस स्टडी • FMCG',
          badgeClass: 'badge-blue',
          borderColor: 'var(--accent-coral)',
          quote:
            '"20 GPS-ट्रैक्ड ई-रिक्शा के साथ हमने हज़रतगंज और इंदिरा नगर में अपने मॉर्निंग मिल्क लॉन्च रूट्स को रीयल-टाइम में देखा।"',
          author: 'मेट्रोफ्रेश डेयरी · ब्रांड अभियान'
        },
        {
          image: '/images/cab-fleet-branding.jpg',
          alt: 'कैब फ्लीट साइड-डोर रैप और रूफटॉप ब्रांडिंग',
          badge: 'टेक हब अभियान • गुरुग्राम',
          badgeClass: 'badge-purple',
          borderColor: 'var(--info-purple)',
          quote:
            '"साइड-डोर रैप और चमकते कैब रूफ यूनिट्स ने साइबर हब और एमजी रोड पर हमारे ग्रॉसरी ऐप को शानदार पहचान दिलाई।"',
          author: 'देसीकार्ट हाइपरलोकल · ट्रांजिट ब्लिट्ज़'
        },
        {
          image: '/images/hero-transit-ads.jpg',
          alt: 'ई-विजय एड्स का मल्टी-व्हीकल शहरी ट्रांजिट नेटवर्क',
          badge: 'मल्टी-सिटी फ्लीट • 10+ शहर',
          badgeClass: 'badge-amber',
          borderColor: 'var(--primary-mauve)',
          quote:
            '"कॉलोनियों में ई-रिक्शा और मुख्य सड़कों पर टैक्सी/कैब के मेल से हमें स्थिर होर्डिंग्स के मुकाबले 3.2x बेहतर ब्रांड रिकॉल मिला।"',
          author: 'ई-विजय एड्स फ्लीट ऑपरेशंस'
        }
      ]
    },
    faqSection: {
      kicker: 'आपके सवाल',
      title: 'अक्सर पूछे जाने वाले प्रश्न',
      items: [
        {
          q: 'विज्ञापनदाता यह कैसे सत्यापित करते हैं कि उनके विज्ञापन वास्तव में सड़क पर चल रहे हैं?',
          a: 'लाइव होने से पहले हर वाहन की फोटो-वेरिफाइड इंस्टॉलेशन होती है और लगातार GPS ट्रैकिंग चलती है। विज्ञापनदाता लाइव वाहन लोकेशन, रूट पाथ और सक्रिय दिन देख सकते हैं।'
        },
        {
          q: 'एक-वाहन-एक-सक्रिय-विज्ञापन लॉक क्या है?',
          a: 'हमारा प्लेटफॉर्म सुनिश्चित करता है कि एक वाहन पर एक समय में केवल एक ही सक्रिय विज्ञापन चले। इससे आपके ब्रांड के साथ किसी प्रतिस्पर्धी का विज्ञापन नहीं दिखता।'
        },
        {
          q: 'ई-रिक्शा और कैब ड्राइवरों को भुगतान कैसे मिलता है?',
          a: 'ड्राइवर हर सक्रिय विज्ञापन दिन के लिए दैनिक किराया कमाते हैं। उपलब्ध राशि अपने आप अपडेट होती है जिसे वे सीधे अपने वेरिफाइड UPI या बैंक खाते में निकाल सकते हैं।'
        },
        {
          q: 'क्या ब्रांड कई शहरों और विभिन्न वाहनों में एक साथ अभियान चला सकते हैं?',
          a: 'हाँ! ई-विजय एड्स एक ही नेटवर्क से कई शहरों में ई-रिक्शा (स्टेपनी कवर, साइड पैनल, रूफ हुड) और टैक्सी/कैब (साइड डोर, रियर ग्लास, रूफ टॉपर) की सुविधा देता है।'
        }
      ]
    },
    footer: {
      desc: 'भारत भर में ई-रिक्शा और कैब पर GPS-सत्यापित आउटडोर विज्ञापन।',
      exploreTitle: 'लिंक्स',
      citiesTitle: 'शहर',
      contactTitle: 'संपर्क',
      phone: APP_ENV.supportPhone,
      email: 'hello@evijayads.com',
      location: 'लखनऊ • दिल्ली NCR',
      copyright: 'सर्वाधिकार सुरक्षित।',
      bottomTag: 'GPS ट्रांजिट मीडिया • फोटो प्रूफ'
    }
  }
};
