"""Colleges and departments, and how a published affiliation string is read into them.

COLLEGES: id -> (Arabic, English, colour, [(dept id, Arabic, English, regex)])
A department regex is only tried inside its own college once the college is known; when the
string names no college, a department decides the college only if ONE college has it.
"""
import re, unicodedata

COLLEGES = {
 'sci': ('كلية العلوم والآداب', 'College of Science and Arts', [
   ('chem', 'الكيمياء', 'Chemistry', r'(?<!pharmaceutical )(?<!medicinal )(?<!clinical )\bchemi?stry|\bkimia'),
   ('phys', 'الفيزياء', 'Physics', r'\bphysics?\b(?!al)|\bphysique'),
   ('math', 'الرياضيات', 'Mathematics', r'\bmathemati|\bmaths?\b|\bstatistic'),
   ('bio', 'الأحياء', 'Biology', r'\bbiolog|\bzoology|\bbotany|\bbiotechnolog|\bplant sci'),
   ('arab', 'اللغة العربية', 'Arabic Language', r'\barabic'),
 ]),
 'eng': ('كلية الهندسة', 'College of Engineering', [
   ('civil', 'الهندسة المدنية', 'Civil Engineering', r'\bcivil|\bconstruction eng|\bstructural eng'),
   ('elec', 'الهندسة الكهربائية', 'Electrical Engineering', r'\belectr(?!ochem|onic dev)|\bEED\b|\bEE dep'),
   ('mech', 'الهندسة الميكانيكية', 'Mechanical Engineering', r'\bmechanical|\bmaterials? (?:science|eng)|\bmechatron'),
   ('cheme', 'الهندسة الكيميائية', 'Chemical Engineering', r'\bchemical eng|\bchemical dep|\bdep\w*\.? (?:of )?chemical\b'),
   ('arch', 'العمارة والهندسة المعمارية', 'Architecture', r'\barchitect|\binterior des'),
   ('ind', 'الهندسة الصناعية', 'Industrial Engineering', r'\bindustrial eng'),
 ]),
 'cs': ('كلية علوم الحاسب ونظم المعلومات', 'College of Computer Science and Information Systems', [
   ('net', 'هندسة الشبكات والاتصالات', 'Networks and Communications Engineering', r'\bnetworks?\b.*(?:commun|eng)|\bcommunications? (?:and )?networks?|\bcyber'),
   ('is', 'نظم المعلومات', 'Information Systems', r'(?<!science and )(?<!science & )(?<!sciences and )(?<!sciences & )\binformation sys?tems?(?! ?college)|\bdep\w*\.? of information'),
   ('cs', 'علوم الحاسب', 'Computer Science', r'\bdep\w*\.? of comput\w+ sci|\bcomputer sciences? dep|\bdep\w*\.? of (?:cs|computer)\b(?! skill)|\bcs dep'),
 ]),
 'med': ('كلية الطب', 'College of Medicine', [
   ('surg', 'الجراحة', 'Surgery', r'(?<!maxillofacial )(?<!dental )(?<!oral )\bsurg(?:ery|ical)\b|\borthop|\burolog|\botorhin|\bent\b|\bophthal|\bneurosurg|\bana?esthe'),
   ('obgy', 'النساء والولادة', 'Obstetrics and Gynecology', r'\bobste|\bgyna?ec'),
   ('ped', 'طب الأطفال', 'Pediatrics', r'\bpa?ediatric|\bchild health'),
   ('fam', 'طب الأسرة والمجتمع', 'Family and Community Medicine', r'\bfamily|\bcommunity med|\bpublic health|\bepidemiolog|\bpreventive med'),
   ('rad', 'الأشعة', 'Radiology', r'\bradiolog(?!ical sci)|\bmedical imaging'),
   ('path', 'علم الأمراض', 'Pathology', r'(?<!oral )\bpatholog|\bhistopath|\bha?ematolog'),
   ('micro', 'الأحياء الدقيقة', 'Microbiology', r'\bmicrobiolog|\bparasitolog|\bimmunolog'),
   ('basic', 'العلوم الطبية الأساسية', 'Basic Medical Sciences', r'\banatom|\bphysiolog|\bbiochem|\bbasic (?:medical )?sci|\bmedical educat|\bmolecular bio|\bgenetic|\bhistolog|\bpharmacolog'),
   ('int', 'الباطنة', 'Internal Medicine', r'\binternal med|\bdep\w*\.? of (?:clinical )?medicine|\bdermatolog|\bpsychiatr|\bneurolog|\bcardiolog|\bnephrolog|\bgastroent|\bpulmon|\bendocrin|\brheumat'),
 ]),
 'dent': ('كلية طب الأسنان', 'College of Dentistry', [
   ('prev', 'علوم طب الأسنان الوقائي', 'Preventive Dental Sciences', r'\bpreventi|\borthodont|\bpa?edodont|\bpa?ediatric|\bperiodont|\bcommunity dent|\bpublic health'),
   ('omfs', 'جراحة الفم والوجه والفكين والعلوم التشخيصية', 'Oral and Maxillofacial Surgery and Diagnostic Sciences', r'\bmaxillofac|\bdiagnostic|\boral (?:surg|path|med|and max|& max|radiol)'),
   ('pros', 'الاستعاضة السنية', 'Prosthetic Dental Sciences', r'\bprosth'),
   ('rest', 'إصلاح الأسنان', 'Restorative Dental Sciences', r'\brestorati|\bendodont|\bconservative dent|\boperative dent'),
 ]),
 'pharm': ('كلية الصيدلة', 'College of Pharmacy', [
   ('pchem', 'الكيمياء الصيدلية', 'Pharmaceutical Chemistry', r'\bpharmaceutical (?:analytical )?chem|\bmedicinal chem|\bpharm\w*\.? chem|\bchemistry|\bpharmaceutical anal'),
   ('pceu', 'الصيدلانيات', 'Pharmaceutics', r'\bpharmaceutics?\b(?! chem)|\bpharmaceutical (?:tech|sci)|\bindustrial pharm'),
   ('pgno', 'العقاقير', 'Pharmacognosy', r'\bpharmacogn|\bnatural prod'),
   ('clin', 'الصيدلة الإكلينيكية', 'Clinical Pharmacy', r'\bclinical pharm|\bpharmacy pract'),
   ('pcol', 'علم الأدوية والسموم', 'Pharmacology and Toxicology', r'\bpharmacol|\btoxicol'),
 ]),
 'ams': ('كلية العلوم الطبية التطبيقية', 'College of Applied Medical Sciences', [
   ('radi', 'العلوم الإشعاعية', 'Radiological Sciences', r'\bradiolog|\bmedical imaging|\bmedical physics'),
   ('lab', 'علوم المختبرات الإكلينيكية', 'Clinical Laboratory Sciences', r'\blaborator(?:y|ies)\b|\blab\b|\bclinical lab|\bmicrobiolog|\bbiochem|\bha?ematolog|\bhistopath'),
   ('rehab', 'علوم التأهيل الطبي', 'Medical Rehabilitation Sciences', r'\brehabilit|\bphysical ther|\bphysiother'),
 ]),
 'nurs': ('كلية التمريض', 'College of Nursing', [
   ('mch', 'تمريض الأمومة والطفولة', 'Maternity and Childhood Nursing', r'\bmatern|\bchild|\bpa?ediatric|\bobste|\bwom[ae]n'),
   ('cmh', 'تمريض صحة المجتمع والصحة النفسية', 'Community and Mental Health Nursing', r'\bcommunity|\bmental|\bpsychiatr'),
   ('msn', 'التمريض الباطني والجراحي', 'Medical-Surgical Nursing', r'\bmedical[ -]+(?:and |& )?surg|\bcritical care|\badult'),
   ('nadm', 'إدارة وتعليم التمريض', 'Nursing Administration and Education', r'\bnursing (?:admin|manag|educ|lead)'),
 ]),
 'edu': ('كلية التربية', 'College of Education', [
   ('sped', 'التربية الخاصة', 'Special Education', r'\bspecial ed'),
   ('ecd', 'رياض الأطفال', 'Kindergarten', r'\bkinderg|\bearly child|\bchildhood'),
   ('curr', 'المناهج وطرق التدريس', 'Curriculum and Instruction', r'\bcurricul|\bteaching meth|\binstructional|\beducational tech'),
   ('psy', 'التربية وعلم النفس', 'Education and Psychology', r'\bpsycholog|\beducational (?:admin|lead|found)|\bdep\w*\.? of education'),
   ('pe', 'التربية البدنية', 'Physical Education', r'\bphysical ed|\bsports?\b'),
 ]),
 'adm': ('كلية إدارة الأعمال', 'College of Business Administration', [
   ('mkt', 'التسويق والتجارة الإلكترونية', 'Marketing and E-Commerce', r'\bmarketing|\be-?commerce'),
   ('acc', 'المحاسبة', 'Accounting', r'\baccount'),
   ('hr', 'إدارة الموارد البشرية', 'Human Resource Management', r'\bhuman res'),
   ('pub', 'الإدارة العامة', 'Public Administration', r'\bpublic admin'),
   ('law', 'القانون', 'Law', r'\blaw\b'),
   ('eco', 'الاقتصاد والمالية', 'Economics and Finance', r'\beconomic|\bfinanc'),
   ('bus', 'إدارة الأعمال', 'Business Administration', r'\bdep\w*\.? of (?:business|management)|\bbusiness admin\w* dep|\bmanagement dep'),
 ]),
 'sha': ('كلية الشريعة وأصول الدين', 'College of Sharia and Fundamentals of Religion', [
   ('usul', 'أصول الدين', 'Fundamentals of Religion', r'\bdep\w*\.? of (?:the )?(?:fundamentals|usul|islamic stud|quran|hadith|aqeed)'),
   ('sharia', 'الشريعة', 'Sharia', r'\bdep\w*\.? of (?:islamic )?(?:sharia|shari|fiqh|jurisp)|\bsharia dep'),
 ]),
 'lang': ('كلية اللغات والترجمة', 'College of Languages and Translation', [
   ('trans', 'الترجمة', 'Translation', r'\bdep\w*\.? of translation|\btranslation dep'),
   ('engl', 'اللغة الإنجليزية', 'English Language', r'\benglish|\blinguist'),
 ]),
 'shr': ('كلية العلوم والآداب بشرورة', 'College of Science and Arts, Sharurah', [
   ('schem', 'الكيمياء', 'Chemistry', r'\bchemistry'),
   ('sphys', 'الفيزياء', 'Physics', r'\bphysics?\b'),
   ('smath', 'الرياضيات', 'Mathematics', r'\bmathemati|\bmaths?\b'),
   ('scs', 'علوم الحاسب', 'Computer Science', r'\bcomputer|\binformation sys'),
   ('sbio', 'الأحياء', 'Biology', r'\bbiolog'),
   ('seng', 'اللغة الإنجليزية', 'English Language', r'\benglish'),
   ('sadm', 'العلوم الإدارية', 'Administrative Sciences', r'\badministrat|\bbusiness|\baccount'),
 ]),
 'app': ('الكلية التطبيقية', 'Applied College', [
   ('ais', 'نظم المعلومات والحاسب', 'Information Systems and Computing', r'\bdep\w*\.? of (?:information|computer)|\bcomputer'),
   ('aadm', 'العلوم الإدارية', 'Administrative Programs', r'\bbusiness|\badministrat|\baccount|\bmarket'),
   ('aams', 'العلوم الطبية التطبيقية', 'Applied Medical Sciences', r'\bapplied medical'),
 ]),
}
GENERAL = ('gen', 'القسم غير مذكور في الأبحاث', 'Department not stated in publications')

