-- The covers of the new design, the same as src/data/catalog.ts.
update public.books b set cover = v.cover, ink = v.ink
from (values
  ('atomic', '#A9D3F5', '#0B1D4D'),
  ('granada', '#C4431F', '#FFF6EC'),
  ('ibn', '#1C6B50', '#EAF8EF'),
  ('shams', '#F2C14E', '#2B1B00'),
  ('power', '#F4DCE4', '#5A1631'),
  ('solitude', '#2F5D62', '#EAF5F4'),
  ('azazeel', '#4A3B2E', '#F6EEE4'),
  ('prince', '#2F5FC4', '#F1F4FB'),
  ('subtle', '#8E2A54', '#FBEFF2'),
  ('bamboo', '#3D6B5A', '#EEF6F1'),
  ('alchemist', '#E79A3C', '#1E1405'),
  ('thinking', '#4A3FA0', '#EEEFFB')
) as v (id, cover, ink)
where b.id = v.id;
