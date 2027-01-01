// 语言包注册表: 每个应用目录内 lang.ts (含工具与固定页面)
// 本文件与各 lang.ts 由一次性脚本生成 (不在仓库内), 新增工具时需补建 lang.ts
import Hash from './Hash/lang';
import HmacHash from './HmacHash/lang';
import SHA3Hash from './SHA3Hash/lang';
import KeccakHash from './KeccakHash/lang';
import BcryptCalc from './BcryptCalc/lang';
import ScryptCalc from './ScryptCalc/lang';
import Base64 from './Base64/lang';
import URL from './URL/lang';
import Time from './Time/lang';
import Color from './Color/lang';
import ColorConvert from './ColorConvert/lang';
import NumberConvert from './NumberConvert/lang';
import RomanNumeral from './RomanNumeral/lang';
import TreePathConvert from './TreePathConvert/lang';
import QRCodeGenerator from './QRCodeGenerator/lang';
import BarcodeGenerator from './BarcodeGenerator/lang';
import AESCrypto from './AESCrypto/lang';
import RSACrypto from './RSACrypto/lang';
import SM2Crypto from './SM2Crypto/lang';
import SM4Crypto from './SM4Crypto/lang';
import SM9Crypto from './SM9Crypto/lang';
import CaesarCrypto from './CaesarCrypto/lang';
import RailFenceCrypto from './RailFenceCrypto/lang';
import VigenereCrypto from './VigenereCrypto/lang';
import HillCrypto from './HillCrypto/lang';
import CiscoType7 from './CiscoType7/lang';
import LineCount from './LineCount/lang';
import Unicode from './Unicode/lang';
import Punycode from './Punycode/lang';
import UUencode from './UUencode/lang';
import XXencode from './XXencode/lang';
import BCDCodec from './BCDCodec/lang';
import MorseCodec from './MorseCodec/lang';
import JWTDecoder from './JWTDecoder/lang';
import BasicAuthCodec from './BasicAuthCodec/lang';
import DESCrypto from './DESCrypto/lang';
import BlowfishCrypto from './BlowfishCrypto/lang';
import RabbitCrypto from './RabbitCrypto/lang';
import ZucCrypto from './ZucCrypto/lang';
import RC2Crypto from './RC2Crypto/lang';
import RC4Crypto from './RC4Crypto/lang';
import RC5Crypto from './RC5Crypto/lang';
import RC6Crypto from './RC6Crypto/lang';
import ChaCha20Crypto from './ChaCha20Crypto/lang';
import TripleDESCrypto from './TripleDESCrypto/lang';
import TEACrypto from './TEACrypto/lang';
import XTEACrypto from './XTEACrypto/lang';
import XXTEACrypto from './XXTEACrypto/lang';
import BaseXCodec from './BaseXCodec/lang';
import Base58Codec from './Base58Codec/lang';
import GzipCodec from './GzipCodec/lang';
import PBKDF2Calc from './PBKDF2Calc/lang';
import CMACCalc from './CMACCalc/lang';
import HKDFCalc from './HKDFCalc/lang';
import KMACCalc from './KMACCalc/lang';
import PPICalc from './PPICalc/lang';
import ComplementCalc from './ComplementCalc/lang';
import IPConvert from './IPConvert/lang';
import BCCCheck from './BCCCheck/lang';
import LRCCheck from './LRCCheck/lang';
import CRCCheck from './CRCCheck/lang';
import Base64Image from './Base64Image/lang';
import ImageColor from './ImageColor/lang';
import ImageSplit from './ImageSplit/lang';
import ImageResize from './ImageResize/lang';
import ImageWatermark from './ImageWatermark/lang';
import ImageNegative from './ImageNegative/lang';
import ImageGrayscale from './ImageGrayscale/lang';
import ImageSharpen from './ImageSharpen/lang';
import ImageColorPicker from './ImageColorPicker/lang';
import ImageToSvg from './ImageToSvg/lang';
import PixelArt from './PixelArt/lang';
import GifSplit from './GifSplit/lang';
import GifGenerator from './GifGenerator/lang';
import GPSConvert from './GPSConvert/lang';
import LatLngConvert from './LatLngConvert/lang';
import DownloadLinkConvert from './DownloadLinkConvert/lang';
import RMBConvert from './RMBConvert/lang';
import ByteConvert from './ByteConvert/lang';
import PinyinConvert from './PinyinConvert/lang';
import TemperatureConvert from './TemperatureConvert/lang';
import DistanceConvert from './DistanceConvert/lang';
import ConfigConvert from './ConfigConvert/lang';
import SubtitleConvert from './SubtitleConvert/lang';
import SpeedConvert from './SpeedConvert/lang';
import VolumeConvert from './VolumeConvert/lang';
import AreaConvert from './AreaConvert/lang';
import WeightConvert from './WeightConvert/lang';
import HtpasswdGenerator from './HtpasswdGenerator/lang';
import RegexTester from './RegexTester/lang';
import MarkdownEditor from './MarkdownEditor/lang';
import MermaidEditor from './MermaidEditor/lang';
import MindMap from './MindMap/lang';
import VditorMarkdown from './VditorMarkdown/lang';
import JsonFormatter from './JsonFormatter/lang';
import JSON5Formatter from './JSON5Formatter/lang';
import JsFormatter from './JsFormatter/lang';
import SQLFormatter from './SQLFormatter/lang';
import XmlFormatter from './XmlFormatter/lang';
import HtmlFormat from './HtmlFormat/lang';
import SvgFormat from './SvgFormat/lang';
import CnEnSpacing from './CnEnSpacing/lang';
import FileDiff from './FileDiff/lang';
import DotMatrixFont from './DotMatrixFont/lang';
import KeyboardKeyInfo from './KeyboardKeyInfo/lang';
import Chmod from './Chmod/lang';
import OTPGenerator from './OTPGenerator/lang';
import AsciiImageGenerator from './AsciiImageGenerator/lang';
import AsciiTextArt from './AsciiTextArt/lang';
import CronRules from './CronRules/lang';
import HtmlStripText from './HtmlStripText/lang';
import CodeShot from './CodeShot/lang';
import IcoGenerator from './IcoGenerator/lang';
import AppIconGenerator from './AppIconGenerator/lang';
import PlaceholderImage from './PlaceholderImage/lang';
import ShieldBadgeGenerator from './ShieldBadgeGenerator/lang';
import CIDRCalc from './CIDRCalc/lang';
import PasswordGenerator from './PasswordGenerator/lang';
import BrowserFingerprint from './BrowserFingerprint/lang';
import UrlExtract from './UrlExtract/lang';
import CookieAnalyzer from './CookieAnalyzer/lang';
import UserAgentParser from './UserAgentParser/lang';
import SitemapCheck from './SitemapCheck/lang';
import KeywordDensity from './KeywordDensity/lang';
import WebTDKCheck from './WebTDKCheck/lang';
import DnsQuery from './DnsQuery/lang';
import WhoisQuery from './WhoisQuery/lang';
import MtrQuery from './MtrQuery/lang';
import BDPCalc from './BDPCalc/lang';
import NVRCalc from './NVRCalc/lang';
import BitrateCalc from './BitrateCalc/lang';
import MediaInfo from './MediaInfo/lang';
import SubtitleShift from './SubtitleShift/lang';
import LlmVram from './LlmVram/lang';
import DofCalc from './DofCalc/lang';
import RAIDCalc from './RAIDCalc/lang';
import RobotsTxtGenerator from './RobotsTxtGenerator/lang';
import CSRGenerator from './CSRGenerator/lang';
import AppStore from './AppStore/lang';
import Setting from './Setting/lang';
import Help from './Help/lang';
import Favorites from './Favorites/lang';
import MockData from './MockData/lang';
import WebSocketDebug from './WebSocketDebug/lang';
import SudokuGenerator from './SudokuGenerator/lang';
import CopybookGenerator from './CopybookGenerator/lang';
import CertificateGenerator from './CertificateGenerator/lang';
import SchulteGrid from './SchulteGrid/lang';
import ChatGenerator from './ChatGenerator/lang';
import JSONLConvert from './JSONLConvert/lang';
import Teleprompter from './Teleprompter/lang';
import BOMCheck from './BOMCheck/lang';
import Metronome from './Metronome/lang';
import ZipCompress from './ZipCompress/lang';
import ZipExtract from './ZipExtract/lang';
import ScreenRecorder from './ScreenRecorder/lang';
import QrDecode from './QrDecode/lang';
import SensitiveWord from './SensitiveWord/lang';
import GridPaper from './GridPaper/lang';
import Pomodoro from './Pomodoro/lang';
import IptablesRules from './IptablesRules/lang';
import TcRules from './TcRules/lang';
import NginxConfig from './NginxConfig/lang';
import GitignoreGenerator from './GitignoreGenerator/lang';
import Whiteboard from './Whiteboard/lang';
import BeadPatternGenerator from './BeadPatternGenerator/lang';
import FakeMeeting from './FakeMeeting/lang';
import Game2048 from './Game2048/lang';
import Tetris from './Tetris/lang';
import NesEmulator from './NesEmulator/lang';
import Minesweeper from './Minesweeper/lang';
import GameBoy from './GameBoy/lang';
import FreeCell from './FreeCell/lang';
import SpiderSolitaire from './SpiderSolitaire/lang';
import SegaEmulator from './SegaEmulator/lang';
import Snake from './Snake/lang';
import Sudoku from './Sudoku/lang';
import IpSubnetCalc from './IpSubnetCalc/lang';
import SubnetTool from './SubnetTool/lang';
import SubnetCheatSheet from './SubnetCheatSheet/lang';
import WildcardMask from './WildcardMask/lang';
import AclTool from './AclTool/lang';
import MacTool from './MacTool/lang';
import VlanCheck from './VlanCheck/lang';
import VlanPlanner from './VlanPlanner/lang';
import RouteSum from './RouteSum/lang';
import MaskBatch from './MaskBatch/lang';
import AsCheck from './AsCheck/lang';
import MaskBinary from './MaskBinary/lang';
import IpSort from './IpSort/lang';
import VlsmCalc from './VlsmCalc/lang';
import Ipv6Subnet from './Ipv6Subnet/lang';
import IpProtocol from './IpProtocol/lang';
import CidrVisualizer from './CidrVisualizer/lang';
import RoutePriority from './RoutePriority/lang';
import SubnetBits from './SubnetBits/lang';
import VlanVisualizer from './VlanVisualizer/lang';
import PacketHeader from './PacketHeader/lang';
import MaskNumberline from './MaskNumberline/lang';
import RouteDraw from './RouteDraw/lang';
import MtuFragment from './MtuFragment/lang';
import PortDuplex from './PortDuplex/lang';
import IpCheck from './IpCheck/lang';
import Ipam from './Ipam/lang';
import DhcpPool from './DhcpPool/lang';
import DnsRecordCheck from './DnsRecordCheck/lang';
import CidrOverlap from './CidrOverlap/lang';
import ConfigGenerator from './ConfigGenerator/lang';
import DiskWatermark from './DiskWatermark/lang';
import SSHKeyGen from './SSHKeyGen/lang';
import SystemdGen from './SystemdGen/lang';
import UmaskCalc from './UmaskCalc/lang';
import LVMCalc from './LVMCalc/lang';
import SysctlGen from './SysctlGen/lang';
import FstabGen from './FstabGen/lang';
import SshdGen from './SshdGen/lang';
import QuotaPlanner from './QuotaPlanner/lang';
import LsblkParser from './LsblkParser/lang';
import DmesgFilter from './DmesgFilter/lang';
import BackupWindowCalc from './BackupWindowCalc/lang';
import DiskIopsCalc from './DiskIopsCalc/lang';
import Fail2banGenerator from './Fail2banGenerator/lang';
import FirewallGenerator from './FirewallGenerator/lang';
import K8sResourceCalc from './K8sResourceCalc/lang';
import LogCapacityCalc from './LogCapacityCalc/lang';
import SudoersGenerator from './SudoersGenerator/lang';
import SsNetstatParser from './SsNetstatParser/lang';
import BondBridgeVlanGenerator from './BondBridgeVlanGenerator/lang';
import PrometheusStorageCalc from './PrometheusStorageCalc/lang';
import NetplanStaticIpGenerator from './NetplanStaticIpGenerator/lang';
import AuditdRulesGenerator from './AuditdRulesGenerator/lang';
import DockerDaemonJsonGenerator from './DockerDaemonJsonGenerator/lang';
import SwapUlimitPlanner from './SwapUlimitPlanner/lang';
import PortPlanningGenerator from './PortPlanningGenerator/lang';
import ServerConcurrencyCalc from './ServerConcurrencyCalc/lang';
import TlsSecurityConfigGenerator from './TlsSecurityConfigGenerator/lang';

