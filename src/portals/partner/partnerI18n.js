const LANG_KEY = 'evijay_partner_lang_v2';

export function getSavedPartnerLang() {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    return saved === 'hi' ? 'hi' : 'en';
  } catch {
    return 'en';
  }
}

export function savePartnerLang(lang) {
  try {
    localStorage.setItem(LANG_KEY, lang === 'hi' ? 'hi' : 'en');
  } catch {
    /* ignore */
  }
}

export const CITIES = ['Lucknow', 'Kanpur', 'Delhi', 'Gurugram', 'Varanasi', 'Muzaffarnagar', 'Muzaffarpur', 'Samastipur'];

const CITY_MAP = {
  Lucknow: { hi: 'लखनऊ', en: 'Lucknow' },
  Kanpur: { hi: 'कानपुर', en: 'Kanpur' },
  Delhi: { hi: 'दिल्ली', en: 'Delhi' },
  Gurugram: { hi: 'गुरुग्राम', en: 'Gurugram' },
  Varanasi: { hi: 'वाराणसी', en: 'Varanasi' },
  Muzaffarnagar: { hi: 'मुज़फ़्फ़रनगर', en: 'Muzaffarnagar' },
  Muzaffarpur: { hi: 'मुज़फ़्फ़रपुर', en: 'Muzaffarpur' },
  Samastipur: { hi: 'समस्तीपुर', en: 'Samastipur' },
  'मुज़फ़्फ़रपुर': { hi: 'मुज़फ़्फ़रपुर', en: 'Muzaffarpur' },
  'समस्तीपुर': { hi: 'समस्तीपुर', en: 'Samastipur' }
};

export function getCityLabel(city, lang = 'hi') {
  const entry = CITY_MAP[city];
  if (entry) return entry[lang] || entry.hi;
  return city || (lang === 'en' ? 'Lucknow' : 'लखनऊ');
}

export function normalizeCondition(cond) {
  if (cond === 'NEW' || cond === 'नई') return 'NEW';
  return 'USED';
}

export function getConditionLabel(cond, lang = 'hi') {
  const key = normalizeCondition(cond);
  if (lang === 'en') return key === 'NEW' ? 'New' : 'Used';
  return key === 'NEW' ? 'नई' : 'पुरानी';
}

export const INITIAL_MARKETPLACE = [
  {
    id: 'MKT-1',
    listing_code: 'MKT-0001',
    brand_model: 'Mahindra Treo Yaari e-Rickshaw',
    vehicle_category: 'E_RICKSHAW',
    condition: 'NEW',
    year: '2026',
    km_driven: 0,
    price: 165000,
    battery_info: 'Lithium-Ion 48V 100Ah',
    range_km: '120 km / charge',
    ownership: 'Showroom New · All Papers Included',
    city: 'Muzaffarpur',
    operating_area: 'Motijheel / Zero Mile',
    seller_name: 'eVijay Partner Hub',
    seller_mobile: '+91-9876543210',
    description: 'Brand new Lithium-Ion high-mileage e-Rickshaw with 3-year battery warranty and ready RC/insurance.',
    metaHi: '2026 · जीरो किमी · लिथियम बैटरी',
    metaEn: '2026 · 0 km · Lithium Battery',
    color: '#1d4ed8',
    photos: ['/vehicles/erickshaw-blue-new.jpg']
  },
  {
    id: 'MKT-2',
    listing_code: 'MKT-0002',
    brand_model: 'Kinetic Safar Smart e-Rickshaw',
    vehicle_category: 'E_RICKSHAW',
    condition: 'USED',
    year: '2022',
    km_driven: 28000,
    price: 85000,
    battery_info: 'Lead Acid 4x135Ah',
    range_km: '85 km / charge',
    ownership: '1st Owner · RC & Permit Ready',
    city: 'Muzaffarpur',
    operating_area: 'Station Road',
    seller_name: 'Rakesh Kumar',
    seller_mobile: '+91-9876543210',
    description: 'Well-maintained single-owner e-Rickshaw in daily running condition, new tyres and strong chassis.',
    metaHi: '2022 · 28,000 किमी · सिंगल मालिक',
    metaEn: '2022 · 28,000 km · 1st Owner',
    color: '#dc2626',
    photos: ['/vehicles/erickshaw-red-used.jpg']
  },
  {
    id: 'MKT-3',
    listing_code: 'MKT-0003',
    brand_model: 'Yatri Super e-Rickshaw',
    vehicle_category: 'E_RICKSHAW',
    condition: 'NEW',
    year: '2026',
    km_driven: 0,
    price: 175000,
    battery_info: 'Lithium-Ion Fast Charge 48V',
    range_km: '120 km / charge',
    ownership: 'Brand New · Easy Finance Available',
    city: 'Samastipur',
    operating_area: 'Magardahi Ghat',
    seller_name: 'eVijay Partner Hub',
    seller_mobile: '+91-9876543210',
    description: 'High range 120 km e-Rickshaw ideal for city routes with digital meter and LED headlamp.',
    metaHi: '2026 · हाई रेंज 120 किमी · लिथियम',
    metaEn: '2026 · High Range 120 km · Lithium',
    color: '#15803d',
    photos: ['/vehicles/erickshaw-green-new.jpg']
  }
];

export function getServiceOptions(lang = 'hi') {
  const isEn = lang === 'en';
  return [
    { id: 'general', title: isEn ? 'Vehicle Service' : 'गाड़ी सर्विस', sub: isEn ? '(General / Full)' : '(जनरल / फुल)', bg: '#e8f5ec', accent: '#0f766e', icon: 'wrench' },
    { id: 'battery', title: isEn ? 'Battery' : 'बैटरी', sub: isEn ? 'Repair / Replace' : 'रिपेयर / बदलें', bg: '#e6f7ea', accent: '#15803d', icon: 'battery' },
    { id: 'tyre', title: isEn ? 'Tyre' : 'टायर', sub: isEn ? '(Puncture / New)' : '(पंचर / नया)', bg: '#f1f5f9', accent: '#334155', icon: 'wheel' },
    { id: 'brake', title: isEn ? 'Brake &' : 'ब्रेक &', sub: isEn ? 'Suspension' : 'सस्पेंशन', bg: '#fef2f2', accent: '#dc2626', icon: 'brake' },
    { id: 'charging', title: isEn ? 'Charging' : 'चार्जिंग', sub: isEn ? '(Station / Home)' : '(स्टेशन / घर पर)', bg: '#ecfdf5', accent: '#059669', icon: 'charge' },
    { id: 'insurance', title: isEn ? 'Insurance' : 'इंश्योरेंस', sub: isEn ? '(Vehicle Cover)' : '(बीमा)', bg: '#eff6ff', accent: '#16a34a', icon: 'shield' }
  ];
}

