import { useEffect, useState } from 'react';
import GoogleSignInButton from '../components/GoogleSignInButton';
import PartnerInstallPopup from '../components/PartnerInstallPopup';
import PasswordInput from '../components/PasswordInput';
import { apiRequest, saveStoredSession, uploadImageFile } from '../lib/api';
import { savePartnerLang } from '../portals/partner/partnerI18n';

const PARTNER_TYPE_OPTIONS = [
  { value: 'DRIVER_RIDER_USER', en: 'Driver / Rider / User', hi: 'ड्राइवर / राइडर / यूज़र' },
  { value: 'TECHNICIAN', en: 'Technician', hi: 'टेक्नीशियन' },
  { value: 'SERVICE_STATION', en: 'Service Station', hi: 'सर्विस स्टेशन' },
  { value: 'FINANCER', en: 'Financer', hi: 'फाइनेंसर' },
  { value: 'INSURANCE', en: 'Insurance', hi: 'इंश्योरेंस' },
  { value: 'AGENCY', en: 'Agency', hi: 'एजेंसी' },
  { value: 'MANUFACTURER', en: 'Manufacturer', hi: 'मैन्युफैक्चरर' },
  { value: 'CHARGING_STATIONS', en: 'Charging Stations', hi: 'चार्जिंग स्टेशन' },
  { value: 'SELLER', en: 'Seller', hi: 'सेलर' },
  { value: 'OTHERS', en: 'Others', hi: 'अन्य (Others)' }
];