export const langPacks = {
  Hash: Hash,
  HmacHash: HmacHash,
  SHA3Hash: SHA3Hash,
  KeccakHash: KeccakHash,
  BcryptCalc: BcryptCalc,
  ScryptCalc: ScryptCalc,
  Base64: Base64,
  URL: URL,
  Time: Time,
  Color: Color,
  ColorConvert: ColorConvert,
  NumberConvert: NumberConvert,
  RomanNumeral: RomanNumeral,
  TreePathConvert: TreePathConvert,
  QRCodeGenerator: QRCodeGenerator,
  BarcodeGenerator: BarcodeGenerator,
  AESCrypto: AESCrypto,
  RSACrypto: RSACrypto,
  SM2Crypto: SM2Crypto,
  SM4Crypto: SM4Crypto,
  SM9Crypto: SM9Crypto,
  CaesarCrypto: CaesarCrypto,
  RailFenceCrypto: RailFenceCrypto,
  VigenereCrypto: VigenereCrypto,
  HillCrypto: HillCrypto,
  CiscoType7: CiscoType7,
  LineCount: LineCount,
  Unicode: Unicode,
  Punycode: Punycode,
  UUencode: UUencode,
  XXencode: XXencode,
  BCDCodec: BCDCodec,
  MorseCodec: MorseCodec,
  JWTDecoder: JWTDecoder,
  BasicAuthCodec: BasicAuthCodec,
  DESCrypto: DESCrypto,
  BlowfishCrypto: BlowfishCrypto,
  RabbitCrypto: RabbitCrypto,
  ZucCrypto: ZucCrypto,
  RC2Crypto: RC2Crypto,
  RC4Crypto: RC4Crypto,
  RC5Crypto: RC5Crypto,
  RC6Crypto: RC6Crypto,
  ChaCha20Crypto: ChaCha20Crypto,
  TripleDESCrypto: TripleDESCrypto,
  TEACrypto: TEACrypto,
  XTEACrypto: XTEACrypto,
  XXTEACrypto: XXTEACrypto,
  BaseXCodec: BaseXCodec,
  Base58Codec: Base58Codec,
  GzipCodec: GzipCodec,
  PBKDF2Calc: PBKDF2Calc,
  CMACCalc: CMACCalc,
  HKDFCalc: HKDFCalc,
  KMACCalc: KMACCalc,
  PPICalc: PPICalc,
  ComplementCalc: ComplementCalc,
  IPConvert: IPConvert,
  BCCCheck: BCCCheck,
  LRCCheck: LRCCheck,
  CRCCheck: CRCCheck,
  Base64Image: Base64Image,
  ImageColor: ImageColor,
  ImageSplit: ImageSplit,
  ImageResize: ImageResize,
  ImageWatermark: ImageWatermark,
  ImageNegative: ImageNegative,
  ImageGrayscale: ImageGrayscale,
  ImageSharpen: ImageSharpen,
  ImageColorPicker: ImageColorPicker,
  ImageToSvg: ImageToSvg,
  PixelArt: PixelArt,
  GifSplit: GifSplit,
  GifGenerator: GifGenerator,
  GPSConvert: GPSConvert,
  LatLngConvert: LatLngConvert,
  DownloadLinkConvert: DownloadLinkConvert,
  RMBConvert: RMBConvert,
  ByteConvert: ByteConvert,
  PinyinConvert: PinyinConvert,
  TemperatureConvert: TemperatureConvert,
  DistanceConvert: DistanceConvert,
  ConfigConvert: ConfigConvert,
  SubtitleConvert: SubtitleConvert,
  SpeedConvert: SpeedConvert,
  VolumeConvert: VolumeConvert,
  AreaConvert: AreaConvert,
  WeightConvert: WeightConvert,
  HtpasswdGenerator: HtpasswdGenerator,
  RegexTester: RegexTester,
  MarkdownEditor: MarkdownEditor,
  MermaidEditor: MermaidEditor,
  MindMap: MindMap,
  VditorMarkdown: VditorMarkdown,
  JsonFormatter: JsonFormatter,
  JSON5Formatter: JSON5Formatter,
  JsFormatter: JsFormatter,
  SQLFormatter: SQLFormatter,
  XmlFormatter: XmlFormatter,
  HtmlFormat: HtmlFormat,
  SvgFormat: SvgFormat,
  CnEnSpacing: CnEnSpacing,
  FileDiff: FileDiff,
  DotMatrixFont: DotMatrixFont,
  KeyboardKeyInfo: KeyboardKeyInfo,
  Chmod: Chmod,
  OTPGenerator: OTPGenerator,
  AsciiImageGenerator: AsciiImageGenerator,
  AsciiTextArt: AsciiTextArt,
  CronRules: CronRules,
  HtmlStripText: HtmlStripText,
  CodeShot: CodeShot,
  IcoGenerator: IcoGenerator,
  AppIconGenerator: AppIconGenerator,
  PlaceholderImage: PlaceholderImage,
  ShieldBadgeGenerator: ShieldBadgeGenerator,
  CIDRCalc: CIDRCalc,
  PasswordGenerator: PasswordGenerator,
  BrowserFingerprint: BrowserFingerprint,
  UrlExtract: UrlExtract,
  CookieAnalyzer: CookieAnalyzer,
  UserAgentParser: UserAgentParser,
  SitemapCheck: SitemapCheck,
  KeywordDensity: KeywordDensity,
  WebTDKCheck: WebTDKCheck,
  DnsQuery: DnsQuery,
  WhoisQuery: WhoisQuery,
  MtrQuery: MtrQuery,
  BDPCalc: BDPCalc,
  NVRCalc: NVRCalc,
  BitrateCalc: BitrateCalc,
  MediaInfo: MediaInfo,
  SubtitleShift: SubtitleShift,
  LlmVram: LlmVram,
  DofCalc: DofCalc,
  RAIDCalc: RAIDCalc,
  RobotsTxtGenerator: RobotsTxtGenerator,
  CSRGenerator: CSRGenerator,
  AppStore,
  Setting,
  Help,
  Favorites,
  MockData,
  WebSocketDebug,
  SudokuGenerator,
  CopybookGenerator,
  CertificateGenerator,
  SchulteGrid,
  ChatGenerator,
  JSONLConvert,
  Teleprompter,
  IptablesRules,
  TcRules,
  NginxConfig,
  GitignoreGenerator,
  Whiteboard,
  BeadPatternGenerator,
  FakeMeeting,
  BOMCheck,
  Metronome,
  ZipCompress,
  ZipExtract,
  ScreenRecorder,
  QrDecode,
  SensitiveWord,
  GridPaper,
  Pomodoro,
  Game2048,
  Tetris,
  NesEmulator,
  Minesweeper,
  GameBoy,
  FreeCell,
  SpiderSolitaire,
  SegaEmulator,
  Snake,
  Sudoku,
  IpSubnetCalc,
  SubnetTool,
  SubnetCheatSheet,
  WildcardMask,
  AclTool,
  MacTool,
  VlanCheck,
  VlanPlanner,
  RouteSum,
  MaskBatch,
  AsCheck,
  MaskBinary,
  IpSort,
  VlsmCalc,
  Ipv6Subnet,
  IpProtocol,
  CidrVisualizer,
  RoutePriority,
  SubnetBits,
  VlanVisualizer,
  PacketHeader,
  MaskNumberline,
  RouteDraw,
  MtuFragment,
  PortDuplex,
  IpCheck,
  Ipam,
  DhcpPool,
  DnsRecordCheck,
  CidrOverlap,
  ConfigGenerator,
  DiskWatermark,
  SSHKeyGen,
  SystemdGen,
  UmaskCalc,
  LVMCalc,
  SysctlGen,
  FstabGen,
  SshdGen,
  QuotaPlanner,
  LsblkParser,
  DmesgFilter,
  BackupWindowCalc,
  DiskIopsCalc,
  Fail2banGenerator,
  FirewallGenerator,
  K8sResourceCalc,
  LogCapacityCalc,
  SudoersGenerator,
  SsNetstatParser,
  BondBridgeVlanGenerator,
  PrometheusStorageCalc,
  NetplanStaticIpGenerator,
  AuditdRulesGenerator,
  DockerDaemonJsonGenerator,
  SwapUlimitPlanner,
  PortPlanningGenerator,
  ServerConcurrencyCalc,
  TlsSecurityConfigGenerator,
};