export function getHelpOptions(lang = 'hi') {
  const isEn = lang === 'en';
  return [
    { id: 'breakdown', label: isEn ? 'Vehicle Breakdown' : 'गाड़ी बंद हो गई', category: 'VEHICLE_MAINTENANCE', bg: '#fee2e2', iconColor: '#1d4ed8' },
    { id: 'puncture', label: isEn ? 'Tyre Puncture' : 'टायर पंचर', category: 'VEHICLE_MAINTENANCE', bg: '#f1f5f9', iconColor: '#0f172a' },
    { id: 'battery', label: isEn ? 'Battery Not Working' : 'बैटरी काम नहीं कर रही', category: 'VEHICLE_MAINTENANCE', bg: '#fef3c7', iconColor: '#d97706' },
    { id: 'other', label: isEn ? 'Other Issue' : 'अन्य समस्या', category: 'VEHICLE_MAINTENANCE', bg: '#e0f2fe', iconColor: '#0369a1' }
  ];
}

export function getCoverStatusLabel(status, lang = 'hi') {
  const map = {
    INSTALLED: { hi: 'लगा हुआ', en: 'Installed' },
    ACTIVE: { hi: 'सक्रिय', en: 'Active' },
    DAMAGED: { hi: 'क्षतिग्रस्त', en: 'Damaged' },
    REMOVED: { hi: 'हटाया गया', en: 'Removed' },
    PENDING: { hi: 'लंबित', en: 'Pending' },
    NONE: { hi: 'कोई नहीं', en: 'None' }
  };
  return map[status]?.[lang] || status || (lang === 'en' ? 'None' : 'कोई नहीं');
}

export function getAdSpaceLabel(space, lang = 'hi') {
  if (lang === 'en') return space;
  const map = {
    'Back Side': 'पीछे (Back Side)',
    'Left Side': 'बायाँ (Left Side)',
    'Right Side': 'दायाँ (Right Side)',
    'Middle Space': 'बीच (Middle Space)',
    'Roof / Luggage Carrier': 'छत / कैरियर',
    'Rear View Mirror': 'रियर व्यू मिरर'
  };
  return map[space] || space;
}

export function getTicketCategoryLabel(cat, lang = 'hi') {
  const map = {
    DAMAGED_COVER: { hi: 'विज्ञापन कवर क्षतिग्रस्त', en: 'Damaged Ad Cover' },
    REMOVED_COVER: { hi: 'कवर हट गया / खो गया', en: 'Cover Removed / Lost' },
    GPS_ISSUE: { hi: 'GPS / बैटरी समस्या', en: 'GPS / Battery Issue' },
    VEHICLE_MAINTENANCE: { hi: 'गाड़ी मरम्मत / सर्विस', en: 'Vehicle Breakdown / Service' },
    PAYMENT_QUERY: { hi: 'पेमेंट जानकारी', en: 'Payment Query' },
    AD_REQUEST: { hi: 'नया Ad आवेदन', en: 'New Ad Request' },
    OTHER: { hi: 'अन्य', en: 'Other' }
  };
  return map[cat]?.[lang] || cat;
}

export function getApprovalBadgeMeta(status, lang = 'hi') {
  const labels = {
    APPROVED: { hi: 'स्वीकृत', en: 'APPROVED' },
    ACTIVE: { hi: 'सक्रिय', en: 'ACTIVE' },
    PAID: { hi: 'भुगतान पूर्ण', en: 'PAID' },
    RUNNING: { hi: 'चल रहा है', en: 'RUNNING' },
    RESOLVED: { hi: 'सुलझाया गया', en: 'RESOLVED' },
    VERIFIED: { hi: 'सत्यापित', en: 'VERIFIED' },
    PENDING: { hi: 'लंबित', en: 'PENDING' },
    OPEN: { hi: 'खुला', en: 'OPEN' },
    IN_PROGRESS: { hi: 'प्रगति पर', en: 'IN PROGRESS' },
    PAUSED: { hi: 'रोका गया', en: 'PAUSED' },
    REJECTED: { hi: 'अस्वीकृत', en: 'REJECTED' },
    SUSPENDED: { hi: 'निलंबित', en: 'SUSPENDED' },
    STOPPED: { hi: 'बंद', en: 'STOPPED' },
    CLOSED: { hi: 'बंद', en: 'CLOSED' },
    NONE: { hi: 'कोई नहीं', en: 'NONE' }
  };
  const s = String(status || 'NONE');
  let cls = 'badge-slate';
  if (['APPROVED', 'ACTIVE', 'PAID', 'RUNNING', 'RESOLVED', 'VERIFIED'].includes(s)) cls = 'badge-green';
  else if (['PENDING', 'OPEN', 'IN_PROGRESS', 'PAUSED'].includes(s)) cls = 'badge-amber';
  else if (['REJECTED', 'SUSPENDED', 'STOPPED', 'CLOSED'].includes(s)) cls = 'badge-red';
  return { cls, label: labels[s]?.[lang] || s };
}

export function getAssignmentBadgeMeta(status, lang = 'hi') {
  const labels = {
    RUNNING: { hi: 'चल रहा है', en: 'RUNNING' },
    ACTIVE: { hi: 'सक्रिय', en: 'ACTIVE' },
    SCHEDULED: { hi: 'शेड्यूल्ड', en: 'SCHEDULED' },
    PAUSED: { hi: 'रोका गया', en: 'PAUSED' },
    COMPLETED: { hi: 'पूर्ण', en: 'COMPLETED' },
    STOPPED: { hi: 'बंद', en: 'STOPPED' },
    EXPIRED: { hi: 'समाप्त', en: 'EXPIRED' }
  };
  const s = String(status || 'STOPPED');
  let cls = 'badge-red';
  if (s === 'RUNNING' || s === 'ACTIVE') cls = 'badge-green';
  else if (s === 'PAUSED' || s === 'SCHEDULED') cls = 'badge-amber';
  else if (s === 'COMPLETED') cls = 'badge-blue';
  return { cls, label: labels[s]?.[lang] || s };
}

