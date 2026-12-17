/**
 * Local icon set.
 *
 * Replaces `@fluentui/react-icons` with `lucide-react` equivalents while keeping the
 * original Fluent export names (`Add16Regular`, `Star16Filled`, …), so call sites do not
 * change. Size variants of the same base icon share one lucide glyph.
 *
 * Every export renders at `1em` so it follows the surrounding font size and color, and
 * accepts the usual SVG props (`className`, `style`, `aria-label`, …). The Fluent-only
 * `primaryFill` prop is accepted for compatibility and ignored.
 */
import type { ComponentType, CSSProperties } from 'react';
import type { LucideProps } from 'lucide-react';
import {
  AlignLeft,
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowRightLeft,
  Asterisk,
  BadgePercent,
  Beaker,
  Bold,
  BookA,
  BookOpen,
  Braces,
  Broom,
  Calculator,
  Calendar,
  CalendarClock,
  CaseSensitive,
  ChartColumn,
  ChartLine,
  ChartPie,
  Check,
  ChevronDown,
  ChevronRight,
  CircleCheck,
  CircleMinus,
  CirclePercent,
  CircleStop,
  CircleX,
  Clipboard,
  ClipboardList,
  ClipboardPaste,
  ClipboardType,
  Clock,
  Code,
  CodeXml,
  Container,
  Copy,
  Download,
  Eraser,
  Eye,
  EyeOff,
  File,
  FileDown,
  FileKey,
  FileSignature,
  FileText,
  Filter,
  Fingerprint,
  GitBranch,
  GitCompareArrows,
  Globe,
  Hash,
  Heading1,
  Heading2,
  Heading3,
  History,
  Hourglass,
  Image,
  ImagePlus,
  Info,
  Italic,
  Key,
  Keyboard,
  KeyRound,
  Landmark,
  Languages,
  Layers,
  LayoutGrid,
  Lightbulb,
  Link,
  List,
  ListOrdered,
  Lock,
  LockOpen,
  Mail,
  MapPin,
  Minimize2,
  Minus,
  Monitor,
  Menu,
  Network,
  Numbers,
  Paintbrush,
  Palette,
  Pause,
  Percent,
  Phone,
  Pilcrow,
  Play,
  Plug,
  Plus,
  QrCode,
  Quote,
  RefreshCcw,
  RefreshCw,
  RemoveFormatting,
  Repeat,
  RotateCcw,
  RotateCw,
  Ruler,
  Scale,
  Scaling,
  Scissors,
  Search,
  Send,
  Settings,
  Share2,
  Shield,
  ShieldAlert,
  ShieldCheck,
  ShieldKeyhole,
  ShieldLock,
  ShieldQuestion,
  Sigma,
  Smile,
  Sparkles,
  Square,
  SquareCode,
  SquareList,
  SquarePen,
  SquareUser,
  Star,
  Strikethrough,
  SwitchCamera,
  Table,
  Tag,
  Timer,
  Trash2,
  TrendingUp,
  TriangleAlert,
  Type,
  Underline,
  Undo2,
  Upload,
  User,
  VenetianMask,
  Video,
  VideoOff,
  Wand,
  WandSparkles,
  Waypoints,
  Wrench,
  X,
  Zap,
} from 'lucide-react';

/** Props accepted by every local icon component. */
export interface IconProps extends Omit<LucideProps, 'ref'> {
  className?: string;
  style?: CSSProperties;
  'aria-label'?: string;
  /** Fluent icon fill override; lucide icons are stroke based, so this is ignored. */
  primaryFill?: string;
}

function makeIcon(Icon: ComponentType<LucideProps>, displayName: string) {
  const C = ({ style, className, primaryFill: _primaryFill, ...rest }: IconProps) => (
    <Icon
      className={className}
      style={{ width: '1em', height: '1em', flex: 'none', ...style }}
      strokeWidth={1.8}
      aria-hidden={!rest['aria-label']}
      {...rest}
    />
  );
  C.displayName = displayName;
  return C;
}

