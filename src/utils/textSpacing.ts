const KNOWN_ENT_WORDS = new Set([
  // Articles, prepositions, conjunctions, common modifiers
  'a', 'an', 'the', 'and', 'or', 'of', 'in', 'on', 'at', 'to', 'for', 'with',
  'from', 'by', 'into', 'onto', 'over', 'under', 'between', 'through', 'during',
  'before', 'after', 'without', 'within', 'about', 'against', 'among', 'around',
  'as', 'is', 'are', 'be', 'being', 'both', 'each', 'all', 'other', 'others',
  'such', 'including', 'related', 'associated', 'common', 'minor', 'major',
  'acute', 'chronic', 'recurrent', 'persistent', 'severe', 'mild', 'moderate',
  'early', 'late', 'complete', 'comprehensive', 'specialist', 'general', 'mixed',
  'primary', 'secondary', 'revision', 'functional', 'cosmetic', 'aesthetic',
  'reconstructive', 'diagnostic', 'medical', 'surgical', 'non', 'endoscopic',
  'microscopic', 'ultrasonic', 'open', 'closed', 'bilateral', 'unilateral',
  'congenital', 'acquired', 'benign', 'malignant', 'adult', 'adults', 'child',
  'children', 'pediatric', 'paediatric', 'baby', 'babies', 'infant', 'infants',
  'newborn', 'toddler', 'school', 'age', 'care', 'clinic', 'hospital',
  // Anatomy & ENT structures
  'ent', 'ear', 'ears', 'eardrum', 'earlobe', 'auricle', 'auricular', 'pinna',
  'canal', 'middle', 'inner', 'outer', 'mastoid', 'cochlea', 'vestibular',
  'eustachian', 'tube', 'tubes', 'ossicle', 'ossicles', 'stapes', 'nose',
  'nasal', 'nostril', 'nostrils', 'septum', 'septal', 'bridge', 'dorsum',
  'dorsal', 'tip', 'supratip', 'columella', 'alar', 'base', 'valve', 'turbinate',
  'turbinates', 'sinus', 'sinuses', 'frontal', 'ethmoid', 'maxillary',
  'sphenoid', 'paranasal', 'throat', 'pharynx', 'nasopharynx', 'oropharynx',
  'hypopharynx', 'larynx', 'laryngeal', 'vocal', 'cord', 'cords', 'fold',
  'folds', 'glottis', 'epiglottis', 'trachea', 'tracheal', 'airway', 'tonsil',
  'tonsils', 'adenoid', 'adenoids', 'uvula', 'palate', 'tongue', 'tie', 'mouth',
  'oral', 'cavity', 'jaw', 'neck', 'head', 'face', 'facial', 'skull', 'thyroid',
  'parathyroid', 'parotid', 'submandibular', 'salivary', 'gland', 'glands',
  'lymph', 'node', 'nodes', 'nerve', 'cartilage', 'rib', 'bone', 'skin', 'scar',
  // Symptoms, disorders & conditions
  'hearing', 'loss', 'deafness', 'tinnitus', 'ringing', 'vertigo', 'dizziness',
  'balance', 'earache', 'pain', 'ache', 'discharge', 'fluid', 'effusion', 'glue',
  'perforation', 'retraction', 'pocket', 'cholesteatoma', 'otitis', 'media',
  'externa', 'wax', 'earwax', 'impaction', 'impacted', 'foreign', 'body',
  'bodies', 'blockage', 'blocked', 'congestion', 'obstruction', 'stuffiness',
  'deviated', 'crooked', 'hump', 'saddle', 'pinched', 'collapse', 'polyp',
  'polyps', 'sinusitis', 'rhinitis', 'allergy', 'allergies', 'allergic',
  'epistaxis', 'bleeding', 'bleed', 'smell', 'anosmia', 'snoring', 'sleep',
  'apnea', 'apnoea', 'disordered', 'breathing', 'stridor', 'hoarseness',
  'voice', 'change', 'changes', 'swallowing', 'difficulty', 'dysphagia',
  'reflux', 'sore', 'cough', 'tonsillitis', 'pharyngitis', 'laryngitis',
  'quinsy', 'abscess', 'ulcer', 'ulcers', 'infection', 'infections', 'swelling',
  'swellings', 'lump', 'lumps', 'mass', 'masses', 'nodule', 'nodules', 'goiter',
  'goitre', 'cyst', 'cysts', 'thyroglossal', 'branchial', 'ranula', 'stone',
  'stones', 'sialolithiasis', 'tumour', 'tumours', 'tumor', 'tumors', 'cancer',
  'malignancy', 'lesion', 'lesions', 'granuloma', 'papilloma', 'keloid',
  'keloids', 'lipoma', 'hematoma', 'haematoma', 'trauma', 'injury', 'injuries',
  'fracture', 'fractures', 'bat', 'prominent', 'split', 'palsy', 'paralysis',
  'stenosis', 'web', 'problem', 'problems', 'issue', 'issues', 'condition',
  'conditions', 'disorder', 'disorders', 'disease', 'diseases', 'symptom',
  'symptoms', 'syndrome', 'headache', 'headaches', 'nosebleed', 'nosebleeds',
  'sinonasal', 'otalgia', 'dysphonia', 'rhinorrhea', 'rhinorrhoea', 'otorrhea',
  'otorrhoea', 'otology', 'rhinology', 'laryngology',
  // Procedures, evaluations & treatments
  'consultation', 'consultations', 'evaluation', 'evaluations', 'assessment',
  'assessments', 'diagnosis', 'check', 'checkup', 'checkups', 'screening',
  'test', 'tests', 'testing', 'audiometry', 'audiology', 'audiogram',
  'audiograms', 'tympanometry', 'hearingaid', 'endoscopy', 'endoscope',
  'endoscopes', 'otoscopy', 'otoscope', 'laryngoscopy', 'nasendoscopy',
  'microlaryngoscopy', 'bronchoscopy', 'oesophagoscopy', 'esophagoscopy',
  'biopsy', 'ultrasound', 'fnac', 'treatment', 'treatments', 'management',
  'therapy', 'rehabilitation', 'speech', 'removal', 'extraction', 'cleaning',
  'suction', 'microsuction', 'cautery', 'packing', 'drainage', 'incision',
  'excision', 'dissection', 'resection', 'repair', 'reconstruction',
  'augmentation', 'reduction', 'graft', 'grafting', 'implant', 'rhinoplasty',
  'septoplasty', 'septorhinoplasty', 'turbinoplasty', 'polypectomy', 'fess',
  'antrostomy', 'ethmoidectomy', 'sphenoidotomy', 'dcr', 'dacryocystorhinostomy',
  'otoplasty', 'pinnaplasty', 'tympanoplasty', 'myringoplasty', 'mastoidectomy',
  'stapedotomy', 'myringotomy', 'grommet', 'grommets', 'tonsillectomy',
  'adenoidectomy', 'adenotonsillectomy', 'frenuloplasty', 'uvulopalatoplasty',
  'tracheostomy', 'thyroidectomy', 'parotidectomy', 'surgery', 'surgeries',
  'procedure', 'procedures', 'operative', 'pre', 'post', 'follow', 'up',
  'followup', 'dressing', 'splint', 'suture', 'stitch', 'stitches', 'piercing',
  'laser', 'piezo',
]);

