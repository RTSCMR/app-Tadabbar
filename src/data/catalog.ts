import type { Book } from './types';

/** Starter catalog (from the design). Real search comes from the books API later. */
export const CATALOG: Book[] = [
  { id: 'atomic', title: 'العادات الذرية', author: 'جيمس كلير', pages: 320, cover: '#A9D3F5', ink: '#0B1D4D' },
  { id: 'granada', title: 'ثلاثية غرناطة', author: 'رضوى عاشور', pages: 504, cover: '#C4431F', ink: '#FFF6EC' },
  { id: 'ibn', title: 'مقدمة ابن خلدون', author: 'ابن خلدون', pages: 600, cover: '#1C6B50', ink: '#EAF8EF' },
  { id: 'shams', title: 'رجال في الشمس', author: 'غسان كنفاني', pages: 112, cover: '#F2C14E', ink: '#2B1B00' },
  { id: 'power', title: 'قوة العادات', author: 'تشارلز دويج', pages: 368, cover: '#F4DCE4', ink: '#5A1631' },
  { id: 'solitude', title: 'مئة عام من العزلة', author: 'غابرييل غارسيا ماركيز', pages: 470, cover: '#2F5D62', ink: '#EAF5F4' },
  { id: 'azazeel', title: 'عزازيل', author: 'يوسف زيدان', pages: 380, cover: '#4A3B2E', ink: '#F6EEE4' },
  { id: 'prince', title: 'الأمير الصغير', author: 'أنطوان دو سانت إكزوبيري', pages: 96, cover: '#2F5FC4', ink: '#F1F4FB' },
  { id: 'subtle', title: 'فن اللامبالاة', author: 'مارك مانسون', pages: 256, cover: '#8E2A54', ink: '#FBEFF2' },
  { id: 'bamboo', title: 'ساق البامبو', author: 'سعود السنعوسي', pages: 384, cover: '#3D6B5A', ink: '#EEF6F1' },
  { id: 'alchemist', title: 'الخيميائي', author: 'باولو كويلو', pages: 190, cover: '#E79A3C', ink: '#1E1405' },
  { id: 'thinking', title: 'التفكير السريع والبطيء', author: 'دانيال كانمان', pages: 512, cover: '#4A3FA0', ink: '#EEEFFB' },
];

/** Onboarding shows these six first. */
export const STARTER_IDS = ['atomic', 'granada', 'ibn', 'subtle', 'bamboo', 'thinking'];

const COVERS: [string, string][] = [
  ['#1C6B50', '#EAF8EF'], ['#4A3FA0', '#EEEFFB'], ['#8E2A54', '#FBEFF2'], ['#2F5D62', '#EAF5F4'],
];

export function coverFor(title: string): [string, string] {
  let h = 0;
  for (const ch of title) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return COVERS[h % COVERS.length];
}