U = r'(?:college|coll\.?|collage|faculty|fac\.?|school|colleges|departments?|dept\.?)'
COLLEGE_RX = [  # order matters
 ('shr', r'sharou?ra|sharu?rah|sharurh|sharorah|shrourah|sharura'),
 ('app', r'community college|college of community|applied college|college of applied(?! med)'),
 ('ams', r'applied (?:medical|health) sci|applied medical|medical applied'),
 ('dent', r'\bdentist|\bdental|\bdentisry'),
 ('pharm', r'(?:' + U + r')\W+(?:of )?(?:clinical )?pharmacy|pharmacy (?:college|faculty)|\bpharmaceutics|\bpharmacogn|\bpharmaceutical chem'),
 ('nurs', r'\bnursing'),
 ('cs', r'(?:college|faculty|school|collage) of (?:the )?comp|\bcsis\b|comput\w+ sciences? (?:and|&) information sys|computer science college'),
 ('eng', r'(?:college|faculty|school|collage|coll\.?|fac\.?) of eng|engineering college|engineering faculty'),
 ('lang', r'(?:college|faculty|school) of (?:foreign )?lang|languages (?:and|&) translation'),
 ('edu', r'(?:college|faculty|school) of education|education college'),
 ('adm', r'(?:college|faculty|school) of (?:business|admin)|administrati(?:ve|on) sciences?|business administrati'),
 ('sha', r'\bshari.?a|fundamentals of religion|usul al'),
 ('med', r'(?:college|faculty|school|collage) of medic(?!al app)|medical college|college of health|school of medicine'),
 ('sci', r'(?:college|faculty|school|collage|coll\.?|fac\.?) of (?:sci|art)|sciences? (?:and|&) arts?|arts? (?:and|&) sciences?|science college|faculty of natural'),
]
COLLEGE_RX = [(k, re.compile(r, re.I)) for k, r in COLLEGE_RX]
DEPT_RX = {c: [(d[0], re.compile(d[3], re.I)) for d in v[2]] for c, v in COLLEGES.items()}