const ROLE_META_BY_LANG = {
  en: {
    superadmin: {
      key: 'SUPER_ADMIN',
      label: 'Super Admin',
      heading: 'Super Admin Sign In',
      formDesc: 'Authorized platform governance credentials required.',
      title: 'Super Admin Control Portal',
      subtitle: 'Full platform governance: staff accounts, system settings, audit trail & financial controls.',
      image: '/images/hero-transit-ads.jpg',
      imageAlt: 'eVijay Super Admin dashboard',
      badge: 'Platform Super Admin',
      bullets: [
        'Create & manage City Admins, Operations, Finance & Support staff',
        'Global city pricing, GPS retention & security settings across all cities',
        'Complete audit trail, client billing & withdrawal approvals'
      ],
      route: '/superAdmin'
    },
    admin: {
      key: 'ADMIN',
      label: 'City Admin',
      heading: 'City Admin Sign In',
      formDesc: 'Sign in to manage campaigns, partners, vehicles & pricing in your assigned city.',
      title: 'City Admin Operations Portal',
      subtitle: 'Dedicated city-level operations portal for City Admins & Operations teams.',
      image: '/images/hero-transit-ads.jpg',
      imageAlt: 'eVijay city fleet operations command',
      badge: 'City Admin Panel',
      bullets: [
        'City-scoped E-Rickshaw & Taxi/Cab ad space pricing',
        'Real-time Google Maps GPS fleet tracking for your city',
        'Partner approvals, ad assignments & local support tickets'
      ],
      route: '/admin'
    },
    stateadmin: {
      key: 'STATE_ADMIN',
      label: 'State Admin',
      heading: 'State Admin Sign In',
      formDesc: 'Sign in to manage City Admins, Area Managers, clients, campaigns & fleet across your state.',
      title: 'State Admin Command Portal',
      subtitle: 'State-wide oversight of all City Admins, Area Managers, partners, and campaigns.',
      image: '/images/hero-transit-ads.jpg',
      imageAlt: 'eVijay state admin operations',
      badge: 'State Admin Panel',
      bullets: [
        'Manage City Admins & Area Managers across every city in your state',
        'Monitor state-wide live GPS fleet, campaigns & revenue reports',
        'Control city pricing, partner approvals & support escalations'
      ],
      route: '/stateAdmin'
    },
    areamanager: {
      key: 'AREA_MANAGER',
      label: 'Area Manager',
      heading: 'Area Manager Sign In',
      formDesc: 'Sign in to manage fleet onboarding, ad installations, GPS routes & support in your area.',
      title: 'Area Manager Operations Portal',
      subtitle: 'Field & zone operations portal for Area Managers across Muzaffarpur and partner cities.',
      image: '/images/hero-transit-ads.jpg',
      imageAlt: 'eVijay area manager field operations',
      badge: 'Area Manager Panel',
      bullets: [
        'Zone-level E-Rickshaw & Taxi partner onboarding & verification',
        'Live Google Maps GPS route tracking & physical cover checks',
        'Daily ad assignments, installation photos & local support tickets'
      ],
      route: '/areaManager'
    },
    client: {
      key: 'CLIENT',
      label: 'Client',
      heading: 'Advertiser Sign In',
      formDesc: 'Track active vehicle campaigns, live routes, and GST invoices.',
      title: 'Advertiser / Client Portal',
      subtitle: 'Multi-tenant isolated campaign monitoring, GPS routes & GST billing.',
      image: '/images/cab-fleet-branding.jpg',
      imageAlt: 'Branded taxi cab fleet for advertisers',
      badge: 'Multi-Tenant Isolated',
      bullets: [
        'Live Google Map filtered by city, zone & active campaign',
        'Photo-verified Stepney Cover installation evidence',
        'Downloadable CSV telemetry reports & GST invoices'
      ],
      route: '/client'
    },
    partner: {
      key: 'PARTNER',
      label: 'Partner',
      heading: 'Partner App Sign In',
      formDesc: 'Manage active vehicle ads, daily earnings wallet, and payouts.',
      title: 'Driver & Fleet Partner App',
      subtitle: 'Manage active vehicle ads, daily earnings wallet & UPI payouts.',
      image: '/images/partner-driver-happy.jpg',
      imageAlt: 'Happy eVijay driver partner holding earnings app',
      badge: 'Driver & Owner App',
      bullets: [
        'Active campaign spotlight & 1-tap "I WANT AN AD" button',
        'Available Balance vs Future Earnings transparent wallet',
        'Instant Bank / UPI withdrawal requests & live GPS sync'
      ],
      route: '/partner'
    }
  },
  hi: {
    superadmin: {
      key: 'SUPER_ADMIN',
      label: 'सुपर एडमिन',
      heading: 'सुपर एडमिन लॉगिन',
      formDesc: 'अधिकृत प्लेटफ़ॉर्म गवर्नेंस लॉगिन विवरण दर्ज करें।',
      title: 'सुपर एडमिन कंट्रोल पोर्टल',
      subtitle: 'संपूर्ण प्लेटफ़ॉर्म प्रबंधन: स्टाफ खाते, सिस्टम सेटिंग्स, ऑडिट ट्रेल और वित्तीय नियंत्रण।',
      image: '/images/hero-transit-ads.jpg',
      imageAlt: 'eVijay सुपर एडमिन कंट्रोल सेंटर',
      badge: 'प्लेटफ़ॉर्म सुपर एडमिन',
      bullets: [
        'सिटी एडमिन, ऑपरेशंस, फाइनेंस और सपोर्ट स्टाफ बनाएं व प्रबंधित करें',
        'सभी शहरों के मूल्य, GPS डेटा और सुरक्षा सेटिंग्स नियंत्रित करें',
        'पूर्ण ऑडिट ट्रेल, क्लाइंट बिलिंग और निकासी स्वीकृति'
      ],
      route: '/superAdmin'
    },
    admin: {
      key: 'ADMIN',
      label: 'सिटी एडमिन',
      heading: 'सिटी एडमिन पोर्टल लॉगिन',
      formDesc: 'अपने निर्धारित शहर के अभियान, पार्टनर, वाहन और मूल्य प्रबंधन के लिए लॉगिन करें।',
      title: 'सिटी एडमिन ऑपरेशंस पोर्टल',
      subtitle: 'शहर-वार संचालन के लिए समर्पित सिटी एडमिन और ऑपरेशंस कंट्रोल सेंटर।',
      image: '/images/hero-transit-ads.jpg',
      imageAlt: 'eVijay सिटी फ्लीट ऑपरेशंस कमांड',
      badge: 'सिटी एडमिन पैनल',
      bullets: [
        'आपके शहर के ई-रिक्शा व टैक्सी/कैब विज्ञापन मूल्य प्रबंधन',
        'शहर की गाड़ियों की Google Maps पर लाइव GPS ट्रैकिंग',
        'पार्टनर स्वीकृति, विज्ञापन असाइनमेंट और लोकल सपोर्ट टिकट'
      ],
      route: '/admin'
    },
    stateadmin: {
      key: 'STATE_ADMIN',
      label: 'स्टेट एडमिन',
      heading: 'स्टेट एडमिन पोर्टल लॉगिन',
      formDesc: 'अपने राज्य के सिटी एडमिन, एरिया मैनेजर, क्लाइंट्स और कैंपेन प्रबंधित करने के लिए लॉगिन करें।',
      title: 'स्टेट एडमिन कमांड पोर्टल',
      subtitle: 'आपके राज्य के सभी शहरों, एरिया मैनेजर्स, पार्टनर्स और अभियानों का केंद्रीकृत नियंत्रण।',
      image: '/images/hero-transit-ads.jpg',
      imageAlt: 'eVijay स्टेट एडमिन कमांड',
      badge: 'स्टेट एडमिन पैनल',
      bullets: [
        'अपने राज्य के सिटी एडमिन और एरिया मैनेजर्स का प्रबंधन',
        'पूरे राज्य की लाइव GPS फ्लीट, कैंपेन और राजस्व रिपोर्ट',
        'सिटी प्राइसिंग, पार्टनर अप्रूवल और सपोर्ट नियंत्रण'
      ],
      route: '/stateAdmin'
    },
    areamanager: {
      key: 'AREA_MANAGER',
      label: 'एरिया मैनेजर',
      heading: 'एरिया मैनेजर पोर्टल लॉगिन',
      formDesc: 'अपने क्षेत्र के वाहन, पार्टनर ऑनबोर्डिंग, GPS रूट और विज्ञापन संचालन के लिए लॉगिन करें।',
      title: 'एरिया मैनेजर ऑपरेशंस पोर्टल',
      subtitle: 'मुज़फ़्फ़रपुर और अन्य शहरों के एरिया मैनेजर के लिए समर्पित फील्ड कंट्रोल सेंटर।',
      image: '/images/hero-transit-ads.jpg',
      imageAlt: 'eVijay एरिया मैनेजर कमांड',
      badge: 'एरिया मैनेजर पैनल',
      bullets: [
        'एरिया-स्तर पर ई-रिक्शा और पार्टनर वेरिफिकेशन',
        'Google Maps पर लाइव GPS ट्रैकिंग और कवर फोटो जांच',
        'दैनिक विज्ञापन असाइनमेंट और लोकल सपोर्ट टिकट प्रबंधन'
      ],
      route: '/areaManager'
    },
    client: {
      key: 'CLIENT',
      label: 'क्लाइंट',
      heading: 'विज्ञापनदाता लॉगिन',
      formDesc: 'अपने सक्रिय वाहन अभियान, लाइव रूट और GST बिल ट्रैक करें।',
      title: 'विज्ञापनदाता / क्लाइंट पोर्टल',
      subtitle: 'सुरक्षित अभियान निगरानी, GPS रूट ट्रैकिंग और GST बिलिंग।',
      image: '/images/cab-fleet-branding.jpg',
      imageAlt: 'विज्ञापनदाताओं के लिए ब्रांडेड टैक्सी फ्लीट',
      badge: 'मल्टी-टेनेंट सुरक्षित',
      bullets: [
        'शहर, ज़ोन और सक्रिय अभियान के अनुसार लाइव Google Map',
        'फोटो-सत्यापित स्टेपनी कवर इंस्टॉलेशन प्रमाण',
        'CSV टेलीमेट्री रिपोर्ट और GST इनवॉइस डाउनलोड करें'
      ],
      route: '/client'
    },
    partner: {
      key: 'PARTNER',
      label: 'पार्टनर',
      heading: 'पार्टनर ऐप लॉगिन',
      formDesc: 'सक्रिय वाहन विज्ञापन, दैनिक कमाई वॉलेट और निकासी प्रबंधित करें।',
      title: 'ड्राइवर और फ्लीट पार्टनर ऐप',
      subtitle: 'सक्रिय वाहन विज्ञापन, दैनिक कमाई वॉलेट और UPI निकासी प्रबंधित करें।',
      image: '/images/partner-driver-happy.jpg',
      imageAlt: 'eVijay ड्राइवर पार्टनर ऐप के साथ खुश ड्राइवर',
      badge: 'ड्राइवर और मालिक ऐप',
      bullets: [
        'सक्रिय विज्ञापन जानकारी और 1-टैप "मुझे नया विज्ञापन चाहिए" बटन',
        'उपलब्ध बैलेंस बनाम आगामी कमाई का पारदर्शी वॉलेट',
        'तुरंत बैंक / UPI निकासी अनुरोध और लाइव GPS सिंक'
      ],
      route: '/partner'
    }
  }
};

