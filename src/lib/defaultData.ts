import {
  ExpenseEntry,
  GroceryItem,
  HealthFilterTag,
  KidsLessonCard,
  MealPlanDay,
  PantryStaple,
  RecipeData,
  RoutineItem,
} from "./types";

export const HEALTH_FILTER_OPTIONS: HealthFilterTag[] = [
  "High-Protein Kids",
  "Low-Oil / Diabetic-Friendly",
  "Fasting / Vrat",
  "No Onion-Garlic",
  "Quick < 20 Min",
];

export const DEFAULT_WEEKLY_MEAL_PLAN: MealPlanDay[] = [
  { day: "Monday", breakfast: "Vegetable Poha & Curd", tiffin: "Moong Dal Chilla Roll", dinner: "Dal Tadka, Jeera Rice & Bhindi" },
  { day: "Tuesday", breakfast: "Suji Upma with Peanuts", tiffin: "Paneer & Spinach Paratha", dinner: "Rajma Chawal & Cucumber Salad" },
  { day: "Wednesday", breakfast: "Oats Idli & Coconut Chutney", tiffin: "Sweet Corn Veggie Sandwich", dinner: "Palak Paneer & Phulkas" },
  { day: "Thursday", breakfast: "Besan Cheela with Mint Dip", tiffin: "Pulao & Boondi Raita", dinner: "Mixed Veg Khichdi & Papad" },
  { day: "Friday", breakfast: "Aloo Paratha & Homemade Curd", tiffin: "Paneer Bhurji Kathi Roll", dinner: "Chana Masala & Whole Wheat Roti" },
  { day: "Saturday", breakfast: "Masala Dosa & Sambar", tiffin: "Fruit & Makhana Chaat", dinner: "Pav Bhaji (Home Style)" },
  { day: "Sunday", breakfast: "Stuffed Methi Thepla & Tea", tiffin: "Family Brunch Day", dinner: "One-Pot Veg Biryani & Raita" },
];

const daysAgoIso = (days: number) =>
  new Date(Date.now() - days * 86400000).toISOString();

export const DEFAULT_PANTRY_STAPLES: PantryStaple[] = [
  {
    id: "st1",
    name: "Whole Wheat Atta (10 kg)",
    quantity: "10 kg bag",
    category: "Pantry & Spices",
    cycleDays: 20,
    lastRestockedIso: daysAgoIso(19), // Due soon!
  },
  {
    id: "st2",
    name: "Fresh Milk",
    quantity: "2 litres",
    category: "Dairy",
    cycleDays: 2,
    lastRestockedIso: daysAgoIso(2), // Due today!
    isPerishable: true,
  },
  {
    id: "st3",
    name: "Fresh Paneer",
    quantity: "200 g",
    category: "Dairy",
    cycleDays: 3,
    lastRestockedIso: daysAgoIso(3), // Check freshness!
    isPerishable: true,
  },
  {
    id: "st4",
    name: "Cooking Gas / Fuel Check",
    quantity: "1 cylinder",
    category: "Household",
    cycleDays: 45,
    lastRestockedIso: daysAgoIso(30),
  },
  {
    id: "st5",
    name: "Toor & Moong Dal",
    quantity: "2 kg",
    category: "Pantry & Spices",
    cycleDays: 25,
    lastRestockedIso: daysAgoIso(12),
  },
];