# A department named without its college. Only names one college has.
ONLY = [('ams', 'lab', r'clinical laborator|medical laborator'), ('ams', 'radi', r'radiological sci'), ('ams', 'rehab', r'rehabilitation sci|physical therapy|physiotherapy'),
 ('eng', 'elec', r'electrical (?:and \w+ )?eng|electrical dep'), ('eng', 'civil', r'civil (?:and \w+ )?eng'), ('eng', 'mech', r'mechanical (?:and \w+ )?eng'),
 ('eng', 'cheme', r'chemical eng'), ('eng', 'arch', r'architectural eng|dep\w*\.? of architect'), ('cs', 'net', r'networks? (?:and|&) communication'),
 ('cs', 'is', r'dep\w*\.? of information sys|information systems? dep'), ('cs', 'cs', r'dep\w*\.? of comput\w+ sci|computer sciences? dep'),
 ('sci', 'chem', r'(?:dep\w*\.?|section) (?:of )?chemistry|chemistry dep'), ('sci', 'phys', r'dep\w*\.? (?:of )?physics|physics dep'),
 ('sci', 'math', r'dep\w*\.? (?:of )?mathemat|mathematics dep'), ('sci', 'bio', r'dep\w*\.? (?:of )?biolog|biology dep'), ('sci', 'arab', r'dep\w*\.? of arabic'),
 ('lang', 'engl', r'dep\w*\.? of english|english dep'), ('edu', 'sped', r'special education'), ('edu', 'ecd', r'kindergarten'), ('edu', 'curr', r'curricul'),
 ('pharm', 'clin', r'clinical pharmacy'), ('med', 'obgy', r'dep\w*\.? of obste'), ('med', 'surg', r'dep\w*\.? of (?:general )?surgery'), ('med', 'int', r'dep\w*\.? of internal med'),
 ('med', 'fam', r'dep\w*\.? of family')]