const LOGIN_UI = {
  en: {
    signInSub: 'Sign-In',
    translateBtn: 'हिंदी',
    tagline: 'Every Ride, A Moving Advertisement.',
    securityTag: 'Encrypted JWT & AES-256',
    activeSession: (label, name) => `Active ${label} session detected (${name}).`,
    signedIn: 'Signed In',
    openWorkspace: (label) => `Open ${label} Workspace →`,
    signingIn: 'Signing in...',
    verifying: 'Verifying...',
    submitting: 'Submitting...',
    superAdminIdLbl: 'Super Admin Email or Mobile',
    superAdminIdPh: 'Enter super admin email or mobile',
    adminIdLbl: 'City Admin Email or Mobile',
    adminIdPh: 'Enter city admin email or mobile',
    stateAdminIdLbl: 'State Admin Email or Mobile',
    stateAdminIdPh: 'Enter state admin email or mobile',
    areaManagerIdLbl: 'Area Manager Email or Mobile',
    areaManagerIdPh: 'Enter area manager email or mobile',
    passwordLbl: 'Password',
    passwordPh: 'Enter password',
    superAdminSubmit: 'Sign In to Super Admin Portal →',
    stateAdminSubmit: 'Sign In to State Admin Portal →',
    adminSubmit: 'Sign In to City Admin Panel →',
    areaManagerSubmit: 'Sign In to Area Manager Panel →',
    twoFaNotice: '2FA Verification required.',
    twoFaOtpLbl: '6-Digit Verification Code',
    twoFaSubmit: 'Verify 2FA & Enter Admin Panel →',
    clientIdLbl: 'Client Email or Mobile',
    clientIdPh: 'Enter client email or mobile',
    clientSubmit: 'Sign In to Client Portal →',
    loginTab: 'Login',
    registerTab: 'Registration',
    partnerMobileLbl: 'Registered Mobile Number',
    partnerMobilePh: 'Enter registered mobile number',
    partnerPinLbl: 'Password / PIN',
    partnerPinPh: 'Enter password or PIN',
    partnerSubmit: 'Open Partner App →',
    regNameLbl: 'Driver / Owner Name *',
    regMobileLbl: 'Mobile Number *',
    regCatLbl: 'Vehicle Category *',
    catRickshaw: 'E-Rickshaw',
    catTaxi: 'Taxi / Cab',
    regNoLbl: 'Registration No *',
    regCityLbl: 'City *',
    regZoneLbl: 'Operating Zone',
    regUpiLbl: 'UPI ID (Encrypted)',
    regPassLbl: 'Create Password *',
    regPassPh: 'Min 5 characters',
    regConfirmLbl: 'Confirm Password *',
    regConfirmPh: 'Re-enter password',
    passMinErr: 'Password must be at least 5 characters long.',
    passMismatchErr: 'Password and Confirm Password do not match.',
    showPass: 'Show password',
    hidePass: 'Hide password',
    regPhotoLbl: 'Vehicle Photo',
    regDriverPhotoLbl: 'Driver / Partner Photo',
    partnerTypeLbl: 'Partner Type *',
    gpsConsent: 'I consent to eVijay GPS route verification during active campaigns to validate daily earnings.',
    regSubmit: 'Submit Partner Registration →',
    regSuccess: (pCode, vCode) => vCode
      ? `Registered ${pCode} (${vCode})! Account is PENDING admin approval.`
      : `Registered ${pCode}! Account is PENDING admin approval.`,
    orDivider: 'OR',
    googleLoginBtn: 'Continue with Google',
    googleSigningIn: 'Signing in with Google...'
  },
  hi: {
    signInSub: 'लॉगिन',
    translateBtn: 'EN',
    tagline: 'हर सवारी, एक चलता-फिरता विज्ञापन।',
    securityTag: 'एन्क्रिप्टेड JWT और AES-256',
    activeSession: (label, name) => `सक्रिय ${label} सेशन मिला (${name})।`,
    signedIn: 'लॉगिन है',
    openWorkspace: (label) => `${label} पोर्टल खोलें →`,
    signingIn: 'लॉगिन हो रहा है...',
    verifying: 'सत्यापित हो रहा है...',
    submitting: 'सबमिट हो रहा है...',
    superAdminIdLbl: 'सुपर एडमिन ईमेल या मोबाइल',
    superAdminIdPh: 'सुपर एडमिन ईमेल या मोबाइल दर्ज करें',
    adminIdLbl: 'सिटी एडमिन ईमेल या मोबाइल',
    adminIdPh: 'सिटी एडमिन ईमेल या मोबाइल दर्ज करें',
    stateAdminIdLbl: 'स्टेट एडमिन ईमेल या मोबाइल',
    stateAdminIdPh: 'स्टेट एडमिन ईमेल या मोबाइल दर्ज करें',
    areaManagerIdLbl: 'एरिया मैनेजर ईमेल या मोबाइल',
    areaManagerIdPh: 'एरिया मैनेजर ईमेल या मोबाइल दर्ज करें',
    passwordLbl: 'पासवर्ड',
    passwordPh: 'पासवर्ड दर्ज करें',
    superAdminSubmit: 'सुपर एडमिन पोर्टल में लॉगिन करें →',
    stateAdminSubmit: 'स्टेट एडमिन पोर्टल में लॉगिन करें →',
    adminSubmit: 'सिटी एडमिन पैनल में लॉगिन करें →',
    areaManagerSubmit: 'एरिया मैनेजर पैनल में लॉगिन करें →',
    twoFaNotice: '2FA सत्यापन आवश्यक है।',
    twoFaOtpLbl: '6-अंकों का सत्यापन कोड',
    twoFaSubmit: '2FA सत्यापित करें और एडमिन पैनल खोलें →',
    clientIdLbl: 'क्लाइंट ईमेल या मोबाइल',
    clientIdPh: 'क्लाइंट ईमेल या मोबाइल दर्ज करें',
    clientSubmit: 'क्लाइंट पोर्टल में लॉगिन करें →',
    loginTab: 'लॉगिन',
    registerTab: 'नया रजिस्ट्रेशन',
    partnerMobileLbl: 'पंजीकृत मोबाइल नंबर',
    partnerMobilePh: 'पंजीकृत मोबाइल नंबर दर्ज करें',
    partnerPinLbl: 'पासवर्ड / पिन',
    partnerPinPh: 'पासवर्ड या पिन दर्ज करें',
    partnerSubmit: 'पार्टनर ऐप खोलें →',
    regNameLbl: 'ड्राइवर / मालिक का नाम *',
    regMobileLbl: 'मोबाइल नंबर *',
    regCatLbl: 'वाहन श्रेणी *',
    catRickshaw: 'ई-रिक्शा',
    catTaxi: 'टैक्सी / कैब',
    regNoLbl: 'वाहन नंबर *',
    regCityLbl: 'शहर *',
    regZoneLbl: 'संचालन क्षेत्र',
    regUpiLbl: 'UPI ID (सुरक्षित)',
    regPassLbl: 'पासवर्ड बनाएं *',
    regPassPh: 'कम से कम 5 अक्षर',
    regConfirmLbl: 'पासवर्ड कन्फर्म करें *',
    regConfirmPh: 'पासवर्ड दोबारा लिखें',
    passMinErr: 'पासवर्ड कम से कम 5 अक्षरों का होना चाहिए।',
    passMismatchErr: 'पासवर्ड और कन्फर्म पासवर्ड एक जैसे नहीं हैं।',
    showPass: 'पासवर्ड दिखाएं',
    hidePass: 'पासवर्ड छिपाएं',
    regPhotoLbl: 'वाहन की फोटो',
    regDriverPhotoLbl: 'ड्राइवर / पार्टनर फोटो',
    partnerTypeLbl: 'पार्टनर प्रकार *',
    gpsConsent: 'मैं दैनिक कमाई सत्यापन के लिए सक्रिय अभियानों के दौरान eVijay GPS रूट सत्यापन की सहमति देता हूँ।',
    regSubmit: 'पार्टनर रजिस्ट्रेशन सबमिट करें →',
    regSuccess: (pCode, vCode) => vCode
      ? `पंजीकरण सफल: ${pCode} (${vCode})! एडमिन अनुमोदन लंबित है।`
      : `पंजीकरण सफल: ${pCode}! एडमिन अनुमोदन लंबित है।`,
    orDivider: 'या',
    googleLoginBtn: 'Google से जारी रखें',
    googleSigningIn: 'Google से लॉगिन हो रहा है...'
  }
};