export const STARTER_RECIPES: RecipeData[] = [
  {
    id: "moong-chilla",
    title: "Crispy Moong Dal Veggie Chilla (Kids Tiffin)",
    prepTime: "15 mins",
    servings: 4,
    tags: ["High Protein", "15-Min", "Tiffin Friendly"],
    ingredients: [
      { item: "Yellow Moong Dal (soaked 2h or instant flour)", qty: 1, unit: "cup", category: "Pantry & Spices" },
      { item: "Finely grated carrot", qty: 0.5, unit: "cup", category: "Produce" },
      { item: "Finely chopped spinach", qty: 0.5, unit: "cup", category: "Produce" },
      { item: "Grated paneer", qty: 50, unit: "g", category: "Dairy" },
      { item: "Cumin seeds & turmeric", qty: 0.5, unit: "tsp", category: "Pantry & Spices" },
      { item: "Ghee or cold-pressed oil", qty: 2, unit: "tsp", category: "Pantry & Spices" },
    ],
    steps: [
      {
        instruction: "Blend soaked moong dal with a pinch of ginger, cumin, turmeric, and 1/4 cup water into a smooth pouring batter.",
        timerMinutes: 2,
        timerLabel: "Blend batter",
      },
      {
        instruction: "Fold in grated carrot, chopped spinach, salt, and crumbled paneer so kids get hidden veggies and protein.",
      },
      {
        instruction: "Heat a non-stick tawa on medium flame and brush lightly with ghee. Pour a ladleful and spread gently.",
        timerMinutes: 2,
        timerLabel: "Heat tawa",
      },
      {
        instruction: "Cook each side for 2 minutes until golden crisp. Roll up with mint chutney or ketchup for easy tiffin bites!",
        timerMinutes: 4,
        timerLabel: "Cook chillas",
      },
    ],
  },
  {
    id: "leftover-rice-cutlet",
    title: "Leftover Rice & Veggie Crispy Cutlets",
    prepTime: "18 mins",
    servings: 4,
    tags: ["Zero Waste", "Evening Snack", "Kids Love It"],
    ingredients: [
      { item: "Leftover cooked rice", qty: 2, unit: "cups", category: "Pantry & Spices" },
      { item: "Boiled & mashed potato", qty: 1, unit: "medium", category: "Produce" },
      { item: "Finely chopped capsicum & onion", qty: 0.5, unit: "cup", category: "Produce" },
      { item: "Curd (yogurt) for binding", qty: 2, unit: "tbsp", category: "Dairy" },
      { item: "Roasted semolina (suji) for coating", qty: 3, unit: "tbsp", category: "Pantry & Spices" },
    ],
    steps: [
      {
        instruction: "Mash the leftover cooked rice lightly with your hands or a spoon, then mix in boiled potato and curd.",
      },
      {
        instruction: "Add chopped veggies, mild spices (chaat masala, cumin powder, salt), and shape into flat round tikkis.",
      },
      {
        instruction: "Coat both sides lightly in roasted suji for extra crunch without deep frying.",
      },
      {
        instruction: "Shallow fry on a tawa with 1 tsp oil per batch for 3 minutes per side until golden brown.",
        timerMinutes: 6,
        timerLabel: "Crisp cutlets",
      },
    ],
  },
  {
    id: "one-pot-dal-khichdi",
    title: "Comfort One-Pot Vegetable Dal Khichdi",
    prepTime: "20 mins",
    servings: 4,
    tags: ["One-Pot", "Comfort Dinner", "Healthy"],
    ingredients: [
      { item: "Rice + Yellow Moong Dal (1:1)", qty: 1, unit: "cup", category: "Pantry & Spices" },
      { item: "Mixed veggies (peas, carrot, beans)", qty: 1, unit: "cup", category: "Produce" },
      { item: "Tomato chopped", qty: 1, unit: "medium", category: "Produce" },
      { item: "Ghee", qty: 1, unit: "tbsp", category: "Dairy" },
      { item: "Cumin, hing (asafoetida), turmeric", qty: 0.5, unit: "tsp", category: "Pantry & Spices" },
    ],
    steps: [
      {
        instruction: "Wash rice and moong dal together twice and soak for 10 minutes while chopping veggies.",
        timerMinutes: 10,
        timerLabel: "Soak rice & dal",
      },
      {
        instruction: "In a pressure cooker, heat ghee, crackle cumin and hing, then sauté veggies and tomato for 2 minutes.",
        timerMinutes: 2,
        timerLabel: "Sauté aromatics",
      },
      {
        instruction: "Add drained rice-dal, turmeric, salt, and 3.5 cups warm water. Pressure cook for 3 whistles on medium flame.",
        timerMinutes: 8,
        timerLabel: "Pressure cook",
      },
      {
        instruction: "Let pressure release naturally. Top with a dollop of fresh ghee and serve with curd or papad.",
      },
    ],
  },
];