export function getGpsBadgeMeta(freshness, showTime = true, lang = 'hi') {
  const state = freshness?.state || 'UNAVAILABLE';
  let cls = 'badge-red';
  let dot = '#dc2626';
  let label = lang === 'en' ? 'GPS Unavailable' : 'GPS उपलब्ध नहीं';
  if (state === 'ONLINE') {
    cls = 'badge-green';
    dot = '#16a34a';
    label = lang === 'en' ? 'GPS Online' : 'GPS ऑनलाइन';
  } else if (state === 'STALE') {
    cls = 'badge-amber';
    dot = '#d97706';
    label = lang === 'en' ? 'GPS Stale' : 'GPS धीमा';
  }
  const timePart = showTime && freshness?.last_active_text && state !== 'UNAVAILABLE'
    ? ` (${freshness.last_active_text})`
    : '';
  return { cls, dot, text: `${label}${timePart}` };
}

export function getPartnerStrings(lang = 'hi') {
  if (lang === 'en') {
    return {
      // Auth
      appTitle: 'eVijay Partner App',
      appSub: '',
      allPortals: 'All Portals',
      partnerLogin: 'Login',
      newRegister: 'Registration',
      mobilePassword: 'Mobile + Password',
      mobileOtp: 'Mobile + OTP',
      registeredMobile: 'Registered Mobile Number',
      enterMobilePh: 'Enter registered mobile',
      passwordLbl: 'Password',
      enterPasswordPh: 'Enter password',
      sendOtp: 'Send OTP',
      demoOtpLbl: 'Demo OTP:',
      otpLbl: '6-Digit OTP',
      enterOtpPh: 'Enter 6-digit OTP',
      loginBtn: 'Login',
      orDivider: 'or',
      googleLoginBtn: 'Continue with Google',
      googleSigningIn: 'Signing in with Google...',
      authPerk1: 'Daily Fixed Pay',
      authPerk2: 'Direct Bank / UPI',
      authPerk3: '24x7 Support',
      noVehicleLbl: 'No vehicle linked yet',
      regNameLbl: 'Driver / Owner Full Name *',
      regNamePh: 'Enter full name',
      regMobileLbl: 'Mobile Number *',
      regMobilePh: '10-digit mobile number',
      regCategoryLbl: 'Vehicle Category *',
      catRickshaw: 'E-Rickshaw',
      catTaxi: 'Taxi / Cab',
      regNumberLbl: 'Vehicle Registration No *',
      regNumberPh: 'e.g. UP32ER7788',
      regCityLbl: 'City *',
      regCityPh: 'City name',
      regZoneLbl: 'Operating Area (Route)',
      regZonePh: 'e.g. Charbagh / Hazratganj',
      regUpiLbl: 'UPI ID (Secured)',
      regUpiPh: 'e.g. driver@upi',
      regPhotoLbl: 'Vehicle Photo',
      regDriverPhotoLbl: 'Driver / Profile Photo',
      regPassCreateLbl: 'Create Password *',
      regPassCreatePh: 'Create login password',
      gpsConsentText: 'I consent to eVijay live background GPS tracking during active vehicle ad campaigns.',
      submitApprovalBtn: 'Submit for Admin Approval',
      otpSentMsg: (m) => `OTP sent to ${m}`,
      registeredMsg: (p, v) => `Registered ${p} (${v})! Account is PENDING admin approval.`,

      // Header & Page Titles
      tagline: 'With every e-Rickshaw',
      pageTitles: {
        ads: 'Advertisements (Ad)',
        help: 'Instant Help',
        services: 'Services',
        buysell: 'Store',
        buy: 'Buy Vehicle',
        sell: 'Sell Vehicle',
        vehicle: 'My Vehicle & Live GPS',
        bookings: 'Service',
        favorites: 'My Favorites',
        settings: 'Settings'
      },

      // Pending Banner & Home
      pendingTitle: 'Account Pending Admin Approval:',
      pendingDesc: 'Your advertisements will start once admin approves your profile.',
      heroHeading: 'Display Ads & Earn Extra Income',
      heroRunning: (b) => `Running Campaign: ${b}`,
      heroSub: 'Daily fixed earnings directly to your Bank / UPI',
      viewMyAd: 'View My Ad >',
      applyNow: 'Apply Now >',
      tileHelpTop: 'Instant Help',
      tileHelpSub: '',
      tileServices: 'Vehicle Service',
      tileAdEarnings: 'Ad Earnings',
      tileBuySell: 'Store',
      thisMonthEarning: 'This Month Earnings',
      availShort: 'Available',
      myVehicleTitle: 'My Vehicle',
      gpsControls: 'GPS Controls →',
      pendingText: 'Pending',
      adCoverLbl: 'Ad Cover',
      currentAdStatus: 'Current Ad Status',
      statusRunning: 'RUNNING',
      statusNoAd: 'NO ACTIVE AD',
      dayUnit: 'day',
      daysLeftShort: (d) => `${d} days left`,
      noActiveAdHome: 'No active advertisement on your vehicle right now.',

      // Ads & Wallet
      subTabEarnings: 'My Earnings',
      subTabCampaigns: 'Campaigns',
      subTabRequests: 'Requests',
      availableWallet: 'Available Wallet',
      currentAdOnVehicle: 'Current Ad on My Vehicle',
      daysRemainingRate: (d, rate) => `${d} days left (${rate}/day)`,
      completedDaysLbl: 'Completed Days:',
      daysWord: 'days',
      totalEarnedLbl: 'Earned:',
      noActiveAdTitle: 'No Active Advertisement',
      openReqDesc: 'Your new ad request has been received. Admin will assign a campaign soon.',
      noReqDesc: 'There is no active campaign running on your vehicle. Tap below to apply.',
      pastAvailableAds: 'Available & Previous Ad Campaigns',
      banner1Sub: 'E-Rickshaw Full Wrap',
      banner1Title: 'Local Brand Campaign',
      banner1Badge: 'Up to ₹ 4,000 / month',
      banner2Sub: 'Taxi / Cab & Side Panel',
      banner2Title: 'Metro City Campaign',
      banner2Badge: '₹ 2,500+ / month',
      previousAdsCount: (n) => `Previous Ads (${n})`,
      adRunningBtn: 'Ad is Currently Running',
      reqReceivedBtn: (c) => `Request Received (${c})`,
      applyAdBtn: '+ Apply for Ad',
      totalEarningsLbl: 'Total Earnings',
      completedDaysSub: 'Completed days',
      availableBalanceLbl: 'Available Balance',
      readyWithdrawSub: 'Ready to withdraw',
      withdrawnAmountLbl: 'Withdrawn Amount',
      pendingWithdrawalLbl: 'Pending Withdrawal',
      futureEarningLbl: 'Future Earning',
      notWithdrawableSub: 'Not withdrawable yet',
      activeAdsDaysLbl: 'Active Ads & Days',
      activeCountTxt: (n) => `${n} Active`,
      daysProgressSub: (d, r) => `${d}d done · ${r}d left`,
      withdrawTitle: 'Withdraw to Bank / UPI',
      accountLbl: 'Account:',
      defaultAccount: 'Registered Account',
      maxLbl: 'Max:',
      amountLbl: 'Amount (₹)',
      enterAmountPh: 'Enter amount',
      methodLbl: 'Payment Method',
      bankAccountOpt: 'Bank Account',
      submittingBtn: 'Submitting...',
      requestWithdrawBtn: 'Request Withdrawal',
      adWiseTitle: (n) => `Ad-Wise Earnings (${n})`,
      doneShort: 'Done:',
      earnedShort: 'Earned:',
      withdrawHistoryTitle: (n) => `Withdrawal History (${n})`,
      noWithdrawalsYet: 'No withdrawal requests yet.',
      txnIdLbl: 'Txn ID:',
      rejectedLbl: 'Rejected:',
      adRequestsTitle: 'Ad Requests',
      newRequestBtn: '+ Send New Request',
      noAdRequestsYet: 'No ad requests yet. Tap the button above to apply.',

      // Help / SOS
      callNow: 'Call Now',
      helpQuestion: 'What kind of help do you need?',
      supportTicketTitle: 'Submit Support Ticket',
      issueReasonLbl: 'Issue Reason',
      optDamagedCover: 'Damaged Ad Cover',
      optRemovedCover: 'Cover Removed / Lost',
      optGpsIssue: 'GPS / Battery Issue',
      optMaintenance: 'Vehicle Breakdown / Service',
      optPayment: 'Payment Query',
      optOther: 'Other Issue',
      issueSummaryLbl: 'Issue Summary *',
      issueSummaryPh: 'Describe the issue...',
      sendHelpBtn: 'Send Help Request',
      nearbyServiceBtn: '📍 View Nearby Service Partners ›',

      // Services
      selectedBadge: 'Selected',
      notesLbl: 'Additional Notes / Time (Optional)',
      notesPh: 'e.g. Need service tomorrow at 10 AM',
      bookServiceBtn: (n) => `📅 Book Service (${n})`,
      selectOneServiceErr: 'Please select at least one service.',
      serviceSubject: (city, names) => `Service Booking (${city}): ${names}`,
      serviceDesc: (city) => `Booked via Partner App services screen for ${city}`,

      // Store
      marketHubTitle: 'e-Rickshaw & Cab Marketplace',
      marketHubSub: 'Direct buying and selling of new & used vehicles',
      buyCardTitle: 'Buy Vehicle',
      buyCardSub: 'Browse new / used e-Rickshaws',
      sellCardTitle: 'Sell Vehicle',
      sellCardSub: 'Sell your vehicle here',
      sellTopBtn: '+ Sell Vehicle',
      vehiclesForSaleHeading: (n) => `Vehicles for Sale (${n})`,
      noListingsMatch: 'No vehicles match your search or filter.',
      viewFullDetailsBtn: 'Full Details ›',
      closeBtn: 'Close',
      specBrandModel: 'Model / Brand',
      specCategory: 'Category',
      specCondition: 'Condition',
      specYear: 'Purchase Year',
      specKmDriven: 'KM Driven',
      specBattery: 'Battery Type',
      specRange: 'Range / Mileage',
      specOwnership: 'Ownership / Papers',
      specLocation: 'City & Area',
      specSeller: 'Seller Name',
      specMobile: 'Contact No',
      specPostedOn: 'Posted On',
      specDescription: 'Full Description',
      callSellerBtn: '📞 Call Seller',
      markSoldBtn: 'Mark as Sold',
      listingSoldMsg: 'Listing marked as sold.',
      brandModelLbl: 'Vehicle Brand / Model *',
      brandModelPh: 'e.g. Mahindra Treo / Kinetic Safar',
      batteryInfoLbl: 'Battery Details',
      batteryInfoPh: 'e.g. Lithium 48V / Lead Acid 4 Battery',
      rangeKmLbl: 'Range Per Charge',
      rangeKmPh: 'e.g. 110 km',
      ownershipLbl: 'Ownership & Papers',
      ownershipPh: 'e.g. 1st Owner · RC Ready',
      operatingAreaLbl: 'Local Area / Stand',
      operatingAreaPh: 'e.g. Charbagh / Station Road',
      sellerMobileLbl: 'Contact Mobile *',
      publishingBtn: 'Publishing...',
      trust1: 'Safe Deal',
      trust2: 'More Buyers',
      trust3: 'Easy Process',
      searchMarketPh: 'Search city, model or battery...',
      filterAll: 'All',
      filterNew: 'New',
      filterUsed: 'Used',
      sendBuyInquiryBtn: 'Send Buy Inquiry',
      buyInquirySubject: (city, item) => item ? `Buy Inquiry (${city}): ${item}` : `Buy Inquiry (${city})`,
      buyInquiryDesc: (flt) => `Interested in purchasing vehicle (${flt}) via Partner App.`,
      addPhotoTitle: 'Add Vehicle Photos',
      addPhotoSub: '(Up to 5 photos · Tap to upload)',
      conditionLbl: 'Vehicle Condition',
      yearLbl: 'Purchase Year *',
      kmLbl: 'Kilometers Driven? (km)',
      kmPh: 'e.g. 18000',
      priceLbl: 'Your Price (₹) *',
      pricePh: 'e.g. 95000',
      detailsLbl: 'Vehicle Details (Model, Battery, Condition etc.)',
      detailsPh: 'Write details...',
      publishBtn: '↑ Publish Listing',
      invalidPriceErr: 'Please enter a valid price.',
      listingPublishedMsg: 'Your vehicle listing has been published!',

      // Vehicle & GPS
      gpsBatteryNote: 'Keep phone location (GPS) ON and disable battery saver for uninterrupted live tracking.',
      locationConsentLbl: 'Location Consent Active',
      secLive: 'Every 1s (Live)',
      secEvery: (s) => `Every ${s}s`,
      gpsRealActive: 'LIVE MOBILE GPS ACTIVE',
      gpsSimActive: 'LIVE ROUTE TEST ACTIVE',
      secIntervalTxt: (s) => `Every ${s}s`,
      coordsLbl: 'Location:',
      speedLbl: 'Speed:',
      kmhUnit: 'km/h',
      savedPtsLbl: 'Saved pts:',
      stopRealGps: 'Stop Mobile GPS',
      startRealGps: 'Start Mobile GPS',
      stopAutoTest: 'Stop Route Test',
      startAutoTest: 'Run Route Test',
      pingSimBtn: 'Send Test Ping',
      pingDevBtn: 'Send Device Location',
      offlineOn: 'Offline Mode: ON',
      offlineOff: 'Simulate Offline',
      syncQueuedBtn: (n) => `Upload ${n} Queued`,
      geoUnsupportedErr: 'Geolocation GPS is not supported on this device or browser.',

      // Bookings / Favorites / Settings
      myBookingsTitle: (n) => `My Bookings & Tickets (${n})`,
      noBookingsMsg: 'No bookings or tickets found.',
      updateLbl: 'Update:',
      myFavTitle: (n) => `My Favorites (${n})`,
      noFavsMsg: 'No saved vehicles yet. Tap ♥ on the Buy page to save.',
      removeBtn: 'Remove',
      settingsTitle: 'Settings & Profile',
      uploadPhotoBtn: 'Upload / Change Photo',
      uploadingPhotoBtn: 'Uploading...',
      photoUpdatedMsg: 'Profile photo updated successfully!',
      driverNameLbl: 'Driver Name:',
      mobileLbl: 'Mobile:',
      payoutAccLbl: 'Payout Account:',
      cityLbl: 'City:',
      switchPortalBtn: 'Switch Portal',
      logoutBtn: 'Logout',

      // Bottom Nav & Drawer
      navHome: 'Home',
      navAd: 'Ad',
      navHelp: 'Help',
      navServices: 'Services',
      navBuySell: 'Store',
      drawerVehicle: 'My Vehicle',
      drawerEarnings: 'My Earnings (Ad)',
      drawerBookings: 'Service',
      drawerFavs: 'My Favorites',
      drawerLang: 'Language: English',
      drawerLangSwitchBadge: 'हिंदी',
      drawerSettings: 'Settings',
      drawerHelp: 'Help / Support',
      drawerLogout: 'Logout',

      // Runtime Toasts / Feedback
      mobileGpsErr: (m) => `Mobile GPS error: ${m}`,
      adReqOk: 'New ad request submitted successfully!',
      browserLocErr: 'Browser location unavailable; use Test Ping instead.',
      offlineQueuedMsg: 'Offline mode: GPS coordinate queued locally.',
      gpsUploadedMsg: (n) => `Uploaded ${n} GPS location point(s)!`,
      gpsSyncedMsg: (n) => `Successfully uploaded ${n} queued GPS point(s)!`,
      consentOnMsg: 'GPS location sharing enabled',
      consentOffMsg: 'GPS location sharing paused',
      intervalSetMsg: (s) => `GPS update interval set to ${s}s`,
      ticketCreatedMsg: (c) => `Request submitted (${c})`,
      invalidWithdrawErr: 'Enter a valid withdrawal amount greater than ₹0.',
      withdrawSubmittedMsg: (c, a) => `Withdrawal request ${c} submitted for ${a}.`,
      langSwitchedMsg: 'Language switched to English',
      pwaTitle: 'Install eVijay App',
      pwaInstallBtn: 'Install',
      pwaInstalledMsg: 'eVijay App installed!',
      pwaIosGuide: 'Tap Share (⎙) at the bottom and choose "Add to Home Screen".',
      pwaBrowserGuide: 'Open browser menu (⋮) and tap "Install app" / "Add to Home Screen".'
    };
  }

  // HINDI ('hi')
  return {
    appTitle: 'eVijay पार्टनर ऐप',
    appSub: 'हर e-Rickshaw के साथ • ड्राइवर और मालिक ऐप',
    allPortals: 'सभी पोर्टल',
    partnerLogin: 'पार्टनर लॉगिन',
    newRegister: 'नया रजिस्ट्रेशन',
    mobilePassword: 'मोबाइल + पासवर्ड',
    mobileOtp: 'मोबाइल + OTP',
    registeredMobile: 'पंजीकृत मोबाइल नंबर',
    enterMobilePh: 'पंजीकृत मोबाइल नंबर दर्ज करें',
    passwordLbl: 'पासवर्ड',
    enterPasswordPh: 'पासवर्ड दर्ज करें',
    sendOtp: 'OTP भेजें',
    demoOtpLbl: 'डेमो OTP:',
    otpLbl: '6 अंकों का OTP',
    enterOtpPh: '6 अंकों का OTP दर्ज करें',
    loginBtn: 'eVijay पार्टनर में लॉगिन करें',
    orDivider: 'या',
    googleLoginBtn: 'Google से लॉगिन करें',
    googleSigningIn: 'Google से लॉगिन हो रहा है...',
    authPerk1: 'रोज़ाना फिक्स कमाई',
    authPerk2: 'सीधे बैंक / UPI',
    authPerk3: '24x7 सहायता',
    noVehicleLbl: 'अभी कोई गाड़ी लिंक नहीं है',
    regNameLbl: 'ड्राइवर / गाड़ी मालिक का पूरा नाम *',
    regNamePh: 'पूरा नाम लिखें',
    regMobileLbl: 'मोबाइल नंबर *',
    regMobilePh: '10 अंकों का मोबाइल नंबर',
    regCategoryLbl: 'गाड़ी की श्रेणी *',
    catRickshaw: 'E-Rickshaw (ई-रिक्शा)',
    catTaxi: 'Taxi / Cab (टैक्सी / कैब)',
    regNumberLbl: 'गाड़ी रजिस्ट्रेशन नंबर *',
    regNumberPh: 'उदा. UP32ER7788',
    regCityLbl: 'शहर *',
    regCityPh: 'शहर का नाम',
    regZoneLbl: 'चलने का क्षेत्र (रूट)',
    regZonePh: 'उदा. चारबाग / हज़रतगंज',
    regUpiLbl: 'UPI आईडी (सुरक्षित)',
    regUpiPh: 'उदा. driver@upi',
    regPhotoLbl: 'गाड़ी की फोटो',
    regDriverPhotoLbl: 'ड्राइवर / प्रोफ़ाइल फोटो',
    regPassCreateLbl: 'पासवर्ड बनाएं *',
    regPassCreatePh: 'लॉगिन पासवर्ड दर्ज करें',
    gpsConsentText: 'मैं सक्रिय विज्ञापन अभियान के दौरान eVijay द्वारा गाड़ी की लाइव GPS लोकेशन साझा करने की सहमति देता हूँ।',
    submitApprovalBtn: 'एडमिन स्वीकृति के लिए सबमिट करें',
    otpSentMsg: (m) => `${m} पर OTP भेजा गया है`,
    registeredMsg: (p, v) => `पंजीकरण सफल (${p} · ${v})! खाता एडमिन स्वीकृति के लिए लंबित है।`,

    tagline: 'हर e-Rickshaw के साथ',
    pageTitles: {
      ads: 'विज्ञापन (Ad)',
      help: 'तुरंत मदद',
      services: 'सर्विसेज',
      buysell: 'खरीदें / बेचें',
      buy: 'गाड़ी खरीदें',
      sell: 'गाड़ी बेचें',
      vehicle: 'मेरी गाड़ी व लाइव GPS',
      bookings: 'सर्विस',
      favorites: 'मेरी पसंद',
      settings: 'सेटिंग'
    },

    pendingTitle: 'खाता एडमिन स्वीकृति के लिए लंबित है:',
    pendingDesc: 'एडमिन द्वारा स्वीकृति मिलने के बाद आपका विज्ञापन शुरू हो जाएगा।',
    heroHeading: 'विज्ञापन लगाएँ और अतिरिक्त कमाई करें',
    heroRunning: (b) => `चल रहा अभियान: ${b}`,
    heroSub: 'हर दिन फिक्स्ड कमाई सीधे आपके बैंक/UPI में',
    viewMyAd: 'मेरा Ad देखें >',
    applyNow: 'अभी आवेदन करें >',
    tileHelpTop: 'तुरंत मदद',
    tileHelpSub: '',
    tileServices: 'गाड़ी सर्विस',
    tileAdEarnings: 'Ad से कमाई',
    tileBuySell: 'खरीदें / बेचें',
    thisMonthEarning: 'इस महीने की कमाई',
    availShort: 'उपलब्ध शेष',
    myVehicleTitle: 'मेरी गाड़ी',
    gpsControls: 'GPS कंट्रोल →',
    pendingText: 'लंबित',
    adCoverLbl: 'विज्ञापन कवर',
    currentAdStatus: 'वर्तमान विज्ञापन स्थिति',
    statusRunning: 'चल रहा है',
    statusNoAd: 'कोई सक्रिय Ad नहीं',
    dayUnit: 'दिन',
    daysLeftShort: (d) => `${d} दिन बाकी`,
    noActiveAdHome: 'अभी गाड़ी पर कोई सक्रिय विज्ञापन नहीं है।',

    subTabEarnings: 'मेरी कमाई',
    subTabCampaigns: 'अभियान',
    subTabRequests: 'आवेदन',
    availableWallet: 'उपलब्ध वॉलेट',
    currentAdOnVehicle: 'मेरी गाड़ी पर वर्तमान Ad',
    daysRemainingRate: (d, rate) => `${d} दिन बाकी (${rate}/दिन)`,
    completedDaysLbl: 'पूर्ण दिन:',
    daysWord: 'दिन',
    totalEarnedLbl: 'कुल कमाई:',
    noActiveAdTitle: 'कोई विज्ञापन सक्रिय नहीं है',
    openReqDesc: 'आपका नया Ad आवेदन प्राप्त हो गया है। एडमिन जल्द विज्ञापन असाइन करेंगे।',
    noReqDesc: 'आपकी गाड़ी पर अभी कोई विज्ञापन नहीं चल रहा है। नीचे दिए बटन से आवेदन करें।',
    pastAvailableAds: 'पिछले / उपलब्ध विज्ञापन अभियान',
    banner1Sub: 'ई-रिक्शा फुल रैप',
    banner1Title: 'लोकल ब्रांड अभियान',
    banner1Badge: '₹ 4,000 / माह तक',
    banner2Sub: 'टैक्सी / कैब व साइड पैनल',
    banner2Title: 'मेट्रो सिटी अभियान',
    banner2Badge: '₹ 2,500+ / माह',
    previousAdsCount: (n) => `पिछले विज्ञापन (${n})`,
    adRunningBtn: 'Ad अभी चल रहा है',
    reqReceivedBtn: (c) => `आवेदन प्राप्त हुआ (${c})`,
    applyAdBtn: '+ Ad के लिए आवेदन करें',
    totalEarningsLbl: 'कुल कमाई',
    completedDaysSub: 'पूर्ण दिनों की कमाई',
    availableBalanceLbl: 'उपलब्ध बैलेंस',
    readyWithdrawSub: 'निकासी के लिए तैयार',
    withdrawnAmountLbl: 'निकाली गई राशि',
    pendingWithdrawalLbl: 'लंबित निकासी',
    futureEarningLbl: 'आगामी कमाई',
    notWithdrawableSub: 'अभी निकासी योग्य नहीं',
    activeAdsDaysLbl: 'सक्रिय विज्ञापन व दिन',
    activeCountTxt: (n) => `${n} सक्रिय`,
    daysProgressSub: (d, r) => `${d} दिन पूर्ण · ${r} दिन बाकी`,
    withdrawTitle: 'बैंक / UPI में पैसे निकालें',
    accountLbl: 'खाता:',
    defaultAccount: 'रजिस्टर्ड खाता',
    maxLbl: 'अधिकतम:',
    amountLbl: 'राशि (₹)',
    enterAmountPh: 'राशि दर्ज करें',
    methodLbl: 'भुगतान माध्यम',
    bankAccountOpt: 'बैंक खाता',
    submittingBtn: 'सबमिट हो रहा है...',
    requestWithdrawBtn: 'निकासी का अनुरोध भेजें',
    adWiseTitle: (n) => `विज्ञापन-वार कमाई (${n})`,
    doneShort: 'पूर्ण:',
    earnedShort: 'कमाई:',
    withdrawHistoryTitle: (n) => `निकासी इतिहास (${n})`,
    noWithdrawalsYet: 'अभी तक कोई निकासी अनुरोध नहीं किया गया है।',
    txnIdLbl: 'लेन-देन आईडी:',
    rejectedLbl: 'अस्वीकृत कारण:',
    adRequestsTitle: 'Ad आवेदन',
    newRequestBtn: '+ नया आवेदन भेजें',
    noAdRequestsYet: 'अभी कोई Ad आवेदन नहीं है। ऊपर बटन दबाकर आवेदन करें।',

    callNow: 'अभी कॉल करें',
    helpQuestion: 'आपको किस तरह की मदद चाहिए?',
    supportTicketTitle: 'सपोर्ट टिकट भेजें',
    issueReasonLbl: 'समस्या का प्रकार',
    optDamagedCover: 'विज्ञापन कवर क्षतिग्रस्त है',
    optRemovedCover: 'कवर हट गया / खो गया',
    optGpsIssue: 'GPS / बैटरी समस्या',
    optMaintenance: 'गाड़ी बंद / सर्विस',
    optPayment: 'पेमेंट की जानकारी',
    optOther: 'अन्य समस्या',
    issueSummaryLbl: 'समस्या का संक्षिप्त विवरण *',
    issueSummaryPh: 'समस्या लिखें...',
    sendHelpBtn: 'मदद अनुरोध भेजें',
    nearbyServiceBtn: '📍 नज़दीकी सर्विस पार्टनर देखें ›',

    selectedBadge: 'चुना गया',
    notesLbl: 'अतिरिक्त जानकारी / समय (वैकल्पिक)',
    notesPh: 'जैसे: कल सुबह 10 बजे सर्विस चाहिए',
    bookServiceBtn: (n) => `📅 सर्विस बुक करें (${n})`,
    selectOneServiceErr: 'कृपया कम से कम एक सर्विस चुनें।',
    serviceSubject: (city, names) => `सर्विस बुकिंग (${city}): ${names}`,
    serviceDesc: (city) => `पार्टनर ऐप से सर्विस बुकिंग (${city})`,

    marketHubTitle: 'e-Rickshaw & Cab बाज़ार',
    marketHubSub: 'नई और पुरानी गाड़ियों की सीधी खरीद-बिक्री',
    buyCardTitle: 'गाड़ी खरीदें',
    buyCardSub: 'नई / पुरानी e-Rickshaw देखें',
    sellCardTitle: 'गाड़ी बेचें',
    sellCardSub: 'अपनी गाड़ी यहाँ बेचें',
    sellTopBtn: '+ गाड़ी बेचें',
    vehiclesForSaleHeading: (n) => `बिक्री के लिए उपलब्ध गाड़ियाँ (${n})`,
    noListingsMatch: 'आपकी खोज के अनुसार कोई गाड़ी नहीं मिली।',
    viewFullDetailsBtn: 'पूरी जानकारी देखें ›',
    closeBtn: 'बंद करें',
    specBrandModel: 'मॉडल / ब्रांड',
    specCategory: 'श्रेणी',
    specCondition: 'स्थिति',
    specYear: 'खरीद वर्ष',
    specKmDriven: 'चली दूरी (किमी)',
    specBattery: 'बैटरी विवरण',
    specRange: 'रेंज / माइलेज',
    specOwnership: 'मालिकाना व कागज़ात',
    specLocation: 'शहर व क्षेत्र',
    specSeller: 'विक्रेता का नाम',
    specMobile: 'संपर्क नंबर',
    specPostedOn: 'अपलोड तिथि',
    specDescription: 'पूरा विवरण',
    callSellerBtn: '📞 विक्रेता को कॉल करें',
    markSoldBtn: 'बिक गई चिह्नित करें',
    listingSoldMsg: 'लिस्टिंग को बिक गई के रूप में अपडेट किया गया।',
    brandModelLbl: 'गाड़ी का ब्रांड / मॉडल *',
    brandModelPh: 'उदा. Mahindra Treo / Kinetic Safar',
    batteryInfoLbl: 'बैटरी जानकारी',
    batteryInfoPh: 'उदा. लिथियम 48V / 4 बैटरी लेड-एसिड',
    rangeKmLbl: 'एक चार्ज में रेंज',
    rangeKmPh: 'उदा. 110 किमी',
    ownershipLbl: 'मालिकाना व कागज़ात',
    ownershipPh: 'उदा. पहला मालिक · RC व बीमा तैयार',
    operatingAreaLbl: 'एरिया / स्टैंड',
    operatingAreaPh: 'उदा. चारबाग / स्टेशन रोड',
    sellerMobileLbl: 'संपर्क मोबाइल नंबर *',
    publishingBtn: 'अपलोड हो रहा है...',
    trust1: 'सुरक्षित लेन-देन',
    trust2: 'ज़्यादा खरीदार',
    trust3: 'आसान प्रक्रिया',
    searchMarketPh: 'शहर, मॉडल या बैटरी खोजें...',
    filterAll: 'सभी',
    filterNew: 'नई',
    filterUsed: 'पुरानी',
    sendBuyInquiryBtn: 'खरीदने का अनुरोध भेजें',
    buyInquirySubject: (city, item) => item ? `गाड़ी खरीदने का अनुरोध (${city}): ${item}` : `गाड़ी खरीदने का अनुरोध (${city})`,
    buyInquiryDesc: (flt) => `पार्टनर ऐप से गाड़ी खरीद पूछताछ (${flt})`,
    addPhotoTitle: 'अपनी गाड़ी की फोटो जोड़ें',
    addPhotoSub: '(अधिकतम 5 फोटो · अपलोड करने के लिए दबाएं)',
    conditionLbl: 'गाड़ी की स्थिति',
    yearLbl: 'खरीद वर्ष *',
    kmLbl: 'कितने किलोमीटर चली? (किमी)',
    kmPh: 'उदा. 18000',
    priceLbl: 'आपकी कीमत (₹) *',
    pricePh: 'उदा. 95000',
    detailsLbl: 'गाड़ी की जानकारी (मॉडल, बैटरी, कंडीशन आदि)',
    detailsPh: 'विवरण लिखें...',
    publishBtn: '↑ लिस्टिंग प्रकाशित करें',
    invalidPriceErr: 'कृपया सही कीमत दर्ज करें।',
    listingPublishedMsg: 'आपकी गाड़ी की लिस्टिंग प्रकाशित हो गई!',

    gpsBatteryNote: 'लगातार लाइव ट्रैकिंग के लिए फोन की लोकेशन (GPS) ऑन रखें और ऐप के लिए बैटरी सेवर बंद रखें।',
    locationConsentLbl: 'लोकेशन सहमति सक्रिय है',
    secLive: 'हर 1 सेकंड (लाइव)',
    secEvery: (s) => `हर ${s} सेकंड`,
    gpsRealActive: 'लाइव मोबाइल GPS चालू है',
    gpsSimActive: 'लाइव रूट टेस्टिंग चालू है',
    secIntervalTxt: (s) => `हर ${s} सेकंड`,
    coordsLbl: 'लोकेशन:',
    speedLbl: 'गति:',
    kmhUnit: 'किमी/घंटा',
    savedPtsLbl: 'सेव पॉइंट:',
    stopRealGps: 'लाइव मोबाइल GPS बंद करें',
    startRealGps: 'लाइव मोबाइल GPS चालू करें',
    stopAutoTest: 'ऑटो-टेस्ट बंद करें',
    startAutoTest: 'रूट टेस्ट चलाएं',
    pingSimBtn: 'टेस्ट पिंग भेजें',
    pingDevBtn: 'डिवाइस लोकेशन भेजें',
    offlineOn: 'ऑफलाइन मोड: चालू',
    offlineOff: 'ऑफलाइन जांचें',
    syncQueuedBtn: (n) => `${n} सेव पॉइंट अपलोड करें`,
    geoUnsupportedErr: 'इस डिवाइस या ब्राउज़र में GPS लोकेशन उपलब्ध नहीं है।',

    myBookingsTitle: (n) => `मेरी बुकिंग और टिकट (${n})`,
    noBookingsMsg: 'कोई बुकिंग या टिकट नहीं है।',
    updateLbl: 'अपडेट:',
    myFavTitle: (n) => `मेरी पसंद (${n})`,
    noFavsMsg: 'आपने अभी कोई गाड़ी पसंद नहीं की है। खरीदें पेज पर ♥ दबाकर सेव करें।',
    removeBtn: 'हटाएं',
    settingsTitle: 'सेटिंग व प्रोफ़ाइल',
    uploadPhotoBtn: 'फोटो अपडेट करें',
    uploadingPhotoBtn: 'अपलोड हो रहा है...',
    photoUpdatedMsg: 'प्रोफ़ाइल फोटो अपडेट हो गई!',
    driverNameLbl: 'ड्राइवर नाम:',
    mobileLbl: 'मोबाइल नंबर:',
    payoutAccLbl: 'भुगतान खाता:',
    cityLbl: 'शहर:',
    switchPortalBtn: 'अन्य पोर्टल खोलें',
    logoutBtn: 'लॉगआउट',

    navHome: 'होम',
    navAd: 'Ad',
    navHelp: 'मदद',
    navServices: 'सर्विसेज',
    navBuySell: 'खरीदें/बेचें',
    drawerVehicle: 'मेरी गाड़ी',
    drawerEarnings: 'मेरी कमाई (Ad)',
    drawerBookings: 'सर्विस',
    drawerFavs: 'मेरी पसंद',
    drawerLang: 'भाषा: हिंदी',
    drawerLangSwitchBadge: 'English',
    drawerSettings: 'सेटिंग',
    drawerHelp: 'मदद / समर्थन',
    drawerLogout: 'लॉगआउट',

    mobileGpsErr: (m) => `मोबाइल GPS त्रुटि: ${m}`,
    adReqOk: 'नया विज्ञापन आवेदन सफलतापूर्वक सबमिट हो गया!',
    browserLocErr: 'ब्राउज़र लोकेशन उपलब्ध नहीं है; कृपया सिमुलेटेड GPS टेस्ट का उपयोग करें।',
    offlineQueuedMsg: 'ऑफलाइन मोड: GPS लोकेशन लोकल कतार में सेव की गई।',
    gpsUploadedMsg: (n) => `${n} GPS लोकेशन अपडेट हो गई!`,
    gpsSyncedMsg: (n) => `कतार में सेव ${n} GPS पॉइंट सफलतापूर्वक अपलोड हो गए!`,
    consentOnMsg: 'GPS लोकेशन शेयरिंग चालू कर दी गई है',
    consentOffMsg: 'GPS लोकेशन शेयरिंग रोक दी गई है',
    intervalSetMsg: (s) => `GPS अपडेट समय अंतराल ${s} सेकंड सेट किया गया`,
    ticketCreatedMsg: (c) => `अनुरोध दर्ज हो गया (${c})`,
    invalidWithdrawErr: 'कृपया ₹0 से अधिक की सही निकासी राशि दर्ज करें।',
    withdrawSubmittedMsg: (c, a) => `निकासी अनुरोध (${c}) ${a} के लिए सबमिट हो गया।`,
    langSwitchedMsg: 'भाषा हिंदी में बदल दी गई',
    pwaTitle: 'eVijay ऐप इंस्टॉल करें',
    pwaInstallBtn: 'इंस्टॉल',
    pwaInstalledMsg: 'eVijay ऐप सफलतापूर्वक इंस्टॉल हो गया!',
    pwaIosGuide: 'नीचे Share (⎙) दबाकर "Add to Home Screen" चुनें।',
    pwaBrowserGuide: 'ब्राउज़र मेन्यू (⋮) खोलें और "Install app" या "Add to Home screen" चुनें।'
  };
}
