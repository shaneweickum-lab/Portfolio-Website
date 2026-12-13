-- Refined, calmer descriptions for the spiritual services (shown in the booking flow).
update services set description = v.d
from (values
  ('Tarot Reading', 'A focused reading of the cards, as a mirror for the question in front of you.'),
  ('Elder Futhark Runes', 'The runes cast and read within the Norse tradition, for guidance and perspective.'),
  ('I Ching Inquiry', 'A reading of the Book of Changes: a philosophical companion for cycles and change.'),
  ('Oracle Reading', 'Contemporary oracle cards, read for intuitive guidance and symbolic insight.'),
  ('The Three Paths', 'Tarot, the runes and the I Ching in one unhurried session, three views of a single question.'),
  ('Personal Cleansing', 'A private ceremony to clear what you are carrying and return you to clarity.'),
  ('Residential Cleansing', 'A complete ceremony for your home, shaped to the space and to your preferences.'),
  ('Business Cleansing', 'A dedicated ceremony for offices, studios and commercial spaces.'),
  ('The Five-Point Cleansing', 'A signature ceremony: directional alignment, crystal placement, elemental symbolism and a closing blessing.')
) as v(n, d)
where services.name = v.n
  and services.description in (
    'A focused tarot reading for reflection and insight',
    'Elder Futhark rune casting for spiritual guidance',
    'I Ching hexagram reading for philosophical perspective',
    'Oracle card reading for intuitive guidance',
    'Combined reading: Tarot + Runes + I Ching',
    'Individual energy cleansing ceremony',
    'Energy cleansing for your home',
    'Energy cleansing for business spaces',
    'Signature ceremonial cleansing practice');