ONLY = [(c, d, re.compile(r, re.I)) for c, d, r in ONLY]


# --- Arabic affiliations (patterns are written in the folded spelling made by fold()) ---
def fold(s):
    s = unicodedata.normalize('NFKC', s or '')
    s = ''.join(c for c in unicodedata.normalize('NFKD', s) if not unicodedata.combining(c)).replace('ـ', '')
    s = s.translate(str.maketrans('کیىیہةأإآٱھگ', 'كيييههااااهك'))
    return re.sub(r'\s+', ' ', s).strip()
AR_COLLEGE = [('shr', r'شرور[هاة]'), ('app', r'كليه المجتمع|الكليه التطبيقيه'), ('ams', r'الطبيه التطبيقيه'), ('dent', r'طب الاسنان'), ('pharm', r'الصيدله'), ('nurs', r'التمريض'),
 ('cs', r'(?:علوم )?الحاسب'), ('lang', r'كليه اللغات|اللغات والترجمه'), ('adm', r'العلوم الاداريه|كليه اداره الاعمال|قسم (?:اداره الاعمال|المحاسبه|القانون|الانظمه)'), ('sha', r'الشريعه|اصول الدين|الدراسات الاسلاميه'),
 ('sci', r'العلوم و ?ال[اد]+ا?ب|كليه العلوم|كليه الاداب|قسم اللغه العربيه|اللغه العربيه وادابها'), ('edu', r'التربيه|التربوي|رياض الاطفال|الطفوله|علم النفس'), ('eng', r'كليه الهندسه|الهندسه (?:المدنيه|الكهربائيه|الميكانيكيه|المعماريه)'), ('med', r'كليه الطب')]
