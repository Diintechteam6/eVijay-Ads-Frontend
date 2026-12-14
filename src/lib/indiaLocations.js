export const INDIA_STATES_AND_CITIES = {
  'Andhra Pradesh': ['Visakhapatnam', 'Vijayawada', 'Guntur', 'Nellore', 'Tirupati', 'Kurnool'],
  'Arunachal Pradesh': ['Itanagar', 'Naharlagun', 'Pasighat', 'Tawang'],
  'Assam': ['Guwahati', 'Silchar', 'Dibrugarh', 'Jorhat', 'Tezpur'],
  'Bihar': ['Muzaffarpur', 'Patna', 'Samastipur', 'Darbhanga', 'Gaya', 'Bhagalpur', 'Purnia', 'Begusarai'],
  'Chhattisgarh': ['Raipur', 'Bhilai', 'Bilaspur', 'Korba', 'Durg'],
  'Goa': ['Panaji', 'Margao', 'Vasco da Gama', 'Mapusa'],
  'Gujarat': ['Ahmedabad', 'Surat', 'Vadodara', 'Rajkot', 'Bhavnagar', 'Gandhinagar'],
  'Haryana': ['Gurugram', 'Faridabad', 'Panipat', 'Ambala', 'Karnal', 'Hisar', 'Rohtak'],
  'Himachal Pradesh': ['Shimla', 'Dharamshala', 'Solan', 'Mandi', 'Kullu'],
  'Jharkhand': ['Ranchi', 'Jamshedpur', 'Dhanbad', 'Bokaro', 'Deoghar', 'Hazaribagh'],
  'Karnataka': ['Bengaluru', 'Mysuru', 'Mangaluru', 'Hubballi', 'Belagavi'],
  'Kerala': ['Kochi', 'Thiruvananthapuram', 'Kozhikode', 'Thrissur', 'Kollam'],
  'Madhya Pradesh': ['Indore', 'Bhopal', 'Jabalpur', 'Gwalior', 'Ujjain', 'Sagar'],
  'Maharashtra': ['Mumbai', 'Pune', 'Nagpur', 'Nashik', 'Thane', 'Aurangabad'],
  'Manipur': ['Imphal', 'Thoubal', 'Bishnupur'],
  'Meghalaya': ['Shillong', 'Tura', 'Jowai'],
  'Mizoram': ['Aizawl', 'Lunglei', 'Champhai'],
  'Nagaland': ['Kohima', 'Dimapur', 'Mokokchung'],
  'Odisha': ['Bhubaneswar', 'Cuttack', 'Rourkela', 'Puri', 'Sambalpur'],
  'Punjab': ['Ludhiana', 'Amritsar', 'Jalandhar', 'Patiala', 'Bathinda', 'Mohali'],
  'Rajasthan': ['Jaipur', 'Jodhpur', 'Udaipur', 'Kota', 'Ajmer', 'Bikaner'],
  'Sikkim': ['Gangtok', 'Namchi', 'Gyalshing'],
  'Tamil Nadu': ['Chennai', 'Coimbatore', 'Madurai', 'Tiruchirappalli', 'Salem'],
  'Telangana': ['Hyderabad', 'Warangal', 'Nizamabad', 'Karimnagar', 'Khammam'],
  'Tripura': ['Agartala', 'Udaipur', 'Dharmanagar'],
  'Uttar Pradesh': ['Lucknow', 'Varanasi', 'Kanpur', 'Noida', 'Muzaffarnagar', 'Agra', 'Ghaziabad', 'Prayagraj', 'Meerut', 'Gorakhpur'],
  'Uttarakhand': ['Dehradun', 'Haridwar', 'Haldwani', 'Roorkee', 'Rishikesh'],
  'West Bengal': ['Kolkata', 'Howrah', 'Siliguri', 'Durgapur', 'Asansol'],
  'Andaman and Nicobar Islands': ['Port Blair'],
  'Chandigarh': ['Chandigarh'],
  'Dadra and Nagar Haveli and Daman and Diu': ['Daman', 'Diu', 'Silvassa'],
  'Delhi': ['Delhi', 'New Delhi', 'South Delhi', 'North Delhi', 'East Delhi', 'West Delhi'],
  'Jammu and Kashmir': ['Srinagar', 'Jammu', 'Anantnag'],
  'Ladakh': ['Leh', 'Kargil'],
  'Lakshadweep': ['Kavaratti'],
  'Puducherry': ['Puducherry', 'Karaikal']
};

