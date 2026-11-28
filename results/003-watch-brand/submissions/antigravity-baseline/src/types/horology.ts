export type Locale = 'zh' | 'en';

export interface LocalizedText {
  zh: string;
  en: string;
}

export type CollectionFamily =
  | 'souverain'
  | 'celeste'
  | 'chronometre'
  | 'regate'
  | 'lumiere'
  | 'nocturne';

export type CaseMaterialId = 'rose-gold' | 'platinum' | 'white-gold' | 'titanium' | 'ceramic';

export type ComplicationType =
  | 'tourbillon'
  | 'perpetual-calendar'
  | 'chronometer'
  | 'rattrapante'
  | 'jumping-hour'
  | 'minute-repeater';

export interface Timepiece {
  id: string;
  reference: string;
  family: CollectionFamily;
  familyLabel: LocalizedText;
  name: LocalizedText;
  subtitle: LocalizedText;
  image: string;
  calibre: string;
  complication: ComplicationType;
  complicationLabel: LocalizedText;
  caseMaterialId: CaseMaterialId;
  caseMaterial: LocalizedText;
  diameterMm: number;
  thicknessMm: number;
  lugToLugMm: number;
  components: number;
  jewels: number;
  frequencyVph: number;
  frequencyHz: number;
  powerReserveHours: number;
  waterResistance: string;
  dialFinish: LocalizedText;
  strap: LocalizedText;
  editionSize: number | null;
  editionLabel: LocalizedText;
  priceChf: number | null;
  priceDisplay: LocalizedText;
  certification: LocalizedText;
  story: LocalizedText;
  finishingNotes: LocalizedText;
  accentColor: string;
}

export interface CalibreHotspot {
  id: string;
  code: string;
  layerIndex: number;
  /** Normalized coordinates (0..1) relative to movement center radius */
  xRatio: number;
  yRatio: number;
  title: LocalizedText;
  subtitle: LocalizedText;
  metallurgy: LocalizedText;
  tolerance: string;
  handHours: number;
  description: LocalizedText;
}

export interface CalibreLayer {
  index: number;
  code: string;
  name: LocalizedText;
  description: LocalizedText;
}

export type BespokeMetalId = 'rose-gold' | 'platinum' | 'white-gold' | 'titanium';
export type BespokeDialId = 'aventurine' | 'grand-feu-ivory' | 'obsidian-guilloche' | 'smoked-salmon' | 'emerald-lacquer';
export type BespokeComplicationId = 'tourbillon' | 'moonphase' | 'small-seconds';
export type BespokeHandsId = 'blued-breguet' | 'rose-dauphine' | 'rhodium-feuille';
export type BespokeStrapId = 'espresso-alligator' | 'navy-alligator' | 'cognac-alligator' | 'satin-bracelet';

export interface BespokeConfig {
  metal: BespokeMetalId;
  dial: BespokeDialId;
  complication: BespokeComplicationId;
  hands: BespokeHandsId;
  strap: BespokeStrapId;
  engraving: string;
}

export interface SavedBespoke {
  id: string;
  reference: string;
  createdAt: string;
  config: BespokeConfig;
  priceChf: number;
}

export interface CraftPillar {
  id: 'anglage' | 'guillochage' | 'email' | 'gravure';
  name: LocalizedText;
  frenchSubtitle: string;
  hoursPerPiece: string;
  tolerance: string;
  tools: LocalizedText;
  description: LocalizedText;
  detailNote: LocalizedText;
}

export interface HeritageMilestone {
  year: string;
  title: LocalizedText;
  location: LocalizedText;
  summary: LocalizedText;
  archiveCode: string;
}

export interface BoutiqueSalon {
  id: string;
  city: LocalizedText;
  country: LocalizedText;
  timezone: string;
  flagshipTag: LocalizedText;
  address: LocalizedText;
  hours: LocalizedText;
  phone: string;
  services: LocalizedText[];
}

export interface AppointmentBooking {
  id: string;
  invitationCode: string;
  salonId: string;
  timepieceSummary: string;
  clientName: string;
  clientEmail: string;
  preferredDate: string;
  preferredTime: string;
  notes: string;
  createdAt: string;
}