AR_COLLEGE = [(k, re.compile(r)) for k, r in AR_COLLEGE]
AR_DEPT = {'sci': [('arab', r'العربي|النحو|البلاغه|الادب والنقد|الاداب والنقد'), ('chem', r'الكيمياء'), ('phys', r'الفيزياء'), ('math', r'الرياضيات'), ('bio', r'الاحياء')],
 'edu': [('sped', r'التربيه الخاصه|صعوبات التعلم|الاعاقه'), ('ecd', r'رياض الاطفال|الطفوله'), ('curr', r'المناهج|طرق التدريس|تقنيات التعليم'), ('pe', r'التربيه البدنيه|الرياضيه'), ('psy', r'علم النفس|علم نفس|الصحه النفسيه|القياس والتقويم|الارشاد|قسم التربيه|الاداره التربويه|القياده التربويه|اصول التربيه')],
 'adm': [('acc', r'المحاسبه'), ('law', r'القانون|الانظمه'), ('mkt', r'التسويق'), ('hr', r'الموارد البشريه'), ('pub', r'الاداره العامه'), ('eco', r'الاقتصاد|الماليه'), ('bus', r'قسم اداره الاعمال|اداره الاعمال المش|اداره الاعمال المساعد')],
 'sha': [('usul', r'قسم اصول الدين|التفسير|علوم القران|القراءات|الحديث|السنه|العقيده|الثقافه الاسلاميه'), ('sharia', r'قسم الشريعه|الفقه|الانظمه|القضاء')],
 'lang': [('trans', r'قسم الترجمه'), ('engl', r'الانجليزيه|اللغويات')],
 'shr': [('schem', r'الكيمياء'), ('sphys', r'الفيزياء'), ('smath', r'الرياضيات'), ('scs', r'الحاسب'), ('seng', r'الانجليزيه'), ('sadm', r'الاداريه|اداره')]}
AR_DEPT = {c: [(d, re.compile(r)) for d, r in v] for c, v in AR_DEPT.items()}
VALID = re.compile(r'n[ae][jg]e?a?ra?n|نجران|نجــران', re.I)
PERSIAN = re.compile('دانش[گک]اه|دانشکده')

def ours(raw):
    """False for strings OpenAlex attached to the university by mistake (e.g. a misspelt Tehran in Persian)."""
    return not PERSIAN.search(raw or '')

def names_us(raw):
    s = fold(raw)
    return bool(re.search(r'na[jg]a?ran univ|univ\w* (?:of )?na[jg]ran', s, re.I) or 'جامعه نجران' in s)


def norm(s):
    s = unicodedata.normalize('NFKC', s or '')
    return re.sub(r'\s+', ' ', s).strip()


def najran_part(s):
    """Some strings chain several universities; keep the segment(s) that belong to Najran."""
    segs = [x for x in re.split(r';|\s\|\s', s) if x.strip()]
    if len(segs) > 1:
        k = [x for x in segs if re.search(r'na[jg]e?ran', x, re.I)]
        if k: return ' ; '.join(k)
    return s


