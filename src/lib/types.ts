export type AssistantModule =
  | "home"
  | "chat"
  | "kitchen"
  | "kids"
  | "routines"
  | "innovations";

export type LanguageCode =
  | "en-IN"
  | "hi-IN"
  | "bn-IN"
  | "ta-IN"
  | "te-IN"
  | "mr-IN"
  | "gu-IN"
  | "es-ES"
  | "ar-SA"
  | "fr-FR";

export interface LanguageOption {
  code: LanguageCode;
  name: string;
  nativeName: string;
  shortLabel: string;
  rtl?: boolean;
  greeting: string;
  voicePromptPlaceholder: string;
  quickPrompts: {
    label: string;
    prompt: string;
    category: "cooking" | "kids" | "routine" | "idea";
  }[];
}

export interface RecipeStep {
  instruction: string;
  startSeconds?: number;
  timerMinutes?: number;
  timerLabel?: string;
}

export interface VideoSearchResult {
  videoId: string;
  title: string;
  channel: string;
  duration: string;
  thumbnail: string;
  url: string;
}

export interface WebRecipeSource {
  title: string;
  url: string;
  siteName: string;
  snippet: string;
}

export interface RecipeSearchResponse {
  query: string;
  title: string;
  summary: string;
  tips: string[];
  prepTime: string;
  servings: number;
  sourceUrl?: string;
  sourceName?: string;
  ingredients: { item: string; qty: number; unit: string; category: GroceryCategory }[];
  steps: RecipeStep[];
  videos: VideoSearchResult[];
  activeVideoId?: string;
  webSources: WebRecipeSource[];
  transcriptAvailable: boolean;
  mode: string;
}

export interface RecipeData {
  id: string;
  title: string;
  summary?: string;
  prepTime: string;
  servings: number;
  tags: string[];
  videoId?: string;
  sourceName?: string;
  sourceUrl?: string;
  ingredients: { item: string; qty: number; unit: string; category: GroceryCategory }[];
  steps: RecipeStep[];
}

export interface KidsQuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  encouragement: string;
}

export interface KidsLessonCard {
  title: string;
  ageGroup: "3-5" | "6-8" | "9-12";
  subject: string;
  storyOrExplanation: string;
  parentTip: string;
  quizQuestion?: KidsQuizQuestion;
  quizQuestions?: KidsQuizQuestion[];
}

export interface RoutineSuggestion {
  title: string;
  timeOfDay: "morning" | "afternoon" | "evening" | "night";
  durationMinutes: number;
  tip?: string;
}

export type GroceryCategory = "Produce" | "Dairy" | "Pantry & Spices" | "Snacks & Bakery" | "Household";

export interface GroceryItem {
  id: string;
  name: string;
  quantity: string;
  category: GroceryCategory;
  checked: boolean;
}

export interface RoutineItem {
  id: string;
  title: string;
  timeSlot: "morning" | "afternoon" | "evening" | "night";
  timeLabel: string;
  assignee: "Me" | "Kids" | "Partner" | "Family";
  done: boolean;
  durationMin: number;
}

export interface KitchenTimer {
  id: string;
  label: string;
  totalSeconds: number;
  remainingSeconds: number;
  running: boolean;
  finished: boolean;
}

export interface ExpenseEntry {
  id: string;
  title: string;
  amount: number;
  category: "Groceries" | "Dairy & Fresh" | "Kids & School" | "Utilities" | "Home Care";
  date: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  imageUrl?: string;
  timestamp: string;
  language: LanguageCode;
  actionCard?: {
    type: "recipe" | "kids" | "routine" | "grocery";
    recipe?: RecipeData;
    kidsLesson?: KidsLessonCard;
    routines?: RoutineSuggestion[];
    groceries?: { name: string; quantity: string; category: GroceryCategory }[];
  };
}

export interface IdeaPlanData {
  title: string;
  summary: string;
  howToDoIt: string[];
  expectedOutcomes: string[];
  whatToComplete: { task: string; estimatedTime: string }[];
  firstStepToday: string;
}

export interface IdeaChatTurn {
  id: string;
  role: "user" | "assistant";
  message: string;
  plan?: IdeaPlanData;
  language: LanguageCode;
}

export type HealthFilterTag =
  | "High-Protein Kids"
  | "Low-Oil / Diabetic-Friendly"
  | "Fasting / Vrat"
  | "No Onion-Garlic"
  | "Quick < 20 Min";

export interface MealPlanDay {
  day: string;
  breakfast: string;
  tiffin: string;
  dinner: string;
}

export interface PantryStaple {
  id: string;
  name: string;
  quantity: string;
  category: GroceryCategory;
  cycleDays: number;
  lastRestockedIso: string;
  isPerishable?: boolean;
}

export interface AppSettings {
  language: LanguageCode;
  userName: string;
  kidsAges: string;
  dietPreference: "Vegetarian" | "Everything" | "Eggetarian" | "Vegan";
  healthFilters: HealthFilterTag[];
  currencySymbol: string;
  autoSpeakReplies: boolean;
  voiceRate: number;
  voiceEngine: "auto" | "groq" | "browser";
  customApiKey: string;
  customProvider: "auto" | "gemini" | "groq" | "openai";
}