function PasswordField({ value, onChange, placeholder, showLabel, hideLabel, minLength = 5 }) {
  const [visible, setVisible] = useState(false);
  return (
    <div style={{ position: 'relative' }}>
      <input
        className="input"
        type={visible ? 'text' : 'password'}
        required
        minLength={minLength}
        autoComplete="new-password"
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        style={{ paddingRight: 40 }}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? hideLabel : showLabel}
        title={visible ? hideLabel : showLabel}
        style={{
          position: 'absolute',
          right: 8,
          top: '50%',
          transform: 'translateY(-50%)',
          border: 'none',
          background: 'transparent',
          cursor: 'pointer',
          color: 'var(--primary-mauve, #542B4B)',
          display: 'inline-flex',
          alignItems: 'center',
          padding: 2
        }}
      >
        {visible ? (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
            <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
            <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
            <line x1="1" y1="1" x2="23" y2="23" />
          </svg>
        ) : (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        )}
      </button>
    </div>
  );
}

function readInitialRole(fixedRole) {
  if (fixedRole && ROLE_META_BY_LANG.en[fixedRole]) return fixedRole;
  if (typeof window === 'undefined') return 'client';
  const params = new URLSearchParams(window.location.search);
  const r = String(params.get('role') || '').toLowerCase();
  if (r === 'superadmin' || r === 'stateadmin' || r === 'admin' || r === 'areamanager' || r === 'client' || r === 'partner') return r;
  return 'client';
}

