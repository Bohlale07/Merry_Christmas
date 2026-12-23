"use strict";

const card = (() => {
  // Personal details can travel in the URL fragment, which stays in the browser.
  const details = new URLSearchParams(location.hash.slice(1));
  const packed = details.get("card");
  if (packed && packed.length < 2000) {
    try {
      const bytes = Uint8Array.from(atob(packed.replace(/-/g, "+").replace(/_/g, "/")),
        (character) => character.charCodeAt(0));
      const decoded = new URLSearchParams(new TextDecoder().decode(bytes));
      for (const key of ["to", "message"]) {
        if (decoded.has(key)) details.set(key, decoded.get(key));
      }
    } catch {
      // A damaged fragment can still open the generic card.
    }
  }
  const name = details.get("to")?.trim().slice(0, 100) || "";
  const recipient = name === "Caitly Paige Naaidoo" ? "Caitlyn Paige Naaidoo" : name;
  const joke = details.get("message")?.trim().slice(0, 150) || "Merry Christmas";
  const translations = [
    ["en", "English", "I love you"],
    ["af", "Afrikaans", "Ek is lief vir jou"],
    ["sq", "Albanian", "Të dua"],
    ["am", "Amharic", "እወድሻለሁ"],
    ["ar", "Arabic", "أحبكِ"],
    ["hy", "Armenian", "Ես սիրում եմ քեզ"],
    ["as", "Assamese", "মই তোমাক ভাল পাওঁ"],
    ["az", "Azerbaijani", "Mən səni sevirəm"],
    ["eu", "Basque", "Maite zaitut"],
    ["ba", "Bashkir", "Мин һине яратам"],
    ["be", "Belarusian", "Я кахаю цябе"],
    ["bn", "Bengali", "আমি তোমাকে ভালোবাসি"],
    ["bho", "Bhojpuri", "हम तोहरा से प्यार करीला"],
    ["bs", "Bosnian", "Volim te"],
    ["br", "Breton", "Me az kar"],
    ["bg", "Bulgarian", "Обичам те"],
    ["yue", "Cantonese", "我愛你"],
    ["ca", "Catalan", "T’estimo"],
    ["ceb", "Cebuano", "Gihigugma tika"],
    ["ny", "Chichewa", "Ndimakukonda"],
    ["zh-Hans", "Chinese (Mandarin)", "我爱你"],
    ["co", "Corsican", "Ti tengu caru"],
    ["hr", "Croatian", "Volim te"],
    ["cs", "Czech", "Miluji tě"],
    ["da", "Danish", "Jeg elsker dig"],
    ["dv", "Dhivehi", "އަހަރެން ތިބާ ދެކެ ލޯބިވަން"],
    ["nl", "Dutch", "Ik hou van je"],
    ["eo", "Esperanto", "Mi amas vin"],
    ["et", "Estonian", "Ma armastan sind"],
    ["ee", "Ewe", "Melɔ̃ wò"],
    ["fo", "Faroese", "Eg elski teg"],
    ["fil", "Filipino", "Mahal kita"],
    ["fi", "Finnish", "Rakastan sinua"],
    ["fr", "French", "Je t’aime"],
    ["fy", "Frisian", "Ik hâld fan dy"],
    ["fur", "Friulian", "Ti vuei ben"],
    ["ff", "Fula", "Mi yiɗi maa"],
    ["gl", "Galician", "Quérote"],
    ["ka", "Georgian", "მიყვარხარ"],
    ["de", "German", "Ich liebe dich"],
    ["el", "Greek", "Σ’ αγαπώ"],
    ["gn", "Guaraní", "Rohayhu"],
    ["gu", "Gujarati", "હું તને પ્રેમ કરું છું"],
    ["ht", "Haitian Creole", "Mwen renmen ou"],
    ["ha", "Hausa", "Ina son ki"],
    ["haw", "Hawaiian", "Aloha au iā ʻoe"],
    ["he", "Hebrew", "אני אוהב אותך"],
    ["hi", "Hindi", "मैं तुमसे प्यार करता हूँ"],
    ["hil", "Hiligaynon", "Palangga ko ikaw"],
    ["hmn", "Hmong", "Kuv hlub koj"],
    ["hu", "Hungarian", "Szeretlek"],
    ["is", "Icelandic", "Ég elska þig"],
    ["ig", "Igbo", "Ahụrụ m gị n’anya"],
    ["ilo", "Ilocano", "Ay-ayaten ka"],
    ["id", "Indonesian", "Aku cinta kamu"],
    ["ga", "Irish", "Tá grá agam duit"],
    ["it", "Italian", "Ti amo"],
    ["ja", "Japanese", "愛してる"],
    ["jv", "Javanese", "Aku tresna karo kowe"],
    ["kl", "Kalaallisut", "Asavakkit"],
    ["kn", "Kannada", "ನಾನು ನಿನ್ನನ್ನು ಪ್ರೀತಿಸುತ್ತೇನೆ"],
    ["pam", "Kapampangan", "Kaluguran daka"],
    ["kk", "Kazakh", "Мен сені сүйемін"],
    ["km", "Khmer", "ខ្ញុំស្រឡាញ់អ្នក"],
    ["rw", "Kinyarwanda", "Ndagukunda"],
    ["rn", "Kirundi", "Ndagukunda"],
    ["ko", "Korean", "사랑해"],
    ["ku", "Kurdish (Kurmanji)", "Ez ji te hez dikim"],
    ["ckb", "Kurdish (Sorani)", "خۆشم دەوێیت"],
    ["ky", "Kyrgyz", "Мен сени сүйөм"],
    ["lo", "Lao", "ຂ້ອຍຮັກເຈົ້າ"],
    ["la", "Latin", "Te amo"],
    ["lv", "Latvian", "Es tevi mīlu"],
    ["ln", "Lingala", "Nalingi yo"],
    ["lt", "Lithuanian", "Aš tave myliu"],
    ["nds", "Low German", "Ik heff di leev"],
    ["lg", "Luganda", "Nkwagala"],
    ["lb", "Luxembourgish", "Ech hunn dech gär"],
    ["mk", "Macedonian", "Те сакам"],
    ["mai", "Maithili", "हम अहाँसँ प्रेम करैत छी"],
    ["mg", "Malagasy", "Tiako ianao"],
    ["ms", "Malay", "Saya sayang awak"],
    ["ml", "Malayalam", "ഞാൻ നിന്നെ സ്നേഹിക്കുന്നു"],
    ["mt", "Maltese", "Inħobbok"],
    ["gv", "Manx", "Ta graih aym ort"],
    ["mi", "Māori", "Aroha ahau ki a koe"],
    ["mr", "Marathi", "मी तुझ्यावर प्रेम करतो"],
    ["mfe", "Mauritian Creole", "Mo kontan twa"],
    ["mn", "Mongolian", "Би чамд хайртай"],
    ["my", "Myanmar (Burmese)", "မင်းကိုချစ်တယ်"],
    ["nah", "Nahuatl", "Nimitztlazohtla"],
    ["nv", "Navajo", "Ayóó anííníshní"],
    ["nr", "Ndebele (South Africa)", "Ngiyakuthanda"],
    ["ne", "Nepali", "म तिमीलाई माया गर्छु"],
    ["nso", "Northern Sotho", "Ke a go rata"],
    ["no", "Norwegian", "Jeg elsker deg"],
    ["oc", "Occitan", "T’aimi"],
    ["or", "Odia", "ମୁଁ ତୁମକୁ ଭଲ ପାଏ"],
    ["om", "Oromo", "Sin jaalladha"],
    ["ps", "Pashto", "زه له تا سره مینه لرم"],
    ["fa", "Persian", "دوستت دارم"],
    ["pl", "Polish", "Kocham cię"],
    ["pt", "Portuguese", "Eu te amo"],
    ["pa", "Punjabi", "ਮੈਂ ਤੈਨੂੰ ਪਿਆਰ ਕਰਦਾ ਹਾਂ"],
    ["qu", "Quechua", "Kuyayki"],
    ["ro", "Romanian", "Te iubesc"],
    ["rm", "Romansh", "Jau t’am"],
    ["ru", "Russian", "Я тебя люблю"],
    ["sm", "Samoan", "Ou te alofa ia te oe"],
    ["sc", "Sardinian", "T’amo"],
    ["gd", "Scottish Gaelic", "Tha gaol agam ort"],
    ["sr", "Serbian", "Волим те"],
    ["st", "Sesotho", "Kea u rata"],
    ["sn", "Shona", "Ndinokuda"],
    ["scn", "Sicilian", "Ti amu"],
    ["sd", "Sindhi", "مان توسان پيار ڪريان ٿو"],
    ["si", "Sinhala", "මම ඔයාට ආදරෙයි"],
    ["sk", "Slovak", "Ľúbim ťa"],
    ["sl", "Slovenian", "Ljubim te"],
    ["so", "Somali", "Waan ku jeclahay"],
    ["es", "Spanish", "Te amo"],
    ["su", "Sundanese", "Abdi bogoh ka anjeun"],
    ["sw", "Swahili", "Nakupenda"],
    ["ss", "Swati", "Ngiyakutsandza"],
    ["sv", "Swedish", "Jag älskar dig"],
    ["ty", "Tahitian", "Ua here au ia ’oe"],
    ["tg", "Tajik", "Ман туро дӯст медорам"],
    ["ta", "Tamil", "நான் உன்னை காதலிக்கிறேன்"],
    ["tt", "Tatar", "Мин сине яратам"],
    ["te", "Telugu", "నేను నిన్ను ప్రేమిస్తున్నాను"],
    ["th", "Thai", "ผมรักคุณ"],
    ["bo", "Tibetan", "ང་ཁྱེད་ལ་དགའ་པོ་ཡོད།"],
    ["ti", "Tigrinya", "የፍቅረኪ እየ"],
    ["tpi", "Tok Pisin", "Mi laikim yu"],
    ["to", "Tongan", "ʻOku ou ʻofa atu"],
    ["ts", "Tsonga", "Ndza ku rhandza"],
    ["tn", "Tswana", "Ke a go rata"],
    ["tr", "Turkish", "Seni seviyorum"],
    ["tk", "Turkmen", "Men seni söýýärin"],
    ["uk", "Ukrainian", "Я кохаю тебе"],
    ["ur", "Urdu", "میں تم سے محبت کرتا ہوں"],
    ["ug", "Uyghur", "مەن سېنى ياخشى كۆرىمەن"],
    ["uz", "Uzbek", "Men seni sevaman"],
    ["ve", "Venda", "Ndi a ni funa"],
    ["vi", "Vietnamese", "Anh yêu em"],
    ["cy", "Welsh", "Rwy’n dy garu di"],
    ["xh", "Xhosa", "Ndiyakuthanda"],
    ["yi", "Yiddish", "איך האָב דיך ליב"],
    ["yo", "Yoruba", "Mo nífẹ̀ẹ́ rẹ"],
    ["zu", "Zulu", "Ngiyakuthanda"]
  ];
  const arabicComma = new Set(["ar", "ckb", "fa", "ps", "sd", "ug", "ur"]);
  const eastAsianComma = new Set(["ja", "zh-Hans", "yue"]);

  const languages = translations.map(([code, language, declaration]) => {
    let separator = ", ";
    if (arabicComma.has(code)) separator = "، ";
    if (eastAsianComma.has(code)) separator = "，";
    if (code === "en") separator = " ";

    return {
      code,
      language,
      text: recipient ? declaration + separator + "\u2068" + recipient + "\u2069" : declaration
    };
  });
  return Object.freeze({ recipient, joke, languages });
})();
