import type { ComponentProps, FC } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpDown,
  BookOpen,
  Building2,
  CalendarDays,
  ChartColumn,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CircleAlert,
  CircleCheck,
  CirclePlus,
  Cloud,
  Database,
  Download,
  FileCode,
  FileSpreadsheet,
  FileText,
  Files,
  Image,
  Info,
  Layers,
  LayoutGrid,
  LayoutList,
  Library,
  Link,
  ListOrdered,
  LoaderCircle,
  Menu,
  Minus,
  Pen,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  SlidersHorizontal,
  Star,
  Trash2,
  TriangleAlert,
  Upload,
  User,
  Users,
  WandSparkles,
  X,
  type LucideIcon,
} from 'lucide-react';

const ICONS = {
  'arrow-down': ArrowDown,
  'arrow-left': ArrowLeft,
  'arrow-right': ArrowRight,
  'arrow-up': ArrowUp,
  sort: ArrowUpDown,
  book: BookOpen,
  building: Building2,
  calendar: CalendarDays,
  chart: ChartColumn,
  check: Check,
  'chevron-down': ChevronDown,
  'chevron-left': ChevronLeft,
  'chevron-right': ChevronRight,
  'chevron-up': ChevronUp,
  alert: CircleAlert,
  success: CircleCheck,
  'circle-plus': CirclePlus,
  cloud: Cloud,
  database: Database,
  download: Download,
  json: FileCode,
  sheet: FileSpreadsheet,
  file: FileText,
  files: Files,
  image: Image,
  index: ListOrdered,
  info: Info,
  layers: Layers,
  grid: LayoutGrid,
  list: LayoutList,
  library: Library,
  link: Link,
  loader: LoaderCircle,
  menu: Menu,
  minus: Minus,
  pen: Pen,
  plus: Plus,
  refresh: RefreshCw,
  restore: RotateCcw,
  save: Save,
  search: Search,
  sliders: SlidersHorizontal,
  star: Star,
  trash: Trash2,
  warning: TriangleAlert,
  upload: Upload,
  user: User,
  users: Users,
  wand: WandSparkles,
  close: X,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof ICONS;
export type IconSize = 16 | 20 | 28;

type IconProps = Omit<ComponentProps<'svg'>, 'ref'> & { name: IconName; size?: IconSize };

/** The one linear icon family: a 1.5 px stroke at every size, and three sizes. */
export const Icon: FC<IconProps> = ({ name, size = 20, className = '', ...props }) => {
  const Glyph = ICONS[name];
  return (
    <Glyph
      size={size}
      strokeWidth={36 / size}
      fill={name === 'star' ? 'currentColor' : 'none'}
      className={`ds-i ${className}`}
      aria-hidden="true"
      {...props}
    />
  );
};
