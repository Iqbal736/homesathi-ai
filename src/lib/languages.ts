import { LanguageCode, LanguageOption } from "./types";

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  {
    code: "en-IN",
    name: "English",
    nativeName: "English",
    shortLabel: "EN",
    greeting: "Namaste! How can I make your day easier today?",
    voicePromptPlaceholder: "Ask about dinner, kids' homework, or today's routine...",
    quickPrompts: [
      {
        label: "15-min kids tiffin",
        prompt: "Give me an interactive healthy 15-minute kids tiffin recipe with steps",
        category: "cooking",
      },
      {
        label: "Teach fractions simply",
        prompt: "Help me teach fractions to my 7-year-old using kitchen items and a quick quiz",
        category: "kids",
      },
      {
        label: "Calm morning routine",
        prompt: "Suggest a stress-free morning family routine from 6:30 AM to 9:00 AM",
        category: "routine",
      },
      {
        label: "Leftover rice rescue",
        prompt: "I have leftover cooked rice and vegetables. What innovative dish can I make?",
        category: "idea",
      },
    ],
  },
  {
    code: "hi-IN",
    name: "Hindi",
    nativeName: "हिन्दी",
    shortLabel: "हि",
    greeting: "नमस्ते! आज घर, रसोई या बच्चों की पढ़ाई में क्या मदद करूँ?",
    voicePromptPlaceholder: "बोलें या लिखें: रात के खाने, बच्चों के होमवर्क या रूटीन के बारे में पूछें...",
    quickPrompts: [
      {
        label: "झटपट टिफिन रेसिपी",
        prompt: "बच्चों के लिए 15 मिनट में बनने वाला हेल्दी टिफिन रेसिपी स्टेप्स के साथ बताएं",
        category: "cooking",
      },
      {
        label: "बच्चों को कहानी सुनाएं",
        prompt: "मेरे 6 साल के बच्चे के लिए एक मज़ेदार नैतिक कहानी और छोटा सवाल सुनाएं",
        category: "kids",
      },
      {
        label: "सुबह का स्मार्ट रूटीन",
        prompt: "सुबह 6:30 से 9 बजे तक का तनाव-मुक्त परिवार रूटीन प्लान बनाएं",
        category: "routine",
      },
      {
        label: "बची हुई रोटी से नया नाश्ता",
        prompt: "रात की बची हुई रोटियों से बच्चों के लिए कोई नया और स्वादिष्ट नाश्ता बताएं",
        category: "idea",
      },
    ],
  },
  {
    code: "bn-IN",
    name: "Bengali",
    nativeName: "বাংলা",
    shortLabel: "বাং",
    greeting: "নমস্কার! আজ রান্না, বাচ্চাদের পড়াশোনা বা ঘরের কাজে কীভাবে সাহায্য করতে পারি?",
    voicePromptPlaceholder: "বলুন বা লিখুন: রান্না, বাচ্চাদের পড়া বা রুটিন নিয়ে জিজ্ঞাসা করুন...",
    quickPrompts: [
      {
        label: "ঝটপট টিফিন",
        prompt: "বাচ্চাদের স্কুলের জন্য ১৫ মিনিটে তৈরি স্বাস্থ্যকর টিফিন রেসিপি দিন",
        category: "cooking",
      },
      {
        label: "গল্প ও প্রশ্ন",
        prompt: "৬ বছরের বাচ্চার জন্য একটি মজার শিক্ষণীয় গল্প ও ছোট প্রশ্ন তৈরি করুন",
        category: "kids",
      },
      {
        label: "সকালের রুটিন",
        prompt: "সকাল ৬:৩০ থেকে ৯টা পর্যন্ত সহজ পারিবারিক রুটিন সাজিয়ে দিন",
        category: "routine",
      },
      {
        label: "বাসি ভাতের নতুন পদ",
        prompt: "ঘরে থাকা বাসি ভাত ও সবজি দিয়ে নতুন কী রান্না করা যায়?",
        category: "idea",
      },
    ],
  },
  {
    code: "ta-IN",
    name: "Tamil",
    nativeName: "தமிழ்",
    shortLabel: "த",
    greeting: "வணக்கம்! இன்று சமையல், குழந்தைகள் படிப்பு அல்லது வீட்டு வேலைகளில் எப்படி உதவலாம்?",
    voicePromptPlaceholder: "பேசுங்கள் அல்லது தட்டச்சு செய்யுங்கள்...",
    quickPrompts: [
      {
        label: "15 நிமிட டிபன்",
        prompt: "குழந்தைகளுக்கு 15 நிமிடத்தில் ஆரோக்கியமான டிபன் செய்முறை சொல்லுங்கள்",
        category: "cooking",
      },
      {
        label: "கதை & கேள்வி",
        prompt: "6 வயது குழந்தைக்கு ஒரு நல்லொழுக்கக் கதையும் சின்ன வினாடி வினாவும் கொடுங்கள்",
        category: "kids",
      },
      {
        label: "காலை அட்டவணை",
        prompt: "காலை 6:30 முதல் 9 மணி வரை எளிய குடும்ப காலை நேர அட்டவணை உருவாக்குங்கள்",
        category: "routine",
      },
      {
        label: "மீதமான சாதம் ரெசிபி",
        prompt: "மீதமான சாதம் மற்றும் காய்கறிகளை வைத்து புதுமையான உணவு சொல்லுங்கள்",
        category: "idea",
      },
    ],
  },
  {
    code: "te-IN",
    name: "Telugu",
    nativeName: "తెలుగు",
    shortLabel: "తె",
    greeting: "నమస్కారం! ఈరోజు వంట, పిల్లల చదువు లేదా ఇంటి పనులలో నేను ఎలా సహాయపడగలను?",
    voicePromptPlaceholder: "మాట్లాడండి లేదా టైప్ చేయండి...",
    quickPrompts: [
      {
        label: "త్వరిత టిఫిన్",
        prompt: "పిల్లల కోసం 15 నిమిషాల్లో ఆరోగ్యకరమైన టిఫిన్ రెసిపీ చెప్పండి",
        category: "cooking",
      },
      {
        label: "పిల్లల కథ",
        prompt: "6 ఏళ్ల చిన్నారికి ఒక నీతి కథ మరియు చిన్న క్విజ్ చెప్పండి",
        category: "kids",
      },
      {
        label: "ఉదయం రొటీన్",
        prompt: "ఉదయం 6:30 నుండి 9 వరకు కుటుంబ దినచర్యను ప్లాన్ చేయండి",
        category: "routine",
      },
      {
        label: "మిగిలిన అన్నంతో వంట",
        prompt: "మిగిలిన అన్నంతో కొత్తగా రుచికరమైన వంటకం ఎలా చేయాలి?",
        category: "idea",
      },
    ],
  },
  {
    code: "mr-IN",
    name: "Marathi",
    nativeName: "मराठी",
    shortLabel: "म",
    greeting: "नमस्कार! आज स्वयंपाक, मुलांचा अभ्यास किंवा घरकामात मी कशी मदत करू?",
    voicePromptPlaceholder: "बोला किंवा लिहा: स्वयंपाक, मुलांचा अभ्यास किंवा दिनचर्या...",
    quickPrompts: [
      {
        label: "झटपट डबा रेसिपी",
        prompt: "मुलांच्या डब्यासाठी १५ मिनिटांत होणारी पौष्टिक रेसिपी सांगा",
        category: "cooking",
      },
      {
        label: "मुलांसाठी गोष्ट",
        prompt: "६ वर्षांच्या मुलासाठी छान बोधकथा आणि छोटा प्रश्न तयार करा",
        category: "kids",
      },
      {
        label: "सकाळची दिनचर्या",
        prompt: "सकाळी ६:३० ते ९ वाजेपर्यंतची सुटसुटीत कौटुंबिक दिनचर्या सुचवा",
        category: "routine",
      },
      {
        label: "उरलेल्या भाताचा पदार्थ",
        prompt: "उरलेल्या भातापासून आणि भाज्यांपासून नवीन चविष्ट पदार्थ सांगा",
        category: "idea",
      },
    ],
  },
  {
    code: "gu-IN",
    name: "Gujarati",
    nativeName: "ગુજરાતી",
    shortLabel: "ગુ",
    greeting: "નમસ્તે! આજે રસોઈ, બાળકોના અભ્યાસ કે ઘરના કામમાં શું મદદ કરું?",
    voicePromptPlaceholder: "બોલો અથવા લખો: રસોઈ, બાળકોનો અભ્યાસ કે રૂટિન...",
    quickPrompts: [
      {
        label: "ઝટપટ નાસ્તો",
        prompt: "બાળકોના ટિફિન માટે ૧૫ મિનિટમાં બનતો હેલ્ધી નાસ્તો બતાવો",
        category: "cooking",
      },
      {
        label: "બાળકોની વાર્તા",
        prompt: "૬ વર્ષના બાળક માટે સરસ બોધકથા અને નાની ક્વિઝ આપો",
        category: "kids",
      },
      {
        label: "સવારનું રૂટિન",
        prompt: "સવારે ૬:૩૦ થી ૯ વાગ્યા સુધીનું સરળ ફેમિલી રૂટિન બનાવો",
        category: "routine",
      },
      {
        label: "વધેલી રોટલીની વાનગી",
        prompt: "વધેલી રોટલીમાંથી બાળકોને ગમે તેવી નવી વાનગી કઈ બનાવી શકાય?",
        category: "idea",
      },
    ],
  },
  {
    code: "es-ES",
    name: "Spanish",
    nativeName: "Español",
    shortLabel: "ES",
    greeting: "¡Hola! ¿Cómo puedo ayudarte hoy con la cocina, los niños o las rutinas del hogar?",
    voicePromptPlaceholder: "Habla o escribe sobre recetas, tareas escolares o rutinas...",
    quickPrompts: [
      {
        label: "Cena rápida 15 min",
        prompt: "Dame una receta saludable y rápida de 15 minutos para la familia con pasos",
        category: "cooking",
      },
      {
        label: "Cuento y quiz",
        prompt: "Crea un cuento educativo corto para un niño de 7 años con una pregunta",
        category: "kids",
      },
      {
        label: "Rutina matutina",
        prompt: "Organiza una rutina de mañana tranquila de 6:30 a 9:00 para la familia",
        category: "routine",
      },
      {
        label: "Rescate de sobras",
        prompt: "Tengo arroz cocido y verduras sobrantes. ¿Qué plato creativo puedo hacer?",
        category: "idea",
      },
    ],
  },
  {
    code: "ar-SA",
    name: "Arabic",
    nativeName: "العربية",
    shortLabel: "ع",
    rtl: true,
    greeting: "مرحباً! كيف يمكنني مساعدتك اليوم في الطبخ أو تعليم الأطفال أو تنظيم روتين المنزل؟",
    voicePromptPlaceholder: "تحدثي أو اكتبي عن الطبخ أو واجبات الأطفال أو الروتين اليومي...",
    quickPrompts: [
      {
        label: "وجبة سريعة للأطفال",
        prompt: "أعطني وصفة صحية وسريعة للأطفال في 15 دقيقة مع الخطوات",
        category: "cooking",
      },
      {
        label: "قصة تعليمية",
        prompt: "اكتبي قصة ممتعة لطفل عمره 6 سنوات مع سؤال بسيط",
        category: "kids",
      },
      {
        label: "روتين الصباح",
        prompt: "اقترحي روتين صباحي مريح للأسرة من 6:30 إلى 9 صباحاً",
        category: "routine",
      },
      {
        label: "أفكار لبقايا الطعام",
        prompt: "لدي أرز مطبوخ وخضار متبقية، ما هي الوصفة المبتكرة التي يمكنني تحضيرها؟",
        category: "idea",
      },
    ],
  },
  {
    code: "fr-FR",
    name: "French",
    nativeName: "Français",
    shortLabel: "FR",
    greeting: "Bonjour ! Comment puis-je vous aider aujourd'hui pour les repas, les enfants ou la maison ?",
    voicePromptPlaceholder: "Parlez ou écrivez : recettes, devoirs des enfants ou routine...",
    quickPrompts: [
      {
        label: "Goûter sain 15 min",
        prompt: "Donne-moi une recette saine et rapide de 15 minutes pour les enfants",
        category: "cooking",
      },
      {
        label: "Histoire & quiz",
        prompt: "Raconte une courte histoire éducative pour un enfant de 7 ans avec une question",
        category: "kids",
      },
      {
        label: "Routine du matin",
        prompt: "Crée une routine matinale sereine pour la famille de 6h30 à 9h00",
        category: "routine",
      },
      {
        label: "Cuisine anti-gaspi",
        prompt: "J'ai des restes de riz et de légumes. Quelle idée créative puis-je cuisiner ?",
        category: "idea",
      },
    ],
  },
];

export function getLanguageOption(code: LanguageCode): LanguageOption {
  return (
    SUPPORTED_LANGUAGES.find((lang) => lang.code === code) ??
    SUPPORTED_LANGUAGES[0]
  );
}