export const PANTRY_INGREDIENTS: string[] = [
  "Cooked Rice",
  "Roti / Chapati",
  "Potatoes",
  "Tomatoes",
  "Onions",
  "Spinach",
  "Paneer",
  "Eggs",
  "Moong Dal",
  "Curd / Yogurt",
  "Bread",
  "Carrot & Peas",
  "Besan (Gram Flour)",
  "Milk",
];

export const KIDS_LESSONS_PRESETS: KidsLessonCard[] = [
  {
    title: "Kitchen Fractions with Roti & Pizza",
    ageGroup: "6-8",
    subject: "Math",
    storyOrExplanation:
      "Imagine we have 1 warm round roti. When we fold it cleanly in half and cut it, we get 2 equal pieces — each piece is 1/2 (one-half)! Cut each half again, and now 4 family members get 1/4 (one-quarter) each. Fractions are simply fair sharing!",
    parentTip:
      "Next time you serve parathas, apples, or sandwiches, ask your child: 'If we share this equally among 3 people, what fraction does each person get?'",
    quizQuestion: {
      question: "Mom cuts 1 apple into 4 equal slices and gives 1 slice to Aarav. How much of the apple did Aarav get?",
      options: ["1/2 (Half)", "1/4 (One Quarter)", "1/3 (One Third)"],
      correctIndex: 1,
      encouragement: "Superstar! 1 out of 4 equal pieces is 1/4!",
    },
  },
  {
    title: "Why Do Plants Drink Water? (Story)",
    ageGroup: "3-5",
    subject: "Nature & Science",
    storyOrExplanation:
      "Meet Pip the little Tulsi plant! Pip doesn't have a mouth like us, so how does Pip drink water? Pip uses tiny underground straws called ROOTS! When you water the soil, Pip's roots sip it up, send it through the green stem elevator, and make all the leaves dance happily in the sunshine.",
    parentTip:
      "Let your child water one potted plant each morning and point out the soil, stem, and leaves together.",
    quizQuestion: {
      question: "Which part of a plant acts like tiny straws to drink water from the soil?",
      options: ["The Roots", "The Flowers", "The Clouds"],
      correctIndex: 0,
      encouragement: "Yay! Roots sip water just like tiny underground straws!",
    },
  },
  {
    title: "The Magic of Savings Jar (Money Smarts)",
    ageGroup: "9-12",
    subject: "Life Skills",
    storyOrExplanation:
      "Every coin or note can have three jobs: SPEND (things we need today), SAVE (for a bigger goal later), and SHARE (helping someone or gifting). Even saving 10% of pocket money every week grows silently like a tree!",
    parentTip:
      "Give your child 3 labeled mason jars or envelopes and let them decide a realistic 4-week savings goal.",
    quizQuestion: {
      question: "If you get 100 rupees and put 20% into your Savings Jar, how much are you saving?",
      options: ["10 rupees", "20 rupees", "50 rupees"],
      correctIndex: 1,
      encouragement: "Awesome math! 20% of 100 is 20!",
    },
  },
];

export const DEFAULT_ROUTINES: RoutineItem[] = [
  {
    id: "r1",
    title: "Warm water + 5-min quiet stretch before house wakes up",
    timeSlot: "morning",
    timeLabel: "6:15 AM",
    assignee: "Me",
    done: false,
    durationMin: 10,
  },
  {
    id: "r2",
    title: "Prep school tiffins & breakfast + refill water bottles",
    timeSlot: "morning",
    timeLabel: "7:00 AM",
    assignee: "Me",
    done: false,
    durationMin: 35,
  },
  {
    id: "r3",
    title: "Kids pack school bags & shoes by the door",
    timeSlot: "morning",
    timeLabel: "7:45 AM",
    assignee: "Kids",
    done: false,
    durationMin: 10,
  },
  {
    id: "r4",
    title: "15-min kitchen reset & soak dal/pulses for dinner",
    timeSlot: "afternoon",
    timeLabel: "1:30 PM",
    assignee: "Me",
    done: false,
    durationMin: 15,
  },
  {
    id: "r5",
    title: "Kids homework & reading corner (screen-free 30 mins)",
    timeSlot: "evening",
    timeLabel: "5:00 PM",
    assignee: "Family",
    done: false,
    durationMin: 30,
  },
  {
    id: "r6",
    title: "10-min toy & living room tidy-up together before bed",
    timeSlot: "night",
    timeLabel: "8:45 PM",
    assignee: "Family",
    done: false,
    durationMin: 10,
  },
];

