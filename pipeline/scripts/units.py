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
   ('lab', 'علوم المختبرات الإكلينيكية', 'Clinical Laboratory Sciences', r'\blaborator(?:y|ies)\b|\blab\b|\bclinical lab|\bmicrobiolog|\bbiochem|\bha?ematolog|\bhistopath'),
   ('radi', 'العلوم الإشعاعية', 'Radiological Sciences', r'\bradiolog|\bmedical imaging|\bmedical physics'),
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
    return None, None
