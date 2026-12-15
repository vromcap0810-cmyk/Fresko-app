import {
  Apple,
  Archive,
  Award,
  BookOpen,
  Camera,
  Carrot,
  ChefHat,
  Cherry,
  Citrus,
  Clock,
  Compass,
  Croissant,
  Crown,
  Egg,
  Fish,
  Flame,
  Gem,
  Heart,
  Home,
  Hourglass,
  IceCreamCone,
  Image,
  Layers,
  Leaf,
  ListChecks,
  Medal,
  Milk,
  Pin,
  Pizza,
  Receipt,
  Recycle,
  Search,
  ShieldCheck,
  ShoppingBag,
  ShoppingBasket,
  ShoppingCart,
  SlidersHorizontal,
  Snowflake,
  Soup,
  Sparkles,
  Sprout,
  Star,
  Thermometer,
  Timer,
  Trophy,
  Users,
  Utensils,
  UtensilsCrossed,
  Wheat,
  Wine,
  Zap,
} from 'lucide-react';

export function MagnetBadgeIcon({
  iconKey,
  className = 'w-4 h-4',
}: {
  iconKey: string;
  className?: string;
}) {
  switch (iconKey) {
    case 'apple':
      return <Apple className={className} />;
    case 'carrot':
      return <Carrot className={className} />;
    case 'shopping-basket':
      return <ShoppingBasket className={className} />;
    case 'citrus':
      return <Citrus className={className} />;
    case 'croissant':
      return <Croissant className={className} />;
    case 'cherry':
      return <Cherry className={className} />;
    case 'pizza':
      return <Pizza className={className} />;
    case 'egg':
      return <Egg className={className} />;
    case 'fish':
      return <Fish className={className} />;
    case 'star':
      return <Star className={className} />;
    case 'milk':
      return <Milk className={className} />;
    case 'wine':
      return <Wine className={className} />;
    case 'snowflake':
      return <Snowflake className={className} />;
    case 'wheat':
      return <Wheat className={className} />;
    case 'compass':
      return <Compass className={className} />;
    case 'camera':
      return <Camera className={className} />;
    case 'image':
      return <Image className={className} />;
    case 'zap':
      return <Zap className={className} />;
    case 'ice-cream-cone':
      return <IceCreamCone className={className} />;
    case 'archive':
      return <Archive className={className} />;
    case 'utensils':
      return <Utensils className={className} />;
    case 'leaf':
      return <Leaf className={className} />;
    case 'utensils-crossed':
      return <UtensilsCrossed className={className} />;
    case 'recycle':
      return <Recycle className={className} />;
    case 'heart':
      return <Heart className={className} />;
    case 'sprout':
      return <Sprout className={className} />;
    case 'trophy':
      return <Trophy className={className} />;
    case 'shield-check':
      return <ShieldCheck className={className} />;
    case 'hourglass':
      return <Hourglass className={className} />;
    case 'medal':
      return <Medal className={className} />;
    case 'chef-hat':
      return <ChefHat className={className} />;
    case 'flame':
      return <Flame className={className} />;
    case 'book-open':
      return <BookOpen className={className} />;
    case 'sparkles':
      return <Sparkles className={className} />;
    case 'timer':
      return <Timer className={className} />;
    case 'clock':
      return <Clock className={className} />;
    case 'soup':
      return <Soup className={className} />;
    case 'award':
      return <Award className={className} />;
    case 'shopping-cart':
      return <ShoppingCart className={className} />;
    case 'shopping-bag':
      return <ShoppingBag className={className} />;
    case 'receipt':
      return <Receipt className={className} />;
    case 'list-checks':
      return <ListChecks className={className} />;
    case 'search':
      return <Search className={className} />;
    case 'thermometer':
      return <Thermometer className={className} />;
    case 'home':
      return <Home className={className} />;
    case 'users':
      return <Users className={className} />;
    case 'sliders':
      return <SlidersHorizontal className={className} />;
    case 'layers':
      return <Layers className={className} />;
    case 'pin':
      return <Pin className={className} />;
    case 'gem':
      return <Gem className={className} />;
    case 'crown':
      return <Crown className={className} />;
    default:
      return <Award className={className} />;
  }
}
