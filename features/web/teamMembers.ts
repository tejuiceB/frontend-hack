import type { ImageSourcePropType } from 'react-native';

import AsrarPhoto from '@/assets/team/asrar.jpeg';
import DamodharanPhoto from '@/assets/team/Dr.Damodharan.jpeg';
import PriyaPhoto from '@/assets/team/priya.jpeg';
import SharefaPhoto from '@/assets/team/Sharefa.jpeg';
import SugenaPhoto from '@/assets/team/sugena.jpeg';
import TejasPhoto from '@/assets/team/TejasB.png';

export interface TeamMemberRecord {
  readonly id: string;
  readonly indexLabel: string;
  readonly photo: ImageSourcePropType;
  readonly pillarEn: string;
  readonly pillarAr: string;
  readonly highlightEn: string;
  readonly highlightAr: string;
  readonly nameEn: string;
  readonly nameAr: string;
  readonly titleEn: string;
  readonly titleAr: string;
  readonly cardTextEn: string;
  readonly cardTextAr: string;
  readonly shortBioEn: string;
  readonly shortBioAr: string;
}

export const TEAM_PAGE_COPY = {
  kickerEn: 'HUMAN ACCOUNTABILITY & LEADERSHIP',
  kickerAr: 'المسؤولية البشرية وقيادة المشروع',
  titleEn: 'Meet the team',
  titleAr: 'تعرّف على الفريق',
  subtitleEn:
    'AI helps you prepare. People build it, test it and stay responsible for it.',
  subtitleAr:
    'يساعدك الذكاء الاصطناعي على الاستعداد، لكن أشخاصاً حقيقيين يطوّرونه ويختبرونه ويتحمّلون مسؤوليته.',
  expandAllEn: 'Expand all bios',
  expandAllAr: 'عرض جميع النبذ',
  collapseAllEn: 'Collapse all bios',
  collapseAllAr: 'طيّ جميع النبذ',
  readBioEn: 'Short bio',
  readBioAr: 'نبذة قصيرة',
  hideBioEn: 'Hide short bio',
  hideBioAr: 'إخفاء النبذة القصيرة',
  spotlightEn: 'Full profile',
  spotlightAr: 'الملف الكامل',
  portraitsNoteEn: 'Portraits edited with AI.',
  portraitsNoteAr: 'صور شخصية معدّلة بالذكاء الاصطناعي',
  pillars: [
    {
      icon: 'ribbon-outline' as const,
      en: '25+ Years UAE Career & TVET Leadership',
      ar: '+25 عاماً في التعليم والتدريب المهني بالإمارات',
    },
    {
      icon: 'language-outline' as const,
      en: 'Authentic Arabic-First Student & Parent UX',
      ar: 'تجربة عربية أصيلة للطلبة وأولياء الأمور',
    },
    {
      icon: 'shield-checkmark-outline' as const,
      en: 'Cryptographic 2-Level Approval Lock',
      ar: 'قفل موافقة ثنائي مشفّر لحماية القُصّر',
    },
    {
      icon: 'checkmark-done-circle-outline' as const,
      en: 'End-to-End Student & Guardian QA',
      ar: 'اختبارات جودة شاملة من منظور الأسرة والطالب',
    },
  ],
} as const;

