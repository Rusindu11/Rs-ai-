// Sinhala and English UI strings. Missing Sinhala keys fall back to English.
const STRINGS = {
  en: {
    loading: 'Loading CEYLON CITY V2…',
    tagline: 'Experience Sri Lanka Without Limits',
    newGame: 'New Game', continue: 'Continue', settings: 'Settings', resume: 'Resume',
    saveGame: 'Save Game', mainMenu: 'Main Menu', back: 'Back', language: 'Language',
    quality: 'Graphics quality', low: 'Low', medium: 'Medium', high: 'High',
    fullscreen: 'Fullscreen', sound: 'Sound volume', sensitivity: 'Camera sensitivity',
    controls: 'Controls', pause: 'Paused', mission: 'Main Mission', sideMission: 'Side Mission',
    money: 'Rs.', level: 'Lv.', hp: 'HP', stamina: 'Stamina', fuel: 'Fuel', speed: 'km/h',
    enterVehicle: 'Enter vehicle (E)', exitVehicle: 'Exit vehicle (E)', talk: 'Talk (E)',
    shop: 'Visit shop (E)', refuel: 'Refuel (E)', repair: 'Repair (E)', garage: 'Garage (E)',
    missionComplete: 'Mission complete!', reward: 'Reward', missionFailed: 'Time is up — try again',
    saved: 'Game saved', loaded: 'Game loaded', noSave: 'No saved game found',
    arrested: 'You were stopped by police. Fine paid and your wanted level is cleared.',
    crash: 'Crash! Vehicle damaged', hit: 'You hit someone!', redLight: 'Red light violation',
    wanted: 'Wanted', map: 'World Map', shopTitle: 'Shop', buy: 'Buy', equip: 'Equip',
    owned: 'Owned', notEnoughMoney: 'Not enough money', bought: 'Purchased',
    weather: 'Weather', clear: 'Clear', rain: 'Rain', fog: 'Fog', cloudy: 'Cloudy',
    clock: 'Time', inCar: 'Driving', onFoot: 'On foot', swimming: 'Swimming',
    garageTitle: 'Garage', vehicles: 'Vehicles', paint: 'Paint', repairAll: 'Repair vehicle',
    fillUp: 'Fill up', close: 'Close', mantle: 'Climb (Space near wall)', horn: 'Horn (H)',
    cameraToggle: 'Camera (C)', mapKey: 'Map (M)', pauseKey: 'Pause (Esc)',
    intro: 'Intro', continueText: 'Continue ▶',
    welcomeStory: 'Ayubowan! Story: Kasun Perera, a new driver in Colombo.',
    storyComplete: 'Main story complete for this prototype. More of the island is coming soon.',
    explorerDone: 'Side mission complete: City Explorer', checkpoint: 'Gate passed',
    policeStation: 'Police station', ped: 'Passerby',
  },
  si: {
    loading: 'CEYLON CITY V2 පූරණය වෙමින්…',
    tagline: 'සීමාවකින් තොරව ශ්‍රී ලංකාව අත්විඳින්න',
    newGame: 'නව ක්‍රීඩාව', continue: 'දිගටම කරගෙන යන්න', settings: 'සැකසුම්', resume: 'නැවත ආරම්භ',
    saveGame: 'ක්‍රීඩාව සුරකින්න', mainMenu: 'ප්‍රධාන මෙනුව', back: 'ආපසු', language: 'භාෂාව',
    quality: 'ග්‍රැෆික් ගුණත්වය', low: 'අඩු', medium: 'මධ්‍යම', high: 'ඉහළ',
    fullscreen: 'පූර්ණ තිර', sound: 'ශබ්ද මට්ටම', sensitivity: 'කැමරා සංවේදිතාව',
    controls: 'පාලන', pause: 'විරාමයි', mission: 'ප්‍රධාන මෙහෙයුම', sideMission: 'අතුරු මෙහෙයුම',
    money: 'රු.', level: 'මට්ටම', hp: 'HP', stamina: 'ශක්තිය', fuel: 'ඉන්ධන', speed: 'කි.මී./පැ.',
    enterVehicle: 'වාහනයට යන්න (E)', exitVehicle: 'වාහනයෙන් බහින්න (E)', talk: 'කතා කරන්න (E)',
    shop: 'වෙළඳසැලට යන්න (E)', refuel: 'ඉන්ධන පුරවන්න (E)', repair: 'අලුත්වැඩියා (E)', garage: 'ගරාජය (E)',
    missionComplete: 'මෙහෙයුම සම්පූර්ණයි!', reward: 'ත්‍යාගය', missionFailed: 'කාලය අවසන් — නැවත උත්සාහ කරන්න',
    saved: 'ක්‍රීඩාව සුරැකිණි', loaded: 'ක්‍රීඩාව පූරණය විය', noSave: 'සුරැකි ක්‍රීඩාවක් නැත',
    arrested: 'පොලිසිය විසින් නවතා ඇත. දඩය ගෙවා අපරාධ මට්ටම ඉවත් විය.',
    crash: 'ගැටුමක්! වාහනය හානි විය', hit: 'ඔබ කෙනෙකුට ගැටුණා!', redLight: 'රතු ආලෝක උල්ලංඝනය',
    wanted: 'සොයන', map: 'ලෝක සිතියම', shopTitle: 'වෙළඳසැල', buy: 'මිලදී ගන්න', equip: 'අඳින්න',
    owned: 'තිබේ', notEnoughMoney: 'මුදල් ප්‍රමාණවත් නැත', bought: 'මිලදී ගන්නා ලදී',
    weather: 'කාලගුණය', clear: 'පැහැදිලි', rain: 'වර්ෂාව', fog: 'මීදුම', cloudy: 'වලාකුළු',
    clock: 'වේලාව', inCar: 'රිය පැදීම', onFoot: 'පයින්', swimming: 'පිහිනීම',
    garageTitle: 'ගරාජය', vehicles: 'වාහන', paint: 'වර්ණය', repairAll: 'වාහනය අලුත්වැඩියා', fillUp: 'සම්පූර්ණ පුරවන්න',
    close: 'වසන්න', mantle: 'නැගීම (බිත්තිය අසල Space)', horn: 'හෝණය (H)',
    cameraToggle: 'කැමරාව (C)', mapKey: 'සිතියම (M)', pauseKey: 'විරාම (Esc)',
    intro: 'හැඳින්වීම', continueText: 'ඉදිරියට ▶',
    welcomeStory: 'ආයුබෝවන්! කථාංගය: කොළඹ අලුත් රියදුරු කසුන් පෙරේරා.',
    storyComplete: 'මෙම මූලික අනුවාදයේ ප්‍රධාන කථාංගය අවසන්. ඉදිරියට තවත් ප්‍රදේශ එන්නේය.',
    explorerDone: 'අතුරු මෙහෙයුම සම්පූර්ණයි: නගර ගවේෂකයා', checkpoint: 'දොරටුව පසු කළා',
    policeStation: 'පොලිස් ස්ථානය', ped: 'පාරේ යන්නා',
  },
};

let lang = 'en';

export function setLanguage(code) {
  lang = STRINGS[code] ? code : 'en';
  return lang;
}
export function getLanguage() { return lang; }

export function t(key) {
  return (STRINGS[lang] && STRINGS[lang][key]) || STRINGS.en[key] || key;
}

/** Localised text from {en, si} objects. */
export function loc(obj) {
  if (!obj) return '';
  if (typeof obj === 'string') return obj;
  return obj[lang] || obj.en || '';
}
