import { getLanguageOption } from "./languages";
import { KIDS_LESSONS_PRESETS, STARTER_RECIPES } from "./defaultData";
import { ChatMessage, GroceryCategory, LanguageCode } from "./types";

interface LocalReplyResult {
  reply: string;
  actionCard?: ChatMessage["actionCard"];
}

const LANG_GREETINGS: Record<LanguageCode, {
  cookIntro: string;
  kidsIntro: string;
  routineIntro: string;
  groceryIntro: string;
  generalIntro: string;
}> = {
  "en-IN": {
    cookIntro: "Here is a warm, practical recipe card you can start right away with built-in timers and one-tap grocery sync!",
    kidsIntro: "Let's make learning joyful! I've prepared a story-style explanation and an interactive quiz for your child.",
    routineIntro: "Here is a calm, balanced routine plan you can add directly to your daily tracker with one tap.",
    groceryIntro: "Got it! Here are the items ready to add straight into your Smart Grocery List.",
    generalIntro: "I'm right here with you! Tell me what's on your mind — a quick meal from what's in your fridge, helping kids study, or organizing your day.",
  },
  "hi-IN": {
    cookIntro: "लीजिए, झटपट और स्वादिष्ट रेसिपी तैयार है! आप इसे स्टेप-बाय-स्टेप वॉइस कुकिंग मोड में भी चला सकती हैं।",
    kidsIntro: "बच्चों की पढ़ाई को मज़ेदार बनाते हैं! नीचे कहानी जैसी आसान समझ और एक छोटा क्विज़ दिया है।",
    routineIntro: "यहाँ एक संतुलित और तनाव-मुक्त रूटीन प्लान है — आप एक क्लिक में इसे अपने डेली रूटीन में जोड़ सकती हैं।",
    groceryIntro: "बिल्कुल! ये सामान आपकी स्मार्ट किराना लिस्ट में जोड़ने के लिए तैयार हैं।",
    generalIntro: "नमस्ते! बताइए आज क्या मदद करूँ — रसोई के लिए झटपट रेसिपी, बच्चों की पढ़ाई, या घर का रूटीन?",
  },
  "bn-IN": {
    cookIntro: "এই নিন, সহজ ও স্বাস্থ্যকর রেসিপি! আপনি চাইলে ভয়েস কুকিং মোডে ধাপে ধাপে রান্না করতে পারেন।",
    kidsIntro: "বাচ্চাদের পড়াশোনা মজার করে তুলি! নিচে সহজ গল্প ও ছোট কুইজ দেওয়া হলো।",
    routineIntro: "আপনার পরিবারের জন্য একটি সুন্দর রুটিন প্ল্যান তৈরি করেছি—এক ক্লিকেই যোগ করতে পারবেন।",
    groceryIntro: "ঠিক আছে! এই জিনিসগুলো আপনার গ্রোসারি লিস্টে যোগ করার জন্য তৈরি।",
    generalIntro: "নমস্কার! রান্না, বাচ্চাদের পড়া বা দৈনন্দিন রুটিন—আজ কীভাবে সাহায্য করতে পারি?",
  },
  "ta-IN": {
    cookIntro: "இதோ எளிய மற்றும் சுவையான சமையல் குறிப்பு! கீழே உள்ள சமையல் முறையை குரல் வழிகாட்டியுடன் தொடரலாம்.",
    kidsIntro: "குழந்தைகளின் படிப்பை மகிழ்ச்சியாக மாற்றுவோம்! கதையும் சிறிய வினாடி வினாவும் இதோ.",
    routineIntro: "உங்கள் குடும்பத்திற்கான அமைதியான தினசரி அட்டவணை இதோ. ஒரே கிளிக்கில் சேர்க்கலாம்!",
    groceryIntro: "சரி! இந்த பொருட்களை உங்கள் மளிகை பட்டியலில் உடனே சேர்க்கலாம்.",
    generalIntro: "வணக்கம்! சமையல், குழந்தைகள் படிப்பு அல்லது வீட்டு வேலைகளில் இன்று என்ன உதவி வேண்டும்?",
  },
  "te-IN": {
    cookIntro: "ఇదిగో సులభమైన మరియు ఆరోగ్యకరమైన వంటకం! వాయిస్ గైడ్‌తో స్టెప్ బై స్టెప్ వండవచ్చు.",
    kidsIntro: "పిల్లల చదువును ఆనందంగా చేద్దాం! క్రింద కథ మరియు చిన్న క్విజ్ ఉన్నాయి.",
    routineIntro: "మీ కుటుంబం కోసం సులభమైన దినచర్య ప్లాన్ ఇక్కడ ఉంది — ఒక్క క్లిక్‌తో యాడ్ చేయండి.",
    groceryIntro: "సరే! ఈ వస్తువులను మీ కిరాణా జాబితాలో సులభంగా చేర్చవచ్చు.",
    generalIntro: "నమస్కారం! వంట, పిల్లల చదువు లేదా ఇంటి పనులలో ఈరోజు ఏ సహాయం కావాలి?",
  },
  "mr-IN": {
    cookIntro: "ही घ्या झटपट आणि पौष्टिक रेसिपी! तुम्ही व्हॉइस कुकिंग मोडमध्ये स्टेप-बाय-स्टेप बनवू शकता.",
    kidsIntro: "मुलांचा अभ्यास मजेदार करूया! खाली सोपी गोष्ट आणि छोटा प्रश्न दिला आहे.",
    routineIntro: "तुमच्या कुटुंबासाठी छान आणि सोपी दिनचर्या तयार आहे — एका क्लिकवर सेव्ह करा.",
    groceryIntro: "हो नक्की! या वस्तू तुमच्या किराणा यादीत जोडण्यासाठी तयार आहेत.",
    generalIntro: "नमस्कार! स्वयंपाक, मुलांचा अभ्यास किंवा घरकामात आज कशी मदत करू?",
  },
  "gu-IN": {
    cookIntro: "આ રહી ઝટપટ અને હેલ્ધી રેસીપી! તમે વોઇસ કુકિંગ મોડમાં સ્ટેપ-બાય-સ્ટેપ બનાવી શકો છો.",
    kidsIntro: "બાળકોના અભ્યાસને મજેદાર બનાવીએ! નીચે સરસ વાર્તા અને નાની ક્વિઝ આપી છે.",
    routineIntro: "તમારા પરિવાર માટે સરળ અને શાંત રૂટિન પ્લાન તૈયાર છે — એક ક્લિકમાં ઉમેરો.",
    groceryIntro: "ચોક્કસ! આ વસ્તુઓ તમારી કરિયાણાની યાદીમાં ઉમેરવા માટે તૈયાર છે.",
    generalIntro: "નમસ્તે! રસોઈ, બાળકોનો અભ્યાસ કે ઘરના રૂટિનમાં આજે શું મદદ કરું?",
  },
  "es-ES": {
    cookIntro: "¡Aquí tienes una receta práctica y saludable! Puedes iniciar el modo cocina por voz con temporizadores incluidos.",
    kidsIntro: "¡Hagamos que aprender sea divertido! Preparé una explicación tipo cuento y un pequeño quiz.",
    routineIntro: "Aquí tienes una rutina equilibrada para agregar directamente a tu plan diario.",
    groceryIntro: "¡Listo! Estos artículos están listos para añadirse a tu lista de compras.",
    generalIntro: "¡Hola! ¿En qué te ayudo hoy: una receta rápida, tareas de los niños o tu rutina del hogar?",
  },
  "ar-SA": {
    cookIntro: "إليك وصفة صحية وسريعة! يمكنك تشغيل وضع الطبخ الصوتي مع المؤقتات خطوة بخطوة.",
    kidsIntro: "لنجعل التعلم ممتعاً! أعددت لك قصة مبسطة وسؤالاً تفاعلياً لطفلك.",
    routineIntro: "إليك خطة روتين يومي مريحة يمكنك إضافتها بنقرة واحدة إلى جدولك.",
    groceryIntro: "بالتأكيد! هذه العناصر جاهزة للإضافة إلى قائمة التسوق الذكية.",
    generalIntro: "مرحباً! كيف أساعدك اليوم — وصفة سريعة، تعليم الأطفال، أم تنظيم الروتين اليومي؟",
  },
  "fr-FR": {
    cookIntro: "Voici une recette simple et saine ! Vous pouvez lancer le mode cuisine vocal avec minuteurs intégrés.",
    kidsIntro: "Rendons l'apprentissage joyeux ! Voici une petite histoire explicative et un quiz interactif.",
    routineIntro: "Voici une routine familiale équilibrée à ajouter en un clic à votre planning.",
    groceryIntro: "C'est noté ! Ces articles sont prêts à rejoindre votre liste de courses.",
    generalIntro: "Bonjour ! Comment puis-je vous aider aujourd'hui : repas rapide, devoirs des enfants ou routine ?",
  },
};