export const Add16Regular = makeIcon(Plus, 'Add16Regular');
export const AddRegular = makeIcon(Plus, 'AddRegular');
export const AddSubtractCircle16Regular = makeIcon(CirclePercent, 'AddSubtractCircle16Regular');
export const ArrowClockwise16Regular = makeIcon(RotateCw, 'ArrowClockwise16Regular');
export const ArrowClockwiseRegular = makeIcon(RotateCw, 'ArrowClockwiseRegular');
export const ArrowCounterclockwise16Regular = makeIcon(RotateCcw, 'ArrowCounterclockwise16Regular');
export const ArrowCounterclockwiseRegular = makeIcon(RotateCcw, 'ArrowCounterclockwiseRegular');
export const ArrowDownload16Regular = makeIcon(Download, 'ArrowDownload16Regular');
export const ArrowDownloadRegular = makeIcon(Download, 'ArrowDownloadRegular');
export const ArrowLeft16Regular = makeIcon(ArrowLeft, 'ArrowLeft16Regular');
export const ArrowMinimizeRegular = makeIcon(Minimize2, 'ArrowMinimizeRegular');
export const ArrowRepeatAll16Regular = makeIcon(Repeat, 'ArrowRepeatAll16Regular');
export const ArrowResetRegular = makeIcon(RefreshCcw, 'ArrowResetRegular');
export const ArrowRight16Regular = makeIcon(ArrowRight, 'ArrowRight16Regular');
export const ArrowSwap16Regular = makeIcon(ArrowLeftRight, 'ArrowSwap16Regular');
export const ArrowSwapRegular = makeIcon(ArrowLeftRight, 'ArrowSwapRegular');
export const ArrowSync16Regular = makeIcon(RefreshCw, 'ArrowSync16Regular');
export const ArrowSyncRegular = makeIcon(RefreshCw, 'ArrowSyncRegular');
export const ArrowTrending16Regular = makeIcon(TrendingUp, 'ArrowTrending16Regular');
export const ArrowUndo16Regular = makeIcon(Undo2, 'ArrowUndo16Regular');
export const ArrowUndoRegular = makeIcon(Undo2, 'ArrowUndoRegular');
export const ArrowUpload16Regular = makeIcon(Upload, 'ArrowUpload16Regular');
export const ArrowUploadRegular = makeIcon(Upload, 'ArrowUploadRegular');
export const BeakerRegular = makeIcon(Beaker, 'BeakerRegular');
export const BookLetter20Regular = makeIcon(BookA, 'BookLetter20Regular');
export const BookLetterRegular = makeIcon(BookA, 'BookLetterRegular');
export const BookOpenRegular = makeIcon(BookOpen, 'BookOpenRegular');
export const Braces16Regular = makeIcon(Braces, 'Braces16Regular');
export const BracesRegular = makeIcon(Braces, 'BracesRegular');
export const BranchCompareRegular = makeIcon(GitCompareArrows, 'BranchCompareRegular');
export const BranchRegular = makeIcon(GitBranch, 'BranchRegular');
export const Broom16Regular = makeIcon(Broom, 'Broom16Regular');
export const BroomRegular = makeIcon(Broom, 'BroomRegular');
export const BuildingBankRegular = makeIcon(Landmark, 'BuildingBankRegular');
export const Calculator16Regular = makeIcon(Calculator, 'Calculator16Regular');
export const CalculatorRegular = makeIcon(Calculator, 'CalculatorRegular');
export const CalendarClock16Regular = makeIcon(CalendarClock, 'CalendarClock16Regular');
export const CalendarClockRegular = makeIcon(CalendarClock, 'CalendarClockRegular');
export const CalendarLtr16Regular = makeIcon(Calendar, 'CalendarLtr16Regular');
export const CalendarLtrRegular = makeIcon(Calendar, 'CalendarLtrRegular');
export const CameraSwitchRegular = makeIcon(SwitchCamera, 'CameraSwitchRegular');
export const Checkmark16Regular = makeIcon(Check, 'Checkmark16Regular');
export const CheckmarkCircleRegular = makeIcon(CircleCheck, 'CheckmarkCircleRegular');
export const CheckmarkRegular = makeIcon(Check, 'CheckmarkRegular');
export const ChevronDown16Regular = makeIcon(ChevronDown, 'ChevronDown16Regular');
export const ChevronRight16Regular = makeIcon(ChevronRight, 'ChevronRight16Regular');
export const ClipboardCode16Regular = makeIcon(ClipboardList, 'ClipboardCode16Regular');
export const ClipboardPaste16Regular = makeIcon(ClipboardPaste, 'ClipboardPaste16Regular');
export const ClipboardRegular = makeIcon(Clipboard, 'ClipboardRegular');
export const ClipboardTextLtr16Regular = makeIcon(ClipboardType, 'ClipboardTextLtr16Regular');
export const Clock16Regular = makeIcon(Clock, 'Clock16Regular');
export const ClockRegular = makeIcon(Clock, 'ClockRegular');
export const Code16Regular = makeIcon(Code, 'Code16Regular');
export const CodeBlockEditRegular = makeIcon(SquarePen, 'CodeBlockEditRegular');
export const CodeBlockRegular = makeIcon(SquareCode, 'CodeBlockRegular');
export const CodeRegular = makeIcon(Code, 'CodeRegular');
export const CodeText16Regular = makeIcon(CodeXml, 'CodeText16Regular');
export const CodeTextRegular = makeIcon(CodeXml, 'CodeTextRegular');
export const Color16Regular = makeIcon(Palette, 'Color16Regular');
export const ColorRegular = makeIcon(Palette, 'ColorRegular');
export const ConvertRangeRegular = makeIcon(ArrowRightLeft, 'ConvertRangeRegular');
export const Copy16Regular = makeIcon(Copy, 'Copy16Regular');
export const CopyRegular = makeIcon(Copy, 'CopyRegular');
export const CubeMultipleRegular = makeIcon(Container, 'CubeMultipleRegular');
export const CutRegular = makeIcon(Scissors, 'CutRegular');
export const DataBarVertical16Regular = makeIcon(ChartColumn, 'DataBarVertical16Regular');
export const DataPie16Regular = makeIcon(ChartPie, 'DataPie16Regular');
export const DataTrending16Regular = makeIcon(ChartLine, 'DataTrending16Regular');
export const Delete16Regular = makeIcon(Trash2, 'Delete16Regular');
export const DeleteRegular = makeIcon(Trash2, 'DeleteRegular');
export const DesktopRegular = makeIcon(Monitor, 'DesktopRegular');
export const Dismiss16Regular = makeIcon(X, 'Dismiss16Regular');
export const DismissCircleRegular = makeIcon(CircleX, 'DismissCircleRegular');
export const DismissRegular = makeIcon(X, 'DismissRegular');
export const DocumentArrowDown16Regular = makeIcon(FileDown, 'DocumentArrowDown16Regular');
export const DocumentKeyRegular = makeIcon(FileKey, 'DocumentKeyRegular');
export const DocumentPdfRegular = makeIcon(FileText, 'DocumentPdfRegular');
export const DocumentRegular = makeIcon(File, 'DocumentRegular');
export const DocumentSignatureRegular = makeIcon(FileSignature, 'DocumentSignatureRegular');
export const DocumentText16Regular = makeIcon(FileText, 'DocumentText16Regular');
export const DocumentTextRegular = makeIcon(FileText, 'DocumentTextRegular');
export const EmojiRegular = makeIcon(Smile, 'EmojiRegular');
export const EraserRegular = makeIcon(Eraser, 'EraserRegular');
export const Eye16Regular = makeIcon(Eye, 'Eye16Regular');
export const EyeOffRegular = makeIcon(EyeOff, 'EyeOffRegular');
export const EyeRegular = makeIcon(Eye, 'EyeRegular');
export const Filter16Regular = makeIcon(Filter, 'Filter16Regular');
export const FingerprintRegular = makeIcon(Fingerprint, 'FingerprintRegular');
export const Flash16Regular = makeIcon(Zap, 'Flash16Regular');
export const Globe16Regular = makeIcon(Globe, 'Globe16Regular');
export const GlobeRegular = makeIcon(Globe, 'GlobeRegular');
export const Grid16Filled = makeIcon(LayoutGrid, 'Grid16Filled');
export const History16Regular = makeIcon(History, 'History16Regular');
export const Hourglass16Regular = makeIcon(Hourglass, 'Hourglass16Regular');
export const Image16Regular = makeIcon(Image, 'Image16Regular');
export const ImageAddRegular = makeIcon(ImagePlus, 'ImageAddRegular');
export const ImageRegular = makeIcon(Image, 'ImageRegular');
export const IncognitoRegular = makeIcon(VenetianMask, 'IncognitoRegular');
export const Info16Regular = makeIcon(Info, 'Info16Regular');
export const InfoRegular = makeIcon(Info, 'InfoRegular');
export const Key16Regular = makeIcon(Key, 'Key16Regular');
export const KeyMultipleRegular = makeIcon(KeyRound, 'KeyMultipleRegular');
export const KeyRegular = makeIcon(Key, 'KeyRegular');
export const KeyboardRegular = makeIcon(Keyboard, 'KeyboardRegular');
export const Lightbulb16Regular = makeIcon(Lightbulb, 'Lightbulb16Regular');
export const Lightbulb20Regular = makeIcon(Lightbulb, 'Lightbulb20Regular');
export const Link16Regular = makeIcon(Link, 'Link16Regular');
export const LinkRegular = makeIcon(Link, 'LinkRegular');
export const ListRegular = makeIcon(List, 'ListRegular');
export const LocalLanguage16Regular = makeIcon(Languages, 'LocalLanguage16Regular');
export const Location16Regular = makeIcon(MapPin, 'Location16Regular');
export const LockClosed16Regular = makeIcon(Lock, 'LockClosed16Regular');
export const LockClosedRegular = makeIcon(Lock, 'LockClosedRegular');
export const LockOpen16Regular = makeIcon(LockOpen, 'LockOpen16Regular');
export const MailRegular = makeIcon(Mail, 'MailRegular');
export const MathFormula16Regular = makeIcon(Sigma, 'MathFormula16Regular');
export const MathFormulaRegular = makeIcon(Sigma, 'MathFormulaRegular');
export const Navigation20Regular = makeIcon(Menu, 'Navigation20Regular');
export const NetworkAdapter16Regular = makeIcon(Network, 'NetworkAdapter16Regular');
export const NumberSymbol16Regular = makeIcon(Hash, 'NumberSymbol16Regular');
export const NumberSymbolRegular = makeIcon(Hash, 'NumberSymbolRegular');
export const PaintBrushRegular = makeIcon(Paintbrush, 'PaintBrushRegular');
export const PasswordRegular = makeIcon(Asterisk, 'PasswordRegular');
export const Pause16Regular = makeIcon(Pause, 'Pause16Regular');
export const PauseRegular = makeIcon(Pause, 'PauseRegular');
export const PersonRegular = makeIcon(User, 'PersonRegular');
export const PersonSquareRegular = makeIcon(SquareUser, 'PersonSquareRegular');
export const PhoneRegular = makeIcon(Phone, 'PhoneRegular');
export const Play16Regular = makeIcon(Play, 'Play16Regular');
export const PlayRegular = makeIcon(Play, 'PlayRegular');
export const PlugConnectedRegular = makeIcon(Plug, 'PlugConnectedRegular');
export const QrCode20Regular = makeIcon(QrCode, 'QrCode20Regular');
export const QrCodeRegular = makeIcon(QrCode, 'QrCodeRegular');
export const RecordStopRegular = makeIcon(CircleStop, 'RecordStopRegular');
export const Ruler16Regular = makeIcon(Ruler, 'Ruler16Regular');
export const RulerRegular = makeIcon(Ruler, 'RulerRegular');
export const ScaleFit16Regular = makeIcon(Scaling, 'ScaleFit16Regular');
export const Scales16Regular = makeIcon(Scale, 'Scales16Regular');
export const Search16Regular = makeIcon(Search, 'Search16Regular');
export const Search20Regular = makeIcon(Search, 'Search20Regular');
export const Send16Regular = makeIcon(Send, 'Send16Regular');
export const Settings16Regular = makeIcon(Settings, 'Settings16Regular');
export const SettingsRegular = makeIcon(Settings, 'SettingsRegular');
export const ShareRegular = makeIcon(Share2, 'ShareRegular');
export const Shield16Regular = makeIcon(Shield, 'Shield16Regular');
export const ShieldCheckmark16Regular = makeIcon(ShieldCheck, 'ShieldCheckmark16Regular');
export const ShieldCheckmarkRegular = makeIcon(ShieldCheck, 'ShieldCheckmarkRegular');
export const ShieldError16Regular = makeIcon(ShieldAlert, 'ShieldError16Regular');
export const ShieldKeyhole16Regular = makeIcon(ShieldKeyhole, 'ShieldKeyhole16Regular');
export const ShieldKeyholeRegular = makeIcon(ShieldKeyhole, 'ShieldKeyholeRegular');
export const ShieldLock16Regular = makeIcon(ShieldLock, 'ShieldLock16Regular');
export const ShieldLockRegular = makeIcon(ShieldLock, 'ShieldLockRegular');
export const ShieldQuestion16Regular = makeIcon(ShieldQuestion, 'ShieldQuestion16Regular');
export const ShieldQuestionRegular = makeIcon(ShieldQuestion, 'ShieldQuestionRegular');
export const ShieldRegular = makeIcon(Shield, 'ShieldRegular');
export const ShieldTask16Regular = makeIcon(ShieldCheck, 'ShieldTask16Regular');
export const Sparkle16Regular = makeIcon(Sparkles, 'Sparkle16Regular');
export const Stack16Regular = makeIcon(Layers, 'Stack16Regular');
export const Star16Filled = makeIcon(Star, 'Star16Filled');
export const Star16Regular = makeIcon(Star, 'Star16Regular');
export const StarFilled = makeIcon(Star, 'StarFilled');
export const StopRegular = makeIcon(Square, 'StopRegular');
export const Subtract16Regular = makeIcon(Minus, 'Subtract16Regular');
export const SubtractCircle16Regular = makeIcon(CircleMinus, 'SubtractCircle16Regular');
export const Table16Regular = makeIcon(Table, 'Table16Regular');
export const TableRegular = makeIcon(Table, 'TableRegular');
export const TagPercent16Regular = makeIcon(BadgePercent, 'TagPercent16Regular');
export const TagRegular = makeIcon(Tag, 'TagRegular');
export const TextAlignLeftRegular = makeIcon(AlignLeft, 'TextAlignLeftRegular');
export const TextBoldRegular = makeIcon(Bold, 'TextBoldRegular');
export const TextBulletList16Regular = makeIcon(List, 'TextBulletList16Regular');
export const TextBulletListRegular = makeIcon(List, 'TextBulletListRegular');
export const TextBulletListSquare16Regular = makeIcon(SquareList, 'TextBulletListSquare16Regular');
export const TextBulletListSquareRegular = makeIcon(SquareList, 'TextBulletListSquareRegular');
export const TextChangeCase16Regular = makeIcon(CaseSensitive, 'TextChangeCase16Regular');
export const TextChangeCaseRegular = makeIcon(CaseSensitive, 'TextChangeCaseRegular');
export const TextClearFormattingRegular = makeIcon(RemoveFormatting, 'TextClearFormattingRegular');
export const TextFontRegular = makeIcon(Type, 'TextFontRegular');
export const TextGrammarWand16Regular = makeIcon(WandSparkles, 'TextGrammarWand16Regular');
export const TextHeader1Regular = makeIcon(Heading1, 'TextHeader1Regular');
export const TextHeader2Regular = makeIcon(Heading2, 'TextHeader2Regular');
export const TextHeader3Regular = makeIcon(Heading3, 'TextHeader3Regular');
export const TextItalicRegular = makeIcon(Italic, 'TextItalicRegular');
export const TextNumberFormat20Regular = makeIcon(Numbers, 'TextNumberFormat20Regular');
export const TextNumberFormatRegular = makeIcon(Numbers, 'TextNumberFormatRegular');
export const TextNumberListLtrRegular = makeIcon(ListOrdered, 'TextNumberListLtrRegular');
export const TextParagraphRegular = makeIcon(Pilcrow, 'TextParagraphRegular');
export const TextPercentRegular = makeIcon(Percent, 'TextPercentRegular');
export const TextQuoteRegular = makeIcon(Quote, 'TextQuoteRegular');
export const TextStrikethroughRegular = makeIcon(Strikethrough, 'TextStrikethroughRegular');
export const TextUnderlineRegular = makeIcon(Underline, 'TextUnderlineRegular');
export const Timer16Regular = makeIcon(Timer, 'Timer16Regular');
export const TimerRegular = makeIcon(Timer, 'TimerRegular');
export const VideoProhibitedRegular = makeIcon(VideoOff, 'VideoProhibitedRegular');
export const VideoRegular = makeIcon(Video, 'VideoRegular');
export const VirtualNetworkRegular = makeIcon(Waypoints, 'VirtualNetworkRegular');
export const Wand16Regular = makeIcon(Wand, 'Wand16Regular');
export const Warning16Regular = makeIcon(TriangleAlert, 'Warning16Regular');
export const WarningRegular = makeIcon(TriangleAlert, 'WarningRegular');
export const Wrench16Regular = makeIcon(Wrench, 'Wrench16Regular');
export const Wrench24Filled = makeIcon(Wrench, 'Wrench24Filled');
