import type { Book } from './types';

/** Starter catalog (from the design). Real search comes from the books API later. */
export const CATALOG: Book[] = [
  { id: 'atomic', title: 'العادات الذرية', author: 'جيمس كلير', pages: 320, cover: '#E3D5B8', ink: '#2A1F10' },
  { id: 'granada', title: 'ثلاثية غرناطة', author: 'رضوى عاشور', pages: 504, cover: '#B8613A', ink: '#FFF4E6' },
  { id: 'ibn', title: 'مقدمة ابن خلدون', author: 'ابن خلدون', pages: 600, cover: '#5E7A3A', ink: '#F1F5E6' },
  { id: 'shams', title: 'رجال في الشمس', author: 'غسان كنفاني', pages: 112, cover: '#A44A2A', ink: '#FFF1E6' },
  { id: 'power', title: 'قوة العادات', author: 'تشارلز دويج', pages: 368, cover: '#D9C27A', ink: '#2A220A' },
  { id: 'solitude', title: 'مئة عام من العزلة', author: 'غابرييل غارسيا ماركيز', pages: 470, cover: '#2F5D62', ink: '#EAF5F4' },
  { id: 'azazeel', title: 'عزازيل', author: 'يوسف زيدان', pages: 380, cover: '#4A3B2E', ink: '#F6EEE4' },
  { id: 'prince', title: 'الأمير الصغير', author: 'أنطوان دو سانت إكزوبيري', pages: 96, cover: '#3E5C9A', ink: '#F1F4FB' },
  { id: 'subtle', title: 'فن اللامبالاة', author: 'مارك مانسون', pages: 256, cover: '#8A3B4E', ink: '#FBEFF2' },
  { id: 'bamboo', title: 'ساق البامبو', author: 'سعود السنعوسي', pages: 384, cover: '#3D6B5A', ink: '#EEF6F1' },
  { id: 'alchemist', title: 'الخيميائي', author: 'باولو كويلو', pages: 190, cover: '#C08A2B', ink: '#1E1405' },
  { id: 'thinking', title: 'التفكير السريع والبطيء', author: 'دانيال كانمان', pages: 512, cover: '#4B4F8C', ink: '#EEEFFB' },
];

/** Onboarding shows these six first. */
export const STARTER_IDS = ['atomic', 'granada', 'ibn', 'subtle', 'bamboo', 'thinking'];

const COVERS: [string, string][] = [
  ['#2B4A7A', '#EEF2FA'], ['#8A3B4E', '#FBEFF2'], ['#3D6B5A', '#EEF6F1'],
  ['#C08A2B', '#1E1405'], ['#4B4F8C', '#EEEFFB'], ['#B8613A', '#FFF4E6'],
];

export function coverFor(title: string): [string, string] {
  let h = 0;
  for (const ch of title) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return COVERS[h % COVERS.length];
}
