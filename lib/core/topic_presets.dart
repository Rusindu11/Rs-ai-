/// One-tap conversation starters. Each topic is offered in all UI languages;
/// smaller models handle short, concrete topics best.

class TopicPreset {
  final String en;
  final String si;
  final String ta;
  const TopicPreset(this.en, this.si, this.ta);
}

const List<TopicPreset> kTopicPresets = [
  TopicPreset(
    'Is pineapple pizza a crime or a masterpiece?',
    'Pineapple pizza කියන්නේ අපරාධයක්ද හෝ කලාකෘතියක්ද?',
    'Pineapple pizza என்பது குற்றமா அல்லது கலைப்படைவா?',
  ),
  TopicPreset(
    'Which is greater: cricket or rugby for Sri Lanka?',
    'ශ්‍රී ලංකාවට වැඩියෙන් වැදගත් ක්‍රිකට්ද රග්බියද?',
    'இலங்கைக்கு முக்கியமானது கிரிக்கெட்டா ரக்பியா?',
  ),
  TopicPreset(
    'Will AI take over the world or just our homework?',
    'AI ලෝකය අරගන්නවද, නැත්නම් අපේ assignments විතරක්ද?',
    'AI உலகைக் கைப்பற்றுமா, அல்லது நமது வீட்டுப்பாடங்களை மட்டுமா?',
  ),
  TopicPreset(
    'Kottu or rice and curry — the ultimate Sri Lankan dinner?',
    'Kottu ද බත් සහ කන්නද? — අවසාන ශ්‍රී ලාංකික රාත්‍රී ආහාරය',
    'Kottu-வா சாதம் கறியா? — இறுதி இலங்கை இரவு உணவு',
  ),
  TopicPreset(
    'Should humans colonize Mars or fix Earth first?',
    'මිනිස්සු Mars එක ගන්නද, නැත්නම් මුලින්ම පොළොව හදන්නද?',
    'மனிதர்கள் செவ்வாய்க் கிரகத்தை காலனைத்து செய்வதா, முதலில் பூமியை சரிசெய்வதா?',
  ),
  TopicPreset(
    'Cats or dogs — who rules the internet?',
    'පූසුන්ද බල්ලෝද — internet එකේ රජු කවුද?',
    'பூனைகளா நாய்களா — இணையத்தின் அரசன் யார்?',
  ),
  TopicPreset(
    'Is tea better than coffee? Settle it forever.',
    'තේ කෝපිට වඩා හොඳද? මේක සුවසානව ඉවර කරමු.',
    'தேநீர் காபியை விட சிறந்ததா? இதை என்றென்றும் முடித்து வைப்போம்.',
  ),
  TopicPreset(
    'What is the greatest movie plot twist of all time?',
    'සියලු කාලවලින්ම විශිෂ්ටම film plot twist එක මොකක්ද?',
    'எல்லா காலத்திலும் சிறந்த திரைப்பட திருப்பம் எது?',
  ),
  TopicPreset(
    'Should school start at 10 AM instead of 7 AM?',
    'පාසල 7 ට වෙනුවට 10 ට පටන් ගන්නද?',
    'பள்ளி காலை 7க்கு பதிலாக 10 மணிக்கு தொடங்க வேண்டுமா?',
  ),
  TopicPreset(
    'If animals could talk, which species would be the rudest?',
    'සතුන්ට කතා කරන්න පුළුවන් නම්, ලොකුම කෝපම ජාතිය මොකක්ද?',
    'விலங்குகளால் பேச முடிந்தால், மிகவும் முரட்டுத்தனமான இனம் எது?',
  ),
];