export const TEAM_MEMBERS: readonly TeamMemberRecord[] = [
  {
    id: 'damodharan',
    indexLabel: '01',
    photo: DamodharanPhoto,
    pillarEn: 'Vision & UAE Pathways',
    pillarAr: 'الرؤية ومسارات العمل',
    highlightEn: '25+ yrs · ADVETI Abu Dhabi · Industry Apprenticeships',
    highlightAr: '+25 عاماً · معهد أبوظبي للتعليم والتدريب المهني',
    nameEn: 'Dr. Damodharan Varadarajan',
    nameAr: 'د. داموداران فاراداراجان',
    titleEn: 'Project Lead and Mentor',
    titleAr: 'قيادة المشروع والإرشاد المهني',
    cardTextEn:
      'Leads TawteenPro and guides students towards work, with more than 25 years in education and training.',
    cardTextAr:
      'قيادة TawteenPro وإرشاد الطلبة نحو سوق العمل، بخبرة تزيد على 25 عاماً في التعليم والتدريب.',
    shortBioEn:
      'Dr. Damodharan has more than 25 years of experience in education, accounting and advisory work across the UAE, Oman, India and Australia. At ADVETI in Abu Dhabi, this included building work-placement and apprenticeship pathways with Hilton, Carrefour, Etihad and Emirates. That experience shapes TawteenPro’s path from the classroom to a first private-sector role.',
    shortBioAr:
      'خبرة تزيد على 25 عاماً في التعليم والمحاسبة والاستشارات في الإمارات وعُمان والهند وأستراليا. شملت هذه الخبرة بناء مسارات للتدريب العملي والتلمذة المهنية في معهد أبوظبي للتعليم والتدريب المهني، بالتعاون مع هيلتون وكارفور والاتحاد وطيران الإمارات. وتنعكس هذه الخبرة على رحلة TawteenPro من الدراسة إلى أول فرصة في القطاع الخاص.',
  },
  {
    id: 'asraar',
    indexLabel: '02',
    photo: AsrarPhoto,
    pillarEn: 'AI Research & Evaluation',
    pillarAr: 'أبحاث الذكاء والتقييم',
    highlightEn: 'PhD Management · AI Adoption & Higher-Ed Research',
    highlightAr: 'دكتوراه في الإدارة · أبحاث تبنّي الذكاء الاصطناعي',
    nameEn: 'Dr. Asraar Ahmed',
    nameAr: 'د. أسرار أحمد',
    titleEn: 'Project Guide',
    titleAr: 'توجيه المشروع',
    cardTextEn:
      'Guides our research and studies test results and user feedback to check what works.',
    cardTextAr:
      'توجيه البحث ودراسة نتائج الاختبارات وآراء المستخدمين لمعرفة ما ينجح.',
    shortBioEn:
      'Dr. Asraar is an Associate Professor at Alliance University, Bengaluru, teaching AI for business automation, analytics and machine learning. Dr. Asraar holds a PhD in Management and has published research on how people accept new technology, including studies with Emirati students and on ChatGPT in higher education. At TawteenPro, this expertise guides testing and user feedback.',
    shortBioAr:
      'أستاذ مشارك في جامعة ألاينس في بنغالورو، في مجالات الذكاء الاصطناعي لأتمتة الأعمال والتحليلات وتعلّم الآلة. يحمل درجة الدكتوراه في الإدارة، وله أبحاث منشورة حول تقبّل التقنيات الجديدة، منها دراسات شملت طلبة إماراتيين وأخرى عن استخدام ChatGPT في التعليم العالي. وتوجّه هذه الخبرة اختبارات TawteenPro ودراسة آراء المستخدمين.',
  },
  {
    id: 'sharefa',
    indexLabel: '03',
    photo: SharefaPhoto,
    pillarEn: 'Arabic UX & Digital Learning',
    pillarAr: 'تجربة العربية والتعلّم الرقمي',
    highlightEn: 'Abu Dhabi · HCT · 250 UAE Public Schools LMS Lead',
    highlightAr: 'أبوظبي · كليات التقنية العليا · أنظمة التعلّم في 250 مدرسة',
    nameEn: 'Sharefa Hajjat',
    nameAr: 'شريفة حجات',
    titleEn: 'Arabic Lead',
    titleAr: 'مسؤولة اللغة العربية',
    cardTextEn:
      'Makes sure students and parents get clear guidance in Arabic.',
    cardTextAr: 'إرشاد واضح باللغة العربية للطلبة وأولياء الأمور.',
    shortBioEn:
      'Sharefa is a digital-learning specialist based in Abu Dhabi, with 11 years at HCT’s Dubai Women’s College. As Head of Digital Learning at Second Step, Sharefa led work on the Ministry of Education’s learning and student information systems across 250 public schools. Sharefa founded the Arab eLearning Academy and leads TawteenPro’s Arabic experience.',
    shortBioAr:
      'شريفة متخصصة في التعلّم الرقمي ومقيمة في أبوظبي، ولديها خبرة 11 عاماً في كلية دبي للطالبات التابعة لكليات التقنية العليا. قادت، بصفتها رئيسة التعلّم الرقمي في شركة Second Step، العمل على أنظمة التعلّم ومعلومات الطلبة لوزارة التربية والتعليم في 250 مدرسة حكومية. وهي مؤسّسة أكاديمية التعلّم الإلكتروني العربية، وتقود تجربة TawteenPro باللغة العربية.',
  },
  {
    id: 'tejas',
    indexLabel: '04',
    photo: TejasPhoto,
    pillarEn: 'Agentic AI & Security',
    pillarAr: 'الوكلاء الأذكياء والأمان',
    highlightEn: 'Google ADK & Gemini · Intel AI Hackathon Winner',
    highlightAr: 'Google ADK & Gemini · الفائز بهاكاثون إنتل للذكاء الاصطناعي',
    nameEn: 'Tejas Bhurbhure',
    nameAr: 'تيجاس بوربوري',
    titleEn: 'Engineering and Development',
    titleAr: 'الهندسة والتطوير',
    cardTextEn: 'Builds the AI agents and the approval lock.',
    cardTextAr: 'تطوير وكلاء الذكاء الاصطناعي ونظام قفل الموافقات.',
    shortBioEn:
      'Tejas is an AI developer with a B.Tech in Artificial Intelligence and Machine Learning. Tejas won the Intel AI Hackathon 2025 and was selected for Google AI Agentic Day 2025. Earlier work includes a multilingual AI assistant for farmers, built with Google Gemini, LangChain and Google ADK. Tejas builds TawteenPro’s agents and approval lock.',
    shortBioAr:
      'مطوّر ذكاء اصطناعي يحمل بكالوريوس التكنولوجيا في الذكاء الاصطناعي وتعلّم الآلة. فاز في هاكاثون إنتل للذكاء الاصطناعي 2025، واختير للمشاركة في يوم Google للوكلاء الأذكياء 2025. من أعماله السابقة مساعد ذكي متعدد اللغات للمزارعين باستخدام Google Gemini وLangChain وGoogle ADK. ويتولى في TawteenPro تطوير الوكلاء ونظام قفل الموافقات.',
  },
  {
    id: 'sugena',
    indexLabel: '05',
    photo: SugenaPhoto,
    pillarEn: 'Product Interface & Craft',
    pillarAr: 'تصميم الواجهات والتجربة',
    highlightEn: 'Multi-Role Dashboards · Student & Guardian Screens',
    highlightAr: 'تصميم لوحات الطلبة وأولياء الأمور وتجربة الاستخدام',
    nameEn: 'Sugena Munavara',
    nameAr: 'سوجينا منورة',
    titleEn: 'User Interface and Development',
    titleAr: 'واجهة المستخدم والتطوير',
    cardTextEn: 'Designs and builds the student and parent screens.',
    cardTextAr: 'تصميم شاشات الطلبة وأولياء الأمور وتطويرها.',
    shortBioEn:
      'Sugena is a Computer Science engineering student at Sri Krishna College of Technology, graduating in 2027, with internship experience in app development and generative AI. Projects include NeuroLearn AI, a learning platform with separate dashboards for students, teachers and parents. Sugena brings that experience to TawteenPro’s student and parent screens.',
    shortBioAr:
      'طالبة هندسة علوم الحاسوب في كلية سري كريشنا للتكنولوجيا، ومن المتوقع تخرّجها عام 2027، ولديها خبرة تدريبية في تطوير التطبيقات والذكاء الاصطناعي التوليدي. من مشاريعها منصة NeuroLearn AI للتعلّم، التي تضم لوحات منفصلة للطلبة والمعلمين وأولياء الأمور. وتوظّف هذه الخبرة في تصميم شاشات الطلبة وأولياء الأمور في TawteenPro.',
  },
  {
    id: 'priya',
    indexLabel: '06',
    photo: PriyaPhoto,
    pillarEn: 'Quality & UAE Educators',
    pillarAr: 'ضمان الجودة والتعليم',
    highlightEn: 'UAE MoE Licensed Educator · 10+ Yrs Student Services',
    highlightAr: 'ترخيص وزارة التربية بالإمارات · +10 سنوات في خدمات الطلبة',
    nameEn: 'Priya Lakshminarasimhan',
    nameAr: 'بريا لاكشمي ناراسيمهان',
    titleEn: 'Quality and Presentation',
    titleAr: 'الجودة والعرض',
    cardTextEn:
      'Tests the software and prepares and checks the slides and videos.',
    cardTextAr: 'اختبار التطبيق وإعداد الشرائح ومقاطع الفيديو ومراجعتها.',
    shortBioEn:
      'Priya is a mathematics teacher and student-services professional with more than 10 years of experience, including schools and training centres in Dubai and Abu Dhabi. Priya has a Master of Computer Applications and a teaching licence from the UAE Ministry of Education. At TawteenPro, Priya tests the app as a student or parent would use it and prepares the presentation.',
    shortBioAr:
      'معلمة رياضيات ومتخصصة في خدمات الطلبة، بخبرة تزيد على 10 سنوات شملت مدارس ومراكز تدريب في دبي وأبوظبي. تحمل درجة الماجستير في تطبيقات الحاسوب ورخصة تدريس من وزارة التربية والتعليم في الإمارات. وتختبر في TawteenPro التطبيق من منظور الطالب وولي الأمر، وتُعدّ العرض التقديمي.',
  },
];