export const INDIA_STATES = Object.keys(INDIA_STATES_AND_CITIES);

export const CITY_AREAS_MAP = {
  Muzaffarpur: ['Motijheel', 'Mithanpura', 'Saraiyaganj', 'Marwan', 'Kalyani', 'Aghoria Bazar', 'Bhagwanpur', 'Zero Mile', 'Bela', 'Kanti'],
  Patna: ['Boring Road', 'Kankarbagh', 'Bailey Road', 'Dakbunglow', 'Danapur', 'Patliputra', 'Rajendra Nagar'],
  Samastipur: ['Tajpur Road', 'Station Road', 'Magardahi', 'Kashipur', 'Rosera'],
  Darbhanga: ['Laheriasarai', 'Tower Chowk', 'Donar', 'Mirzapur'],
  Lucknow: ['Gomti Nagar', 'Hazratganj', 'Aliganj', 'Jankipuram', 'Indira Nagar', 'Charbagh', 'Aminabad', 'Mahanagar', 'Alambagh', 'Vikas Nagar'],
  Varanasi: ['Lanka', 'Sigra', 'Godowlia', 'Bhelupur', 'Sarnath', 'Cantt', 'Shivpur', 'Nadesar'],
  Kanpur: ['Swaroop Nagar', 'Kakadeo', 'Govind Nagar', 'Civil Lines', 'Kalyanpur', 'Kidwai Nagar'],
  Noida: ['Sector 18', 'Sector 62', 'Sector 15', 'Botanical Garden', 'Noida Extension', 'Pari Chowk'],
  Muzaffarnagar: ['Civil Lines', 'Shiv Chowk', 'New Mandi', 'Gandhi Colony', 'Jansath Road', 'Shamli Road'],
  Agra: ['Sanjay Place', 'Tajganj', 'Kamla Nagar', 'Sikandra', 'Dayalbagh'],
  Ghaziabad: ['Indirapuram', 'Vaishali', 'Raj Nagar', 'Kaushambi', 'Vasundhara'],
  Prayagraj: ['Civil Lines', 'Katra', 'George Town', 'Naini', 'Jhunsi'],
  Delhi: ['Connaught Place', 'Karol Bagh', 'Rohini', 'Dwarka', 'Laxmi Nagar', 'Saket', 'Lajpat Nagar', 'Pitampura'],
  'New Delhi': ['Connaught Place', 'Chanakyapuri', 'Sarojini Nagar', 'Janpath'],
  Gurugram: ['Cyber City', 'MG Road', 'Sohna Road', 'Sector 29', 'DLF Phase 3'],
  Jaipur: ['MI Road', 'Malviya Nagar', 'Vaishali Nagar', 'Mansarovar', 'C-Scheme']
};

export function getCitiesForState(stateName) {
  return INDIA_STATES_AND_CITIES[stateName] || [];
}

export function getAreasForCity(cityName) {
  if (!cityName) return [];
  const exact = CITY_AREAS_MAP[cityName];
  if (exact) return exact;
  return ['Central Market', 'Station Road', 'Civil Lines', 'Bus Stand', 'Main Bazaar', 'City-wide'];
}

export function getStateForCity(cityName) {
  const c = String(cityName || '').trim().toLowerCase();
  if (!c) return 'Bihar';
  for (const [state, cities] of Object.entries(INDIA_STATES_AND_CITIES)) {
    if (cities.some((item) => item.toLowerCase() === c)) {
      return state;
    }
  }
  return 'Bihar';
}