export default function LoginPage({ onNavigate, fixedRole = null }) {
  const [role, setRole] = useState(() => readInitialRole(fixedRole));
  const [lang, setLang] = useState('en');
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(false);

  // Admin & Client shared credentials state
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  // Partner state
  const [partnerView, setPartnerView] = useState('login'); // login | register
  const [mobile, setMobile] = useState('');
  const [partnerPassword, setPartnerPassword] = useState('');

  const [regConfirm, setRegConfirm] = useState('');
  const [regForm, setRegForm] = useState({
    partner_type: 'DRIVER_RIDER_USER',
    custom_partner_role: '',
    full_name: '',
    mobile: '',
    city: 'Lucknow',
    operating_zone: '',
    vehicle_category: 'E_RICKSHAW',
    registration_number: '',
    payout_method: 'UPI',
    upi_id: '',
    driver_photo: '',
    vehicle_photo: '',
    vehicle_photo_2: '',
    gps_consent_given: true,
    password: ''
  });

  useEffect(() => {
    const onPop = () => setRole(readInitialRole(fixedRole));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [fixedRole]);

  const activeRole = fixedRole && ROLE_META_BY_LANG.en[fixedRole] ? fixedRole : role;
  const meta = (ROLE_META_BY_LANG[lang] || ROLE_META_BY_LANG.en)[activeRole];
  const ui = LOGIN_UI[lang] || LOGIN_UI.en;

  function toggleLang() {
    setLang((prev) => {
      const next = prev === 'hi' ? 'en' : 'hi';
      savePartnerLang(next);
      return next;
    });
  }

  async function handleAdminLogin(e) {
    e.preventDefault();
    setError('');
    setMsg('');
    setLoading(true);
    try {
      const res = await apiRequest(null, '/api/auth/admin/login', {
        method: 'POST',
        body: {
          identifier,
          password,
          login_panel: activeRole === 'superadmin' ? 'SUPER_ADMIN' : (activeRole === 'stateadmin' ? 'STATE_ADMIN' : (activeRole === 'areamanager' ? 'AREA_MANAGER' : 'CITY_ADMIN'))
        },
        skipAuth: true
      });
      const isSuper = res.user?.role_code === 'SUPER_ADMIN';
      const isState = res.user?.role_code === 'STATE_ADMIN';
      const isArea = res.user?.role_code === 'AREA_MANAGER';
      saveStoredSession(isSuper ? 'SUPER_ADMIN' : (isState ? 'STATE_ADMIN' : (isArea ? 'AREA_MANAGER' : 'ADMIN')), res);
      onNavigate(isSuper ? '/superAdmin' : (isState ? '/stateAdmin' : (isArea ? '/areaManager' : '/admin')));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleClientLogin(e) {
    e.preventDefault();
    setError('');
    setMsg('');
    setLoading(true);
    try {
      const res = await apiRequest(null, '/api/auth/client/login', {
        method: 'POST',
        body: { identifier, password },
        skipAuth: true
      });
      saveStoredSession('CLIENT', res);
      onNavigate('/client');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handlePartnerLogin(e) {
    e.preventDefault();
    setError('');
    setMsg('');
    setLoading(true);
    try {
      const res = await apiRequest(null, '/api/auth/partner/login', {
        method: 'POST',
        body: { mobile, password: partnerPassword },
        skipAuth: true
      });
      saveStoredSession('PARTNER', res);
      onNavigate('/partner');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handlePartnerRegister(e) {
    e.preventDefault();
    setError('');
    setMsg('');
    if (String(regForm.password || '').length < 5) {
      setError(ui.passMinErr);
      return;
    }
    if (regForm.password !== regConfirm) {
      setError(ui.passMismatchErr);
      return;
    }
    setLoading(true);
    try {
      const isDriver = regForm.partner_type === 'DRIVER_RIDER_USER';
      const [driverPhotoUrl, photo1Url, photo2Url] = await Promise.all([
        regForm.driver_photo
          ? uploadImageFile(null, regForm.driver_photo, {
              category: 'partners',
              prefix: regForm.mobile || 'partner',
              onboarding: true,
              maxSize: 720
            })
          : Promise.resolve(''),
        isDriver && regForm.vehicle_photo
          ? uploadImageFile(null, regForm.vehicle_photo, {
              category: 'vehicles',
              prefix: regForm.registration_number || 'vehicle-1',
              onboarding: true,
              maxSize: 1080
            })
          : Promise.resolve(''),
        isDriver && regForm.vehicle_photo_2
          ? uploadImageFile(null, regForm.vehicle_photo_2, {
              category: 'vehicles',
              prefix: `${regForm.registration_number || 'vehicle'}-2`,
              onboarding: true,
              maxSize: 1080
            })
          : Promise.resolve('')
      ]);
      const res = await apiRequest(null, '/api/auth/partner/register', {
        method: 'POST',
        body: {
          ...regForm,
          custom_partner_role: regForm.partner_type === 'OTHERS' ? regForm.custom_partner_role.trim() : undefined,
          registration_number: isDriver ? regForm.registration_number : undefined,
          driver_photo: driverPhotoUrl || undefined,
          vehicle_photo: photo1Url || undefined,
          vehicle_photo_2: photo2Url || undefined
        },
        skipAuth: true
      });
      if ((res?.access_token || res?.accessToken) && res?.user) {
        saveStoredSession('PARTNER', res);
        onNavigate('/partner');
        return;
      }
      setMsg(ui.regSuccess(res.partner_code, res.vehicle_code));
      setMobile(regForm.mobile);
      setRegConfirm('');
      setPartnerView('login');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page-shell">
      {/* Compact Top Bar */}
      <header className="lp-nav">
        <div className="lp-nav-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }} onClick={() => onNavigate('/')}>
            <img src="/images/evijay-logo.jpg" alt="eVijay" className="brand-logo-img" />
            <div style={{ fontWeight: 800, fontSize: 16, color: 'var(--text-strong)', lineHeight: 1.1 }}>eVijay</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            <button
              type="button"
              className="btn btn-sm"
              style={{ whiteSpace: 'nowrap', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 5 }}
              onClick={toggleLang}
              title={lang === 'hi' ? 'Switch to English' : 'हिंदी में बदलें'}
            >
              <span>🌐</span>
              <span>{ui.translateBtn}</span>
            </button>
          </div>
        </div>
      </header>

      <div className="login-split-wrap">
        {/* Left Role Showcase Panel */}
        <div className="login-showcase-panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div>
            <span className="badge" style={{ background: 'rgba(245, 162, 143, 0.2)', color: '#F5A28F', border: '1px solid rgba(245, 162, 143, 0.45)', marginBottom: 6, fontSize: 10.5 }}>
              {meta.badge}
            </span>
            <h1 style={{ margin: 0, fontSize: 'clamp(19px, 2vw, 24px)', fontWeight: 800, color: '#FFFFFF', lineHeight: 1.2 }}>
              {meta.title}
            </h1>
          </div>

          <div style={{ flex: 1, minHeight: 0, display: 'grid', gridTemplateRows: 'minmax(0, 1.25fr) minmax(0, 1fr)', gap: 12 }}>
            <div style={{ position: 'relative', borderRadius: 16, overflow: 'hidden', border: '1px solid rgba(245, 162, 143, 0.3)', minHeight: 0 }}>
              <img
                src={meta.image}
                alt={meta.imageAlt}
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
              <div style={{
                position: 'absolute',
                inset: 0,
                background: 'linear-gradient(180deg, transparent 55%, rgba(35, 14, 30, 0.72) 100%)',
                display: 'flex',
                alignItems: 'flex-end',
                padding: '10px 12px'
              }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: '#FCE8E2', background: 'rgba(84, 43, 75, 0.72)', backdropFilter: 'blur(6px)', padding: '3px 9px', borderRadius: 999, border: '1px solid rgba(245, 162, 143, 0.35)' }}>
                  {meta.label} · Live Fleet
                </span>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, minHeight: 0 }}>
              <div style={{ position: 'relative', borderRadius: 16, overflow: 'hidden', border: '1px solid rgba(245, 162, 143, 0.3)', minHeight: 0 }}>
                <img
                  src={meta.image === '/images/erickshaw-stepney-ad.jpg' ? '/images/cab-fleet-branding.jpg' : '/images/erickshaw-stepney-ad.jpg'}
                  alt="eVijay Stepney Branding"
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                />
              </div>
              <div style={{ position: 'relative', borderRadius: 16, overflow: 'hidden', border: '1px solid rgba(245, 162, 143, 0.3)', minHeight: 0 }}>
                <img
                  src={meta.image === '/images/cab-fleet-branding.jpg' ? '/images/partner-driver-happy.jpg' : '/images/cab-fleet-branding.jpg'}
                  alt="eVijay City Network"
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                />
              </div>
            </div>
          </div>

          <div style={{ paddingTop: 10, borderTop: '1px solid rgba(224, 211, 221, 0.2)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, fontSize: 11.5, color: '#E0D3DD' }}>
            <span>{ui.tagline}</span>
            <span style={{ color: '#F5A28F', fontWeight: 700 }}>{ui.securityTag}</span>
          </div>
        </div>

        {/* Right Interactive Auth Panel */}
        <div className="login-form-panel">
          <div style={{ textAlign: 'center', paddingBottom: 10, borderBottom: '1px solid var(--border-subtle, #e2e8f0)' }}>
            <div style={{
              width: 52,
              height: 52,
              borderRadius: '50%',
              margin: '0 auto 8px',
              padding: 2.5,
              background: 'linear-gradient(135deg, #542B4B 0%, #E86F52 100%)',
              boxShadow: '0 6px 16px rgba(84, 43, 75, 0.2)'
            }}>
              <img
                src="/evijay-logo.png"
                alt="eVijay Logo"
                style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover', display: 'block', background: '#3D1D35' }}
              />
            </div>
            <span className="badge badge-blue" style={{ fontSize: 10.5, marginBottom: 4 }}>{meta.badge}</span>
            <h2 style={{ margin: '2px 0 3px', fontSize: 20, fontWeight: 800, color: 'var(--text-strong)' }}>{meta.heading}</h2>
            <p style={{ margin: '0 auto', fontSize: 12, color: 'var(--text-muted)', maxWidth: 360 }}>{meta.formDesc}</p>
          </div>

          <div>
            {error && <div className="alert-banner alert-error">{error}</div>}
            {msg && <div className="alert-banner alert-theme">{msg}</div>}

            {/* SUPER ADMIN / CITY ADMIN / AREA MANAGER LOGIN */}
            {(activeRole === 'superadmin' || activeRole === 'stateadmin' || activeRole === 'admin' || activeRole === 'areamanager') && (
                <>
                  <form key={activeRole} autoComplete="off" onSubmit={handleAdminLogin}>
                    <div className="field">
                      <label>{activeRole === 'superadmin' ? ui.superAdminIdLbl : (activeRole === 'stateadmin' ? ui.stateAdminIdLbl : (activeRole === 'areamanager' ? ui.areaManagerIdLbl : ui.adminIdLbl))}</label>
                      <input
                        className="input"
                        name={`admin-id-${activeRole}`}
                        autoComplete="off"
                        readOnly
                        onFocus={(e) => e.currentTarget.removeAttribute('readonly')}
                        required
                        placeholder={activeRole === 'superadmin' ? ui.superAdminIdPh : (activeRole === 'stateadmin' ? ui.stateAdminIdPh : (activeRole === 'areamanager' ? ui.areaManagerIdPh : ui.adminIdPh))}
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                      />
                    </div>
                    <div className="field">
                      <label>{ui.passwordLbl}</label>
                      <PasswordInput
                        name={`admin-pw-${activeRole}`}
                        autoComplete="new-password"
                        readOnly
                        onFocus={(e) => e.currentTarget.removeAttribute('readonly')}
                        required
                        placeholder={ui.passwordPh}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                      />
                    </div>
                    <button type="submit" className="btn btn-mauve" style={{ width: '100%', padding: 12, fontSize: 14 }} disabled={loading}>
                      {loading ? ui.signingIn : (activeRole === 'superadmin' ? ui.superAdminSubmit : (activeRole === 'stateadmin' ? ui.stateAdminSubmit : (activeRole === 'areamanager' ? ui.areaManagerSubmit : ui.adminSubmit)))}
                    </button>
                  </form>
                  {(activeRole === 'admin' || activeRole === 'stateadmin' || activeRole === 'areamanager') && (
                    <GoogleSignInButton
                      portal="ADMIN"
                      extraBody={{ login_panel: activeRole === 'stateadmin' ? 'STATE_ADMIN' : (activeRole === 'areamanager' ? 'AREA_MANAGER' : 'CITY_ADMIN') }}
                      dividerText={ui.orDivider}
                      buttonLabel={ui.googleLoginBtn}
                      loadingLabel={ui.googleSigningIn}
                      locale={lang}
                      onSuccess={(res) => {
                        setError('');
                        const isState = res.user?.role_code === 'STATE_ADMIN';
                        const isArea = res.user?.role_code === 'AREA_MANAGER';
                        saveStoredSession(isState ? 'STATE_ADMIN' : (isArea ? 'AREA_MANAGER' : 'ADMIN'), res);
                        onNavigate(res.user?.role_code === 'SUPER_ADMIN' ? '/superAdmin' : (isState ? '/stateAdmin' : (isArea ? '/areaManager' : '/admin')));
                      }}
                      onError={(errMsg) => setError(errMsg)}
                    />
                  )}
                </>
            )}

            {/* CLIENT LOGIN */}
            {activeRole === 'client' && (
              <>
                <form onSubmit={handleClientLogin}>
                  <div className="field">
                    <label>{ui.clientIdLbl}</label>
                    <input
                      className="input"
                      required
                      placeholder={ui.clientIdPh}
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label>{ui.passwordLbl}</label>
                    <PasswordInput
                      required
                      placeholder={ui.passwordPh}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </div>
                  <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: 12, fontSize: 14 }} disabled={loading}>
                    {loading ? ui.signingIn : ui.clientSubmit}
                  </button>
                </form>
                <GoogleSignInButton
                  portal="CLIENT"
                  dividerText={ui.orDivider}
                  buttonLabel={ui.googleLoginBtn}
                  loadingLabel={ui.googleSigningIn}
                  locale={lang}
                  onSuccess={(res) => {
                    setError('');
                    saveStoredSession('CLIENT', res);
                    onNavigate('/client');
                  }}
                  onError={(errMsg) => setError(errMsg)}
                />
              </>
            )}

            {/* PARTNER LOGIN & REGISTER */}
            {activeRole === 'partner' && (
              <div>
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                  gap: 6,
                  padding: 5,
                  background: 'var(--light-pink, #FCE8E2)',
                  border: '1px solid var(--secondary-peach, #F5A28F)',
                  borderRadius: 12,
                  marginBottom: 18
                }}>
                  <button
                    type="button"
                    className="btn"
                    style={{
                      padding: '10px 14px',
                      fontSize: 13.5,
                      fontWeight: 700,
                      borderRadius: 9,
                      border: 'none',
                      background: partnerView === 'login' ? 'linear-gradient(135deg, #542B4B 0%, #3D1D35 100%)' : 'transparent',
                      color: partnerView === 'login' ? '#FFFFFF' : '#542B4B',
                      boxShadow: partnerView === 'login' ? '0 4px 12px rgba(84, 43, 75, 0.22)' : 'none'
                    }}
                    onClick={() => { setPartnerView('login'); setError(''); }}
                  >
                    {ui.loginTab}
                  </button>
                  <button
                    type="button"
                    className="btn"
                    style={{
                      padding: '10px 14px',
                      fontSize: 13.5,
                      fontWeight: 700,
                      borderRadius: 9,
                      border: 'none',
                      background: partnerView === 'register' ? 'linear-gradient(135deg, #542B4B 0%, #3D1D35 100%)' : 'transparent',
                      color: partnerView === 'register' ? '#FFFFFF' : '#542B4B',
                      boxShadow: partnerView === 'register' ? '0 4px 12px rgba(84, 43, 75, 0.22)' : 'none'
                    }}
                    onClick={() => { setPartnerView('register'); setError(''); }}
                  >
                    {ui.registerTab}
                  </button>
                </div>

                {partnerView === 'login' ? (
                  <>
                    <form autoComplete="off" onSubmit={handlePartnerLogin}>
                      <div className="field">
                        <label>{ui.partnerMobileLbl}</label>
                        <input
                          className="input"
                          name="partner-login-mobile"
                          autoComplete="off"
                          readOnly
                          onFocus={(e) => e.currentTarget.removeAttribute('readonly')}
                          required
                          placeholder={ui.partnerMobilePh}
                          value={mobile}
                          onChange={(e) => setMobile(e.target.value)}
                        />
                      </div>

                      <div className="field">
                        <label>{ui.partnerPinLbl}</label>
                        <PasswordInput
                          name="partner-login-password"
                          autoComplete="new-password"
                          readOnly
                          onFocus={(e) => e.currentTarget.removeAttribute('readonly')}
                          required
                          placeholder={ui.partnerPinPh}
                          value={partnerPassword}
                          onChange={(e) => setPartnerPassword(e.target.value)}
                        />
                      </div>

                      <button type="submit" className="btn btn-mauve" style={{ width: '100%', padding: 12, fontSize: 14 }} disabled={loading}>
                        {loading ? ui.signingIn : ui.partnerSubmit}
                      </button>
                    </form>
                    <GoogleSignInButton
                      portal="PARTNER"
                      dividerText={ui.orDivider}
                      buttonLabel={ui.googleLoginBtn}
                      loadingLabel={ui.googleSigningIn}
                      locale={lang}
                      onSuccess={(res) => {
                        setError('');
                        saveStoredSession('PARTNER', res);
                        onNavigate('/partner');
                      }}
                      onError={(errMsg) => setError(errMsg)}
                    />
                  </>
                ) : (
                  <form onSubmit={handlePartnerRegister}>
                    <div className="field">
                      <label>{ui.partnerTypeLbl}</label>
                      <select
                        className="select"
                        value={regForm.partner_type}
                        onChange={(e) => setRegForm({ ...regForm, partner_type: e.target.value })}
                      >
                        {PARTNER_TYPE_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {lang === 'hi' ? opt.hi : opt.en}
                          </option>
                        ))}
                      </select>
                    </div>
                    {regForm.partner_type === 'OTHERS' && (
                      <div className="field">
                        <label>{lang === 'hi' ? 'अपना रोल / कार्य लिखें *' : 'Specify Your Role *'}</label>
                        <input
                          className="input"
                          required
                          maxLength={80}
                          placeholder={lang === 'hi' ? 'जैसे: बैटरी डीलर, फ्लीट मैनेजर, पार्ट्स डिस्ट्रीब्यूटर...' : 'e.g. Battery Dealer, Fleet Manager, Auto Consultant...'}
                          value={regForm.custom_partner_role}
                          onChange={(e) => setRegForm({ ...regForm, custom_partner_role: e.target.value })}
                        />
                      </div>
                    )}
                    <div className="grid-2" style={{ gap: 10 }}>
                      <div className="field">
                        <label>{ui.regNameLbl}</label>
                        <input className="input" required value={regForm.full_name} onChange={(e) => setRegForm({ ...regForm, full_name: e.target.value })} />
                      </div>
                      <div className="field">
                        <label>{ui.regMobileLbl}</label>
                        <input className="input" required value={regForm.mobile} onChange={(e) => setRegForm({ ...regForm, mobile: e.target.value })} />
                      </div>
                    </div>
                    {regForm.partner_type === 'DRIVER_RIDER_USER' && (
                      <div className="grid-2" style={{ gap: 10 }}>
                        <div className="field">
                          <label>{ui.regCatLbl}</label>
                          <select className="select" value={regForm.vehicle_category} onChange={(e) => setRegForm({ ...regForm, vehicle_category: e.target.value })}>
                            <option value="E_RICKSHAW">{ui.catRickshaw}</option>
                            <option value="TAXI_CAB">{ui.catTaxi}</option>
                          </select>
                        </div>
                        <div className="field">
                          <label>{ui.regNoLbl}</label>
                          <input className="input" required style={{ textTransform: 'uppercase' }} placeholder="UP32ER7788" value={regForm.registration_number} onChange={(e) => setRegForm({ ...regForm, registration_number: e.target.value.toUpperCase() })} />
                        </div>
                      </div>
                    )}
                    <div className="field">
                      <label>{ui.regCityLbl}</label>
                      <input className="input" required value={regForm.city} onChange={(e) => setRegForm({ ...regForm, city: e.target.value })} />
                    </div>
                    <div className="grid-2" style={{ gap: 10 }}>
                      <div className="field">
                        <label>{ui.regPassLbl}</label>
                        <PasswordField
                          placeholder={ui.regPassPh}
                          value={regForm.password}
                          onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                          showLabel={ui.showPass}
                          hideLabel={ui.hidePass}
                        />
                      </div>
                      <div className="field">
                        <label>{ui.regConfirmLbl}</label>
                        <PasswordField
                          placeholder={ui.regConfirmPh}
                          value={regConfirm}
                          onChange={(e) => setRegConfirm(e.target.value)}
                          showLabel={ui.showPass}
                          hideLabel={ui.hidePass}
                        />
                      </div>
                    </div>
                    <div className="field">
                      <label>{ui.regDriverPhotoLbl} {regForm.partner_type === 'DRIVER_RIDER_USER' ? '*' : ''}</label>
                      <input
                        className="input"
                        type="file"
                        accept="image/*"
                        required={regForm.partner_type === 'DRIVER_RIDER_USER'}
                        onChange={(e) => {
                          if (e.target.files?.[0]) {
                            setRegForm({ ...regForm, driver_photo: e.target.files[0] });
                          }
                        }}
                      />
                    </div>
                    {regForm.partner_type === 'DRIVER_RIDER_USER' && (
                      <div className="grid-2" style={{ gap: 10 }}>
                        <div className="field">
                          <label>{ui.regPhotoLbl} 1 *</label>
                          <input
                            className="input"
                            type="file"
                            accept="image/*"
                            required
                            onChange={(e) => {
                              if (e.target.files?.[0]) {
                                setRegForm({ ...regForm, vehicle_photo: e.target.files[0] });
                              }
                            }}
                          />
                        </div>
                        <div className="field">
                          <label>{ui.regPhotoLbl} 2 *</label>
                          <input
                            className="input"
                            type="file"
                            accept="image/*"
                            required
                            onChange={(e) => {
                              if (e.target.files?.[0]) {
                                setRegForm({ ...regForm, vehicle_photo_2: e.target.files[0] });
                              }
                            }}
                          />
                        </div>
                      </div>
                    )}
                    <button type="submit" className="btn btn-mauve" style={{ width: '100%', padding: 12, fontSize: 14 }} disabled={loading}>
                      {loading ? ui.submitting : ui.regSubmit}
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
      {activeRole === 'partner' && <PartnerInstallPopup isAuth lang={lang} />}
    </div>
  );
}
