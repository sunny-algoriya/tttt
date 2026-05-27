/**
 * Centralized mapping from backend "semantic" icon keys to actual lucide-react
 * components. The backend stores tokens like "car", "food", "salary" and
 * the frontend is the single source of truth for what each token renders as.
 *
 * Add new entries here — never resolve icons by interpolating the string from
 * the API into a className or rendering arbitrary names directly.
 */
import {
  Baby,
  Banknote,
  BedDouble,
  Bike,
  Book,
  BookOpen,
  Briefcase,
  Building2,
  Bus,
  Cake,
  Car,
  Clapperboard,
  Coffee,
  CreditCard,
  Dog,
  DollarSign,
  Droplet,
  Dumbbell,
  Film,
  Flame,
  Flower2,
  Fuel,
  Gamepad2,
  Gift,
  Globe,
  GraduationCap,
  Hammer,
  Heart,
  HeartPulse,
  Home,
  Hospital,
  KeyRound,
  Landmark,
  Laptop,
  Leaf,
  Lightbulb,
  Map,
  Music,
  Package,
  Palette,
  PartyPopper,
  PawPrint,
  Phone,
  PiggyBank,
  Pill,
  Plane,
  PlaneTakeoff,
  Receipt,
  Scissors,
  Shirt,
  ShoppingBag,
  ShoppingBasket,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Sprout,
  Stethoscope,
  Sun,
  Tag,
  Train,
  TrendingUp,
  Tv,
  Umbrella,
  User,
  Users,
  Utensils,
  UtensilsCrossed,
  Wallet,
  Wifi,
  Wine,
  Wrench,
  Zap,
} from "lucide-react";

export const ICON_MAP = {
  // ---- Food & drink ----
  food: Utensils,
  restaurant: UtensilsCrossed,
  groceries: ShoppingBasket,
  snacks: Cake,
  coffee: Coffee,
  drinks: Wine,

  // ---- Transport ----
  transport: Car,
  car: Car,
  bus: Bus,
  train: Train,
  bike: Bike,
  taxi: Car,
  fuel: Fuel,
  travel: Map,
  flight: PlaneTakeoff,
  plane: Plane,
  hotel: BedDouble,

  // ---- Home & bills ----
  home: Home,
  rent: KeyRound,
  electricity: Zap,
  water: Droplet,
  gas: Flame,
  internet: Wifi,
  phone: Phone,
  mobile: Smartphone,
  bills: Receipt,
  maintenance: Wrench,
  tools: Hammer,
  utilities: Lightbulb,

  // ---- Shopping & lifestyle ----
  shopping: ShoppingBag,
  cart: ShoppingCart,
  clothes: Shirt,
  electronics: Laptop,
  gift: Gift,
  beauty: Scissors,
  art: Palette,
  party: PartyPopper,

  // ---- Health ----
  health: Heart,
  fitness: Dumbbell,
  pharmacy: Pill,
  hospital: Hospital,
  doctor: Stethoscope,
  wellness: HeartPulse,

  // ---- Entertainment & education ----
  entertainment: Tv,
  music: Music,
  movie: Film,
  cinema: Clapperboard,
  gaming: Gamepad2,
  book: Book,
  reading: BookOpen,
  education: GraduationCap,

  // ---- Work & money ----
  work: Briefcase,
  salary: Banknote,
  income: DollarSign,
  business: Building2,
  investment: TrendingUp,
  savings: PiggyBank,
  bank: Landmark,
  card: CreditCard,
  wallet: Wallet,

  // ---- People & misc ----
  person: User,
  family: Users,
  baby: Baby,
  pet: PawPrint,
  dog: Dog,
  garden: Sprout,
  nature: Leaf,
  flower: Flower2,
  weather: Umbrella,
  sun: Sun,
  world: Globe,
  package: Package,
  sparkles: Sparkles,

  // ---- Fallback ----
  default: Tag,
  tag: Tag,
};

/**
 * Resolve an icon key to a component, with a guaranteed fallback.
 */
export function resolveIcon(key) {
  if (!key) return ICON_MAP.default;
  return ICON_MAP[key] ?? ICON_MAP.default;
}

/**
 * Convenient list of {key, label, Icon} tuples for building icon-picker UIs.
 * Sorted alphabetically; deduplicated by component reference so visually
 * identical entries (e.g. "transport" and "car") collapse to one option.
 */
export const ICON_OPTIONS = (() => {
  const seen = new Set();
  return Object.entries(ICON_MAP)
    .filter(([key, Icon]) => {
      if (key === "default") return false;
      if (seen.has(Icon)) return false;
      seen.add(Icon);
      return true;
    })
    .map(([key, Icon]) => ({
      key,
      label: key.replace(/-|_/g, " "),
      Icon,
    }))
    .sort((a, b) => a.label.localeCompare(b.label));
})();
