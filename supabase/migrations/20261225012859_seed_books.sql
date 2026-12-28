-- The app starter catalog (src/data/catalog.ts), with the same ids.
insert into public.books (id, title, author, pages, cover, ink) values
  ('atomic', 'العادات الذرية', 'جيمس كلير', 320, '#E3D5B8', '#2A1F10'),
  ('granada', 'ثلاثية غرناطة', 'رضوى عاشور', 504, '#B8613A', '#FFF4E6'),
  ('ibn', 'مقدمة ابن خلدون', 'ابن خلدون', 600, '#5E7A3A', '#F1F5E6'),
  ('shams', 'رجال في الشمس', 'غسان كنفاني', 112, '#A44A2A', '#FFF1E6'),
  ('power', 'قوة العادات', 'تشارلز دويج', 368, '#D9C27A', '#2A220A'),
  ('solitude', 'مئة عام من العزلة', 'غابرييل غارسيا ماركيز', 470, '#2F5D62', '#EAF5F4'),
  ('azazeel', 'عزازيل', 'يوسف زيدان', 380, '#4A3B2E', '#F6EEE4'),
  ('prince', 'الأمير الصغير', 'أنطوان دو سانت إكزوبيري', 96, '#3E5C9A', '#F1F4FB'),
  ('subtle', 'فن اللامبالاة', 'مارك مانسون', 256, '#8A3B4E', '#FBEFF2'),
  ('bamboo', 'ساق البامبو', 'سعود السنعوسي', 384, '#3D6B5A', '#EEF6F1'),
  ('alchemist', 'الخيميائي', 'باولو كويلو', 190, '#C08A2B', '#1E1405'),
  ('thinking', 'التفكير السريع والبطيء', 'دانيال كانمان', 512, '#4B4F8C', '#EEEFFB')
on conflict (id) do nothing;