export function buildLocalAssistantReply(
  userText: string,
  language: LanguageCode,
  dietPreference = "Vegetarian"
): LocalReplyResult {
  const lower = userText.toLowerCase();
  const strings = LANG_GREETINGS[language] ?? LANG_GREETINGS["en-IN"];
  const langMeta = getLanguageOption(language);

  // 1. Grocery intent detection
  if (
    /grocery|buy|shopping|add.*list|किराना|सामान|خرید|تسوق|list|tomato|milk|paneer|sabzi/.test(
      lower
    ) &&
    !/recipe|cook|make|बना|रेसिपी|वंट|சமையல்/.test(lower)
  ) {
    const detected: { name: string; quantity: string; category: GroceryCategory }[] = [];
    const dictionary: { key: RegExp; name: string; qty: string; cat: GroceryCategory }[] = [
      { key: /tomato|टमाटर/, name: "Tomatoes", qty: "1 kg", cat: "Produce" },
      { key: /onion|प्याज/, name: "Onions", qty: "1 kg", cat: "Produce" },
      { key: /potato|आलू/, name: "Potatoes", qty: "1 kg", cat: "Produce" },
      { key: /spinach|palak|पालक/, name: "Fresh Spinach", qty: "1 bunch", cat: "Produce" },
      { key: /coriander|dhaniya|धनिया/, name: "Coriander Leaves", qty: "1 bunch", cat: "Produce" },
      { key: /milk|दूध/, name: "Milk", qty: "2 litres", cat: "Dairy" },
      { key: /paneer|पनीर/, name: "Fresh Paneer", qty: "200 g", cat: "Dairy" },
      { key: /curd|yogurt|दही/, name: "Fresh Curd", qty: "400 g", cat: "Dairy" },
      { key: /dal|दाल/, name: "Yellow Moong Dal", qty: "1 kg", cat: "Pantry & Spices" },
      { key: /rice|चावल/, name: "Basmati / Daily Rice", qty: "2 kg", cat: "Pantry & Spices" },
      { key: /bread|ब्रेड/, name: "Whole Wheat Bread", qty: "1 loaf", cat: "Snacks & Bakery" },
    ];
    for (const entry of dictionary) {
      if (entry.key.test(lower)) {
        detected.push({ name: entry.name, quantity: entry.qty, category: entry.cat });
      }
    }
    if (detected.length === 0) {
      detected.push(
        { name: "Mixed Seasonal Vegetables", quantity: "1 kg", category: "Produce" },
        { name: "Fresh Curd & Milk", quantity: "1 pack", category: "Dairy" },
        { name: "Roasted Makhana / Peanuts", quantity: "250 g", category: "Snacks & Bakery" }
      );
    }
    return {
      reply: strings.groceryIntro,
      actionCard: {
        type: "grocery",
        groceries: detected,
      },
    };
  }

  // 2. Routine / family schedule / home organization (checked before kids so "morning routine for kids" matches routine!)
  if (
    /routine|schedule|morning|evening|chore|clean|plan|day|time|रूटीन|सुबह|रুটিন|அட்டவணை|దినచర్య|दिनचर्या|રોજ|rutina|روتين/.test(
      lower
    )
  ) {
    return {
      reply: strings.routineIntro,
      actionCard: {
        type: "routine",
        routines: [
          {
            title: "10-min silent morning chai/water + plan top 3 priorities",
            timeOfDay: "morning",
            durationMinutes: 10,
            tip: "Start calm before checking messages.",
          },
          {
            title: "15-min speed tiffin & breakfast assembly (use pre-chopped box)",
            timeOfDay: "morning",
            durationMinutes: 15,
            tip: "Kids fill their own water bottles!",
          },
          {
            title: "20-min focused homework + snack break",
            timeOfDay: "evening",
            durationMinutes: 20,
            tip: "Use HomeSathi Kids Studio quiz as a fun reward.",
          },
          {
            title: "10-min family kitchen & toy reset before sleep",
            timeOfDay: "night",
            durationMinutes: 10,
            tip: "Play a favorite song while everyone tidies together.",
          },
        ],
      },
    };
  }

  // 3. Kids teaching / homework / story / quiz intent
  if (
    /kid|child|teach|homework|story|quiz|math|fraction|science|plant|money|बच्च|कहानी|पढ़|গল্প|குழந்தை|పిల్లల|मुलां|બાળક|niñ|enfant|أطفال/.test(
      lower
    )
  ) {
    let chosen = KIDS_LESSONS_PRESETS[0];
    if (/plant|nature|science|story|कहानी|গল্প|கதை|కథ|गोष्ट|વાર્તા|cuento|قصة|histoire/.test(lower)) {
      chosen = KIDS_LESSONS_PRESETS[1];
    } else if (/money|saving|habit|9|10|11|12/.test(lower)) {
      chosen = KIDS_LESSONS_PRESETS[2];
    }
    return {
      reply: `${strings.kidsIntro}\n\n(${langMeta.nativeName} voice mode ready — tap "Read Aloud" on the card!)`,
      actionCard: {
        type: "kids",
        kidsLesson: chosen,
      },
    };
  }

  // 4. Cooking / leftovers / tiffin / dinner / food
  if (
    /cook|recipe|food|dinner|lunch|breakfast|tiffin|leftover|rice|roti|dal|khichdi|snack|खाना|रेसिपी|बची|रोटी|टिफिन|রান্না|টিফিন|சமையல்|டிபன்|వంట|టిఫిన్|स्वयंपाक|डबा|રસોઈ|નાસ્તો|receta|cocina|وصفة|طبخ|recette/.test(
      lower
    )
  ) {
    let recipe = STARTER_RECIPES[0];
    if (/leftover|rice|roti|बची|বাসি|மீத|మిగిలిన|उरले|વધેલી|sobras|متبقية|restes/.test(lower)) {
      recipe = STARTER_RECIPES[1];
    } else if (/dinner|khichdi|comfort|one-pot|रात|dal/.test(lower)) {
      recipe = STARTER_RECIPES[2];
    }
    return {
      reply: `${strings.cookIntro} (${dietPreference} friendly)`,
      actionCard: {
        type: "recipe",
        recipe,
      },
    };
  }

  // 5. General warm response
  return {
    reply: `${strings.generalIntro}\n\nTip: Try asking for a "15-min tiffin recipe", "leftover rice ideas", "teach fractions to my 7-year-old", or "calm morning routine" — or tap the microphone to speak in ${langMeta.nativeName}!`,
  };
}
