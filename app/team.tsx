import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  Image,
  type ImageSourcePropType,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';

import AsrarPhoto from '@/assets/team/asrar.jpeg';
import DamodharanPhoto from '@/assets/team/Dr.Damodharan.jpeg';
import PriyaPhoto from '@/assets/team/priya.jpeg';
import SharefaPhoto from '@/assets/team/Sharefa.jpeg';
import SugenaPhoto from '@/assets/team/sugena.jpeg';
import TejasPhoto from '@/assets/team/TejasB.png';
import { AppHeader, AppText, ScreenContainer } from '@/components/ui';
import { useAppLocale } from '@/hooks/useAppLocale';
import { masariColors, masariRadii, masariShadows } from '@/styles/tokens';

interface TeamMember {
  readonly id: string;
  readonly photo: ImageSourcePropType;
  readonly nameEn: string;
  readonly nameAr: string;
  readonly titleEn: string;
  readonly titleAr: string;
  readonly cardTextEn: string;
  readonly cardTextAr: string;
  readonly shortBioEn: string;
  readonly shortBioAr: string;
}

const TEAM_MEMBERS: readonly TeamMember[] = [
  {
    id: 'damodharan',
    photo: DamodharanPhoto,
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
    photo: AsrarPhoto,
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
    photo: SharefaPhoto,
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
    photo: TejasPhoto,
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
    photo: SugenaPhoto,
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
    photo: PriyaPhoto,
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

export default function MeetTheTeamScreen(): React.JSX.Element {
  const locale = useAppLocale();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const [openCardIds, setOpenCardIds] = useState<Record<string, boolean>>({});

  const ar = locale.isRTL;
  const columns = width >= 1060 ? 3 : width >= 680 ? 2 : 1;
  const cardWidthStyle =
    columns === 3
      ? styles.colThree
      : columns === 2
        ? styles.colTwo
        : styles.colOne;

  const toggleCard = (id: string) => {
    setOpenCardIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <ScreenContainer
      scrollable
      edges={['top', 'bottom', 'left', 'right']}
      contentStyle={styles.container}>
      <AppHeader
        title={ar ? 'تعرّف على الفريق' : 'Meet the team'}
        onBack={() => {
          if (router.canGoBack()) {
            router.back();
          } else {
            router.replace('/');
          }
        }}
        backLabel={ar ? 'رجوع' : 'Back'}
      />

      <View style={styles.body}>
        <View style={[styles.introCard, masariShadows.card]}>
          <AppText
            variant="title"
            weight="700"
            accessibilityRole="header"
            style={{ textAlign: locale.textAlignStart }}>
            {ar ? 'تعرّف على الفريق' : 'Meet the team'}
          </AppText>
          <AppText
            variant="body"
            muted
            style={{ textAlign: locale.textAlignStart }}>
            {ar
              ? 'يساعدك الذكاء الاصطناعي على الاستعداد، لكن أشخاصاً حقيقيين يطوّرونه ويختبرونه ويتحمّلون مسؤوليته.'
              : 'AI helps you prepare. People build it, test it and stay responsible for it.'}
          </AppText>
        </View>

        <View
          style={[
            styles.grid,
            { flexDirection: ar && columns > 1 ? 'row-reverse' : 'row' },
          ]}>
          {TEAM_MEMBERS.map((member) => {
            const name = ar ? member.nameAr : member.nameEn;
            const roleTitle = ar ? member.titleAr : member.titleEn;
            const cardText = ar ? member.cardTextAr : member.cardTextEn;
            const shortBio = ar ? member.shortBioAr : member.shortBioEn;
            const isOpen = Boolean(openCardIds[member.id]);

            return (
              <View key={member.id} style={[styles.cardWrap, cardWidthStyle]}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded: isOpen }}
                  accessibilityLabel={`${name} — ${roleTitle}`}
                  onPress={() => toggleCard(member.id)}
                  style={[styles.card, masariShadows.card]}>
                  <View style={styles.photoFrame}>
                    <Image
                      source={member.photo}
                      accessibilityLabel={name}
                      alt={name}
                      resizeMode="cover"
                      style={styles.photo}
                    />
                  </View>

                  <View style={styles.cardContent}>
                    <AppText
                      variant="subtitle"
                      weight="700"
                      style={{ textAlign: locale.textAlignStart }}>
                      {name}
                    </AppText>
                    <AppText
                      variant="caption"
                      weight="700"
                      style={[
                        styles.roleTitle,
                        { textAlign: locale.textAlignStart },
                      ]}>
                      {roleTitle}
                    </AppText>
                    <AppText
                      variant="bodySmall"
                      style={{ textAlign: locale.textAlignStart }}>
                      {cardText}
                    </AppText>

                    <View
                      style={[
                        styles.expandRow,
                        { flexDirection: locale.rowDirection },
                      ]}>
                      <AppText
                        variant="caption"
                        weight="700"
                        style={{ color: masariColors.primary }}>
                        {isOpen
                          ? ar
                            ? 'إخفاء النبذة القصيرة'
                            : 'Hide short bio'
                          : ar
                            ? 'نبذة قصيرة'
                            : 'Short bio'}
                      </AppText>
                      <Ionicons
                        name={isOpen ? 'chevron-up' : 'chevron-down'}
                        size={16}
                        color={masariColors.primary}
                      />
                    </View>

                    {isOpen ? (
                      <View style={styles.bioBox}>
                        <AppText
                          variant="caption"
                          weight="700"
                          muted
                          style={{ textAlign: locale.textAlignStart }}>
                          {ar ? 'نبذة قصيرة' : 'Short bio'}
                        </AppText>
                        <AppText
                          variant="bodySmall"
                          muted
                          style={[
                            styles.bioText,
                            { textAlign: locale.textAlignStart },
                          ]}>
                          {shortBio}
                        </AppText>
                      </View>
                    ) : null}
                  </View>
                </Pressable>
              </View>
            );
          })}
        </View>

        <AppText
          variant="caption"
          muted
          style={[styles.footerNote, { textAlign: 'center' }]}>
          {ar
            ? 'صور شخصية معدّلة بالذكاء الاصطناعي'
            : 'Portraits edited with AI.'}
        </AppText>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingBottom: 32,
  },
  body: {
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 18,
    maxWidth: 1180,
    width: '100%',
    alignSelf: 'center',
  },
  introCard: {
    backgroundColor: masariColors.surface,
    borderRadius: masariRadii.xl,
    borderWidth: 1,
    borderColor: masariColors.border,
    padding: 18,
    gap: 8,
  },
  grid: {
    flexWrap: 'wrap',
    marginHorizontal: -8,
    rowGap: 16,
  },
  cardWrap: {
    paddingHorizontal: 8,
  },
  colOne: {
    width: '100%',
  },
  colTwo: {
    width: '50%',
  },
  colThree: {
    width: '33.3333%',
  },
  card: {
    backgroundColor: masariColors.surface,
    borderRadius: masariRadii.xl,
    borderWidth: 1,
    borderColor: masariColors.border,
    overflow: 'hidden',
    flexGrow: 1,
  },
  photoFrame: {
    width: '100%',
    aspectRatio: 1,
    backgroundColor: masariColors.surfaceSubtle,
    borderBottomWidth: 1,
    borderBottomColor: masariColors.border,
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  cardContent: {
    padding: 16,
    gap: 8,
  },
  roleTitle: {
    color: masariColors.primary,
  },
  expandRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 6,
    marginTop: 2,
    borderTopWidth: 1,
    borderTopColor: masariColors.border,
  },
  bioBox: {
    marginTop: 4,
    padding: 12,
    borderRadius: masariRadii.md,
    backgroundColor: masariColors.surfaceSubtle,
    gap: 4,
  },
  bioText: {
    lineHeight: 20,
  },
  footerNote: {
    marginTop: 6,
  },
});