def classify(raw):
    """(college id or None, dept id or None)"""
    s = najran_part(norm(raw))
    col = next((c for c, rx in COLLEGE_RX if rx.search(s)), None)
    if col:
        return col, next((d for d, rx in DEPT_RX[col] if rx.search(s)), None)
    for c, d, rx in ONLY:
        if rx.search(s): return c, d
    if re.search('[ء-ي]', s):
        f = fold(s); col = next((c for c, rx in AR_COLLEGE if rx.search(f)), None)
        if col: return col, next((d for d, rx in AR_DEPT.get(col, []) if rx.search(f)), None)
    return None, None


# --- Research centres, units and labs: independent of the colleges ---
# id -> (kind, Arabic, English, regex on the folded string, colour, deep shade, motif)
CENTRES = {
 'amnrc': ('centre', 'مركز المواد المتقدمة وبحوث النانو', 'Advanced Materials and Nano-Research Centre', r'cent(?:er|re)s? (?:for|of) sensors|\bpcsed\b|المركز الواعد|advanced materials? (?:and|&) nano|\bamnrc\b|\bcamne\b|\bamnel\b|nano[ -]?(?:technology )?research cent|بحوث النانو', '#0F7C8C', '#07383F'),
 'serc': ('centre', 'مركز البحوث العلمية والهندسية', 'Science and Engineering Research Centre', r'(?:science|scientific)s? (?:and|&) engineering research|\bserc\b|البحوث (?:العلميه والهندسيه|الهندسيه والعلميه)', '#B45512', '#54260A'),
 'hrc': ('centre', 'مركز البحوث الصحية', 'Health Research Centre', r'health research cent|cent(?:er|re) (?:for|of) health research|medical research cent|البحوث الصحيه', '#B3262E', '#540F15'),
 'sehrc': ('centre', 'مركز البحوث الشرعية والتربوية والإنسانية', 'Sharia, Educational and Humanities Research Centre', r'humanit\w+ (?:and \w+ )?research cent|humanit\w+ research|cent(?:er|re) (?:for|of) shari|\bsehrc\b|البحوث الشرعيه', '#3F7D3A', '#1C3B1A'),
 'eqru': ('unit', 'وحدة أبحاث الربع الخالي', 'Empty Quarter Research Unit', r'empty q\w+ (?:res\w+ )?(?:unit|cent)|الربع الخالي', '#8C6A1E', '#40300B'),
 'stem': ('unit', 'معمل تدريب رواد STEM', 'STEM Pioneers Training Lab', r'stem pioneers', '#1C5D99', '#0C2C4B'),
 'etrl': ('unit', 'معمل أبحاث التقنيات الناشئة', 'Emerging Technologies Research Lab', r'emerging technolog\w+ research lab|\betrl\b', '#4B4FC9', '#20225F'),
 'rpu': ('unit', 'وحدة الوقاية من الإشعاع', 'Radiation Protection Unit', r'unit of radiation protection|radiation protection unit', '#4A5B70', '#212B37'),
}
# shown on the site, in the order of the university's own research centres page; the others stay defined above and
# come back by adding their id here
# the sensors centre was renamed: its work belongs to the present centre
FORMER = {'amnrc': ('المركز الواعد للمجسات والأجهزة الإلكترونية', 'Promising Centre for Sensors and Electronic Devices (PCSED)')}
OFFICIAL = ['amnrc', 'serc', 'hrc', 'sehrc']
_CRX = {k: re.compile(v[3], re.I) for k, v in CENTRES.items() if k in OFFICIAL}


def centres(raw):
    s = fold(najran_part(norm(raw))).replace('‐', '-').replace('‑', '-').replace('–', '-')
    full = fold(norm(raw)).replace('‐', '-').replace('‑', '-').replace('–', '-')  # this centre's names are unique to Najran, so look at the whole string
    return [k for k, rx in _CRX.items() if rx.search(full if k == 'amnrc' else s)]