export const DEFAULT_GROCERIES: GroceryItem[] = [
  { id: "g1", name: "Fresh Spinach & Coriander", quantity: "2 bunches", category: "Produce", checked: false },
  { id: "g2", name: "Tomatoes & Onions", quantity: "1 kg each", category: "Produce", checked: false },
  { id: "g3", name: "Full Cream Milk", quantity: "2 litres", category: "Dairy", checked: false },
  { id: "g4", name: "Fresh Paneer", quantity: "200 g", category: "Dairy", checked: false },
  { id: "g5", name: "Yellow Moong Dal", quantity: "1 kg", category: "Pantry & Spices", checked: false },
];

export const DEFAULT_EXPENSES: ExpenseEntry[] = [
  { id: "e1", title: "Weekly fresh vegetables & fruits", amount: 640, category: "Groceries", date: "Today" },
  { id: "e2", title: "Milk, curd & paneer", amount: 280, category: "Dairy & Fresh", date: "Today" },
  { id: "e3", title: "Kids craft & notebook pack", amount: 190, category: "Kids & School", date: "Yesterday" },
];

export const INNOVATIVE_IDEAS = [
  {
    id: "sunday-prep",
    title: "90-Minute Sunday Base Prep",
    badge: "Time Saver",
    summary: "Cut morning cooking time in half by prepping 3 multi-purpose bases once a week.",
    steps: [
      "Boil & peel 6 potatoes or soak/boil 1 batch of chickpeas for instant curries & snacks.",
      "Make 1 jar of ginger-garlic paste + 1 batch of onion-tomato masala base (lasts 5 days in fridge).",
      "Wash, dry, and wrap coriander/curry leaves in a dry paper towel inside an airtight box.",
    ],
  },
  {
    id: "kids-reward-jar",
    title: "Screen-Free Star Jar System",
    badge: "Parenting Hack",
    summary: "Turn daily chores and reading into an exciting family game without nagging.",
    steps: [
      "Every finished homework or toy-tidy earns 1 Star on HomeSathi Kids Studio.",
      "5 Stars = Pick Friday night's family movie or favorite homemade snack!",
      "10 Stars = Weekend park picnic or 1 special craft kit.",
    ],
  },
  {
    id: "home-micro-biz",
    title: "Homemaker Micro-Income Ideas (From Home)",
    badge: "Empowerment",
    summary: "Turn your existing kitchen or teaching strengths into flexible income on your schedule.",
    steps: [
      "Healthy Kids Tiffin / Homemade Spice Mixes for busy working neighbors in your apartment/street.",
      "Evening Phonics or Homework Club for 3–4 neighborhood kids (using HomeSathi quizzes!).",
      "WhatsApp Catalog of homemade pickles, festive snacks, or crochet/craft gifts.",
    ],
  },
  {
    id: "zero-waste-kitchen",
    title: "Zero-Waste Kitchen Loop",
    badge: "Eco & Budget",
    summary: "Save ₹1,500–₹3,000/month by rescuing leftovers and vegetable scraps creatively.",
    steps: [
      "Stale bread ends -> toast into garlic croutons or blend into cutlet crumbs.",
      "Leftover dal -> knead directly into wheat dough for protein-rich parathas!",
      "Sour curd -> use in kadhi, dhokla, or crispy veggie chilla batter.",
    ],
  },
];