function segmentKnownWords(token: string): string | null {
  const lower = token.toLowerCase();
  const n = lower.length;
  if (n < 6 || KNOWN_ENT_WORDS.has(lower)) return null;

  // DP: best[i] stores minimum word count to segment lower[0..i), and prev[i] the split index
  const best = new Array<number>(n + 1).fill(Infinity);
  const prev = new Array<number>(n + 1).fill(-1);
  best[0] = 0;

  for (let i = 1; i <= n; i++) {
    for (let j = 0; j < i; j++) {
      if (best[j] === Infinity) continue;
      const part = lower.slice(j, i);
      if (!KNOWN_ENT_WORDS.has(part)) continue;
      // Avoid 1-letter splits unless 'a' surrounded by spaces; prefer fewer longer words
      if (part.length === 1 && part !== 'a') continue;
      const candidate = best[j] + 1;
      if (candidate < best[i]) {
        best[i] = candidate;
        prev[i] = j;
      }
    }
  }

  if (best[n] === Infinity || best[n] < 2) return null;

  const segments: string[] = [];
  let cur = n;
  while (cur > 0) {
    const p = prev[cur];
    segments.push(token.slice(p, cur));
    cur = p;
  }
  segments.reverse();
  return segments.join(' ');
}

export function normalizeServiceSpacing(input: string): string {
  if (!input) return input;

  // 1. Insert missing spaces around punctuation, parentheses, ampersands, and camelCase joins
  let normalized = input
    .replace(/([A-Za-z0-9]),([A-Za-z0-9])/g, '$1, $2')
    .replace(/([A-Za-z0-9]);([A-Za-z0-9])/g, '$1; $2')
    .replace(/([A-Za-z]):([A-Za-z])/g, '$1: $2')
    .replace(/([a-z])\.([A-Z])/g, '$1. $2')
    .replace(/([A-Za-z0-9])\(([A-Za-z0-9])/g, '$1 ($2')
    .replace(/([A-Za-z0-9])\)([A-Za-z0-9])/g, '$1) $2')
    .replace(/\s*&\s*/g, ' & ')
    .replace(/([a-z])([A-Z])/g, '$1 $2');

  // 2. Split any fused lowercase/mixed alphabetic tokens that cleanly decompose into known ENT/English words
  normalized = normalized.replace(/[A-Za-z]{6,}/g, (word) => {
    const segmented = segmentKnownWords(word);
    return segmented ?? word;
  });

  return normalized.replace(/[ \t]{2,}/g, ' ').trim();
}
