import type { SiteContent } from "../lib/contentModel";

export const DEMO_BATCH_ID = "dmc-cms-demo-published-v1";
const placeholder = (seed: string, width = 1600, height = 1000) =>
  \`https://picsum.photos/seed/dmc-\${seed}/\${width}/\${height}\`;

type BlockDraft = {
  type: "heading" | "paragraph" | "image" | "quote" | "list" | "callout" | "divider";
  textAr?: string; textFr?: string; imageUrl?: string; imageAltAr?: string; imageAltFr?: string;
  captionAr?: string; captionFr?: string; itemsAr?: string[]; itemsFr?: string[];
};
type ContentSpec = {
  contentType: SiteContent["contentType"]; slug: string; titleAr: string; titleFr: string;
  subtitleAr: string; subtitleFr: string; summaryAr: string; summaryFr: string; category: string;
  layout: SiteContent["heroLayout"]; width: SiteContent["contentWidth"]; cover: string;
  location?: string; completedAt?: string; expiresAt?: string; showCover?: boolean;
  showDate?: boolean; showAuthor?: boolean; featured?: boolean; blocks: BlockDraft[];
};

const h = (textAr: string, textFr: string): BlockDraft => ({ type: "heading", textAr, textFr });
const p = (textAr: string, textFr: string): BlockDraft => ({ type: "paragraph", textAr, textFr });
const q = (textAr: string, textFr: string): BlockDraft => ({ type: "quote", textAr, textFr });
const c = (textAr: string, textFr: string): BlockDraft => ({ type: "callout", textAr, textFr });
const d = (): BlockDraft => ({ type: "divider" });
const l = (itemsAr: string[], itemsFr: string[]): BlockDraft => ({ type: "list", itemsAr, itemsFr });
const img = (seed: string, captionAr: string, captionFr: string): BlockDraft => ({
  type: "image", imageUrl: placeholder(seed, 1400, 900),
  imageAltAr: "صورة تجريبية للمعاينة وليست صورة توثيقية لمشروع فعلي.",
  imageAltFr: "Visuel de démonstration, non documentaire et non lié à une réalisation réelle.",
  captionAr, captionFr,
});

const specs: ContentSpec[] = [
  {
    contentType: "project", slug: "demo-hotel-housekeeping-program",
    titleAr: "نموذج مشروع: برنامج نظافة متكامل لمرفق فندقي",
    titleFr: "Projet exemple : programme intégré de propreté hôtelière",
    subtitleAr: "نموذج لعرض نطاق خدمات التنظيف والتشغيل اليومي",
    subtitleFr: "Exemple de présentation d'un périmètre de nettoyage et d'exploitation quotidienne",
    summaryAr: "بطاقة توضيحية تشرح كيف يمكن تقديم نطاق خدمة تنظيف فندقي، من الغرف والممرات إلى المساحات المشتركة، مع توضيح آلية المتابعة وضبط الجودة.",
    summaryFr: "Fiche illustrative présentant un périmètre de nettoyage hôtelier, des chambres aux espaces communs, avec une méthode de suivi et de contrôle qualité.",
    category: "cleaning", layout: "editorial", width: "standard", cover: "hotel-lobby",
    location: "موقع افتراضي — الجزائر", completedAt: "2026-10-15", featured: true,
    blocks: [
      c("نموذج تجريبي منشور لاختبار تخطيط صفحة المشروع. لا يمثل عميلاً أو عقداً أو عملاً منفذاً من DMC Group.", "Exemple publié pour tester la mise en page. Il ne représente ni un client, ni un contrat, ni une réalisation de DMC Group."),
      h("نطاق الخدمة المقترح", "Périmètre de service proposé"),
      p("تبدأ الخطة بتحديد المساحات المشمولة، وتواتر التنظيف، والفترات المناسبة للعمل بما يراعي حركة النزلاء وطبيعة تشغيل المنشأة. تُضبط التفاصيل النهائية بعد المعاينة والاتفاق على نطاق العمل.", "Le programme commence par l'identification des espaces, des fréquences et des créneaux adaptés à l'activité de l'établissement. Les modalités finales sont définies après visite et validation du périmètre."),
      img("hotel-room", "صورة مؤقتة لمعاينة موضع الصورة داخل بطاقة المشروع.", "Image provisoire pour visualiser l'emplacement du visuel dans la fiche projet."),
      h("مراحل التشغيل", "Étapes opérationnelles"),
      l(["حصر الغرف والمرافق والمساحات ذات الأولوية.", "إعداد جدول عمل يومي وأسبوعي واضح.", "تحديد قوائم تحقق لكل مساحة.", "مراجعة الملاحظات وإغلاق المهام بعد التحقق."], ["Recenser les chambres, équipements et zones prioritaires.", "Établir un planning quotidien et hebdomadaire.", "Définir des listes de contrôle par espace.", "Examiner les remarques et clôturer les tâches après vérification."]),
      d(),
      q("جودة الخدمة تبدأ من وضوح نطاق العمل، ثم انتظام التنفيذ والتوثيق.", "La qualité du service commence par un périmètre clair, puis par une exécution et un suivi réguliers.")
    ]
  },
  {
    contentType: "project", slug: "demo-residential-building-refurbishment",
    titleAr: "نموذج مشروع: تهيئة المساحات المشتركة في إقامة سكنية",
    titleFr: "Projet exemple : remise en état des espaces communs d'une résidence",
    subtitleAr: "مثال لعرض أعمال التهيئة والتشطيبات",
    subtitleFr: "Exemple de présentation de travaux d'aménagement et de finition",
    summaryAr: "يوضح هذا النموذج كيف يمكن توثيق أعمال المداخل والممرات والجدران والأسطح، مع فصل نطاق الأعمال عن مراحل المعاينة والتسليم.",
    summaryFr: "Cet exemple montre comment présenter la remise en état des entrées, couloirs, murs et surfaces, en distinguant le périmètre des étapes de visite et de réception.",
    category: "construction", layout: "immersive", width: "wide", cover: "residential-lobby",
    location: "موقع افتراضي — وهران", completedAt: "2026-09-20", showAuthor: true,
    blocks: [
      c("بيانات وصور افتراضية لأغراض معاينة تخطيط المحتوى فقط. استبدلها بمواد مشروع موثّق قبل اعتمادها كمرجع أعمال.", "Données et visuels fictifs destinés à la prévisualisation. Remplacez-les par des éléments vérifiés avant de présenter ce contenu comme référence."),
      h("الأعمال التي يمكن أن يشملها النطاق", "Travaux pouvant être inclus"),
      p("تُبنى خطة التهيئة على حالة الموقع ومتطلبات المالك. وقد يشمل النطاق إصلاح الأسطح، معالجة التشققات البسيطة، إعادة الطلاء، وتحسين جاهزية الممرات والمداخل.", "Le programme est défini selon l'état des lieux et les besoins du propriétaire. Il peut inclure la réparation des surfaces, le traitement de fissures mineures, la peinture et l'amélioration des accès."),
      img("building-interior", "صورة تجريبية لمساحة داخلية.", "Visuel de démonstration d'un espace intérieur."),
      h("تسلسل التنفيذ", "Séquence d'intervention"),
      l(["معاينة الحالة وتسجيل الملاحظات.", "تحديد المواد والأعمال ضمن عرض مكتوب.", "تنظيم التنفيذ بما يقلل تعطيل السكان.", "المراجعة النهائية وتسليم قائمة الملاحظات المغلقة."], ["Visiter le site et consigner les observations.", "Définir les matériaux et travaux dans une offre écrite.", "Organiser l'intervention pour limiter la gêne des résidents.", "Effectuer la revue finale et remettre la liste des réserves clôturées."]),
      q("التفاصيل الصغيرة في المداخل والممرات تصنع الانطباع الأول عن المبنى.", "Les détails des entrées et des couloirs façonnent la première impression d'un bâtiment.")
    ]
  },
  {
    contentType: "project", slug: "demo-commercial-facility-maintenance",
    titleAr: "نموذج مشروع: خطة متابعة وصيانة لمرفق تجاري",
    titleFr: "Projet exemple : programme de suivi et de maintenance d'un site commercial",
    subtitleAr: "نموذج مختصر لتنسيق تدخلات الصيانة الدورية",
    subtitleFr: "Exemple compact de coordination des interventions préventives",
    summaryAr: "مثال على تنظيم طلبات الصيانة ومواعيد الفحص والملاحظات الفنية ضمن سجل متابعة موحد.",
    summaryFr: "Exemple d'organisation des demandes, inspections planifiées et observations techniques dans un registre de suivi commun.",
    category: "maintenance", layout: "compact", width: "narrow", cover: "commercial-maintenance",
    location: "موقع افتراضي — الجزائر العاصمة", completedAt: "2026-11-05", showCover: false, showDate: false,
    blocks: [
      c("هذا سجل افتراضي لشرح شكل صفحة المشروع، ولا يصف عقد صيانة أو منشأة حقيقية.", "Fiche fictive destinée à illustrer la page projet ; elle ne décrit aucun contrat ni établissement réel."),
      h("فكرة النموذج", "Objet de l'exemple"),
      p("يعرض هذا المحتوى قالباً مبسطاً لتوثيق الصيانة: ما الذي تمت معاينته، وما الإجراء المقترح، ومن يتابع التنفيذ، ومتى تتم المراجعة التالية.", "Ce contenu présente un modèle simplifié de suivi : éléments inspectés, action proposée, responsable du suivi et prochaine date de revue."),
      l(["سجل للملاحظات حسب الموقع.", "تصنيف الأولوية والأثر التشغيلي.", "تحديد موعد المتابعة والمسؤول.", "توثيق الإغلاق بعد التحقق."], ["Registre des observations par zone.", "Classement selon la priorité et l'impact opérationnel.", "Définition de la date de suivi et du responsable.", "Documentation de la clôture après vérification."])
    ]
  },
  {
    contentType: "news", slug: "demo-dmc-service-methodology",
    titleAr: "نموذج خبر: منهجية لتنظيم خدمات التنظيف والصيانة",
    titleFr: "Actualité exemple : une méthode pour organiser le nettoyage et la maintenance",
    subtitleAr: "من الطلب الأول إلى المتابعة الدورية",
    subtitleFr: "De la première demande au suivi régulier",
    summaryAr: "خبر تجريبي يشرح كيف يبدأ تنظيم الخدمة بفهم احتياجات الموقع، ثم تحويلها إلى مهام واضحة قابلة للمتابعة.",
    summaryFr: "Actualité de démonstration expliquant comment transformer les besoins d'un site en tâches claires et suivies.",
    category: "محتوى توضيحي · التشغيل والخدمات", layout: "editorial", width: "standard", cover: "cleaning-team",
    showAuthor: true,
    blocks: [
      c("مادة نموذجية لا تعلن عن إطلاق فعلي أو تغيير تشغيلي معتمد.", "Contenu d'exemple : il n'annonce aucun lancement ni changement opérationnel confirmé."),
      p("تتطلب إدارة المرافق تنسيقاً واضحاً بين نطاق الخدمة والموارد المتاحة وجدول التنفيذ. يساعد توثيق هذه العناصر منذ البداية على تقليل الالتباس وتحسين المتابعة.", "La gestion des installations exige une coordination claire entre le périmètre du service, les ressources disponibles et le calendrier. Leur documentation initiale facilite le suivi."),
      h("كيف تُترجم الاحتياجات إلى خطة؟", "Comment transformer les besoins en programme ?"),
      l(["فهم طبيعة الموقع وساعات نشاطه.", "تحديد المناطق والمهام ذات الأولوية.", "توزيع المسؤوليات ونقاط المراجعة.", "اعتماد سجل موحد للملاحظات والإجراءات."], ["Comprendre le site et ses horaires d'activité.", "Définir les zones et tâches prioritaires.", "Répartir les responsabilités et points de contrôle.", "Adopter un registre commun des observations et actions."]),
      img("facility-checklist", "صورة مؤقتة لتوضيح موضع الصورة داخل الخبر.", "Visuel provisoire pour illustrer l'emplacement de l'image dans l'actualité.")
    ]
  },
  {
    contentType: "news", slug: "demo-shared-space-cleaning-plan",
    titleAr: "نموذج خبر: تنظيم نظافة المساحات المشتركة",
    titleFr: "Actualité exemple : organiser la propreté des espaces communs",
    subtitleAr: "المداخل والمصاعد والممرات تحتاج إلى جدول يناسب الاستخدام",
    subtitleFr: "Entrées, ascenseurs et couloirs nécessitent un planning adapté à leur usage",
    summaryAr: "نموذج تحريري حول أهمية تحديد تكرار التنظيف حسب كثافة الاستخدام وطبيعة كل مساحة.",
    summaryFr: "Exemple éditorial sur l'intérêt d'adapter la fréquence du nettoyage à l'utilisation de chaque espace.",
    category: "محتوى توضيحي · خدمات التنظيف", layout: "compact", width: "wide", cover: "shared-space",
    blocks: [
      c("مثال تحريري منشور للمعاينة فقط.", "Exemple éditorial publié uniquement pour la prévisualisation."),
      h("ابدأ من حركة المستخدمين", "Commencer par les flux d'utilisateurs"),
      p("ليست كل المساحات متشابهة؛ فمدخل المبنى والمصعد ومنطقة الانتظار قد تحتاج إلى وتيرة مختلفة عن المكاتب أو الممرات الأقل استخداماً.", "Tous les espaces ne se ressemblent pas. Une entrée, un ascenseur ou une salle d'attente peuvent nécessiter une fréquence différente de celle des bureaux ou couloirs peu fréquentés."),
      q("الجدول الجيد هو الذي يتبع استعمال المكان، لا مجرد تقسيم ثابت للساعات.", "Un bon planning suit l'usage réel des lieux, et non une simple répartition horaire uniforme."),
      l(["تحديد أوقات الذروة.", "اختيار فترات عمل لا تعيق المستخدمين.", "تسجيل المهام المنجزة والملاحظات.", "مراجعة التواتر عند تغير مستوى الاستخدام."], ["Identifier les périodes de forte fréquentation.", "Choisir des créneaux qui gênent le moins les usagers.", "Consigner les tâches réalisées et les remarques.", "Réviser la fréquence lorsque l'usage évolue."]),
      d()
    ]
  },
  {
    contentType: "news", slug: "demo-facility-maintenance-review",
    titleAr: "نموذج خبر: أهمية المراجعة الدورية للمرافق",
    titleFr: "Actualité exemple : l'importance des inspections périodiques",
    subtitleAr: "التوثيق والمتابعة جزء من جودة الصيانة",
    subtitleFr: "La traçabilité et le suivi font partie de la qualité de maintenance",
    summaryAr: "مثال قصير حول قيمة الفحص المنظم وتسجيل الملاحظات الفنية ومتابعة إغلاقها.",
    summaryFr: "Exemple court sur l'intérêt des inspections organisées et du suivi des observations techniques.",
    category: "محتوى توضيحي · الصيانة التقنية", layout: "immersive", width: "standard", cover: "maintenance-inspection",
    blocks: [
      c("المحتوى توضيحي ولا يثبت تنفيذ جولات فحص في منشأة محددة.", "Contenu illustratif ne prouvant aucune inspection dans un établissement précis."),
      p("تساعد جولات المعاينة المنتظمة على ملاحظة التغيرات قبل أن تتحول إلى أعطال تؤثر على راحة المستخدمين أو استمرارية النشاط.", "Des visites régulières permettent de repérer les évolutions avant qu'elles ne deviennent des pannes affectant le confort ou la continuité d'activité."),
      h("ماذا يتضمن سجل المتابعة؟", "Que contient un registre de suivi ?"),
      l(["وصف الملاحظة ومكانها.", "درجة الأولوية والأثر المحتمل.", "الإجراء المقترح والجهة المسؤولة.", "حالة التنفيذ وتاريخ المراجعة."], ["Description et emplacement de l'observation.", "Niveau de priorité et impact potentiel.", "Action proposée et responsable.", "État d'avancement et date de revue."])
    ]
  },
  {
    contentType: "article", slug: "demo-hotel-cleaning-operational-guide",
    titleAr: "نموذج مقال: دليل عملي لتنظيم تنظيف الفندق",
    titleFr: "Article exemple : guide pratique pour organiser le nettoyage d'un hôtel",
    subtitleAr: "من توزيع المناطق إلى قوائم التحقق",
    subtitleFr: "De la répartition des zones aux listes de contrôle",
    summaryAr: "مقال إرشادي نموذجي يشرح العناصر الأساسية لبناء برنامج تنظيف متوازن يحافظ على جاهزية الغرف والمرافق.",
    summaryFr: "Guide de démonstration présentant les éléments essentiels d'un programme de nettoyage équilibré pour les chambres et espaces communs.",
    category: "محتوى توضيحي · دليل تشغيلي", layout: "editorial", width: "narrow", cover: "hotel-housekeeping", showAuthor: true,
    blocks: [
      c("مقال تجريبي لعرض إمكانات محرر المحتوى. راجع الإجراءات مع إدارة كل منشأة قبل اعتمادها.", "Article de démonstration. Vérifiez les procédures avec la direction de chaque établissement avant toute adoption."),
      p("تبدأ الخطة الجيدة بفهم دورة استخدام الغرف والمرافق. بعد ذلك تُحدد المهام بحسب المساحة، ويُربط كل إجراء بتوقيت ومسؤول ومعيار تحقق واضح.", "Un programme efficace commence par la compréhension du cycle d'utilisation des chambres et des espaces. Les tâches sont ensuite définies par zone, avec un horaire, un responsable et un critère de contrôle."),
      h("1. تقسيم المنشأة إلى مناطق عمل", "1. Diviser l'établissement en zones de travail"),
      p("يساعد تقسيم المنشأة إلى غرف وممرات ومناطق استقبال ومرافق خلفية على توزيع الموارد وتحديد الأولويات بصورة عملية.", "La séparation entre chambres, couloirs, réception et zones de service facilite la répartition des ressources et la définition des priorités."),
      img("hotel-corridor", "صورة مؤقتة لمعاينة كتلة الصورة داخل المقال.", "Image provisoire pour prévisualiser le bloc image dans l'article."),
      h("2. تحديد المهام ومعايير الإنجاز", "2. Définir les tâches et critères d'exécution"),
      l(["تنظيف الأسطح كثيرة اللمس وفق إجراءات المنشأة.", "فحص الأرضيات والزوايا ومناطق التجمع.", "تجهيز المستهلكات وفق القائمة المعتمدة.", "تسجيل الملاحظات التي تحتاج إلى تدخل إضافي."], ["Nettoyer les surfaces fréquemment touchées selon les procédures du site.", "Vérifier les sols, angles et zones de passage.", "Réapprovisionner les consommables selon la liste validée.", "Signaler les observations nécessitant une intervention complémentaire."]),
      h("3. المراجعة والتحسين", "3. Vérifier et améliorer"),
      p("ينبغي مراجعة القوائم مع الفريق بشكل دوري، وتعديل التواتر عندما تتغير كثافة الإشغال أو طريقة استخدام المساحات.", "Les listes doivent être revues régulièrement avec l'équipe et les fréquences adaptées lorsque l'occupation ou l'usage des espaces évolue."),
      q("القائمة الواضحة تحول العمل اليومي إلى إجراء قابل للقياس والتحسين.", "Une liste claire transforme le travail quotidien en processus mesurable et améliorable.")
    ]
  },
  {
    contentType: "article", slug: "demo-preventive-maintenance-planning",
    titleAr: "نموذج مقال: بناء برنامج صيانة وقائية للمبنى",
    titleFr: "Article exemple : construire un programme de maintenance préventive",
    subtitleAr: "جدولة الفحوصات وتوثيق الملاحظات ومراجعة الأولويات",
    subtitleFr: "Planifier les contrôles, tracer les observations et revoir les priorités",
    summaryAr: "شرح منظم للعناصر التي تساعد مالك المبنى أو مدير المرافق على الانتقال من التدخل المتأخر إلى المتابعة المخططة.",
    summaryFr: "Explication structurée pour aider un propriétaire ou gestionnaire à passer des interventions tardives à un suivi planifié.",
    category: "محتوى توضيحي · إدارة المرافق", layout: "compact", width: "wide", cover: "building-systems", showDate: false, showAuthor: true,
    blocks: [
      c("مادة تثقيفية نموذجية؛ لا تغني عن تعليمات المصنع أو التقييم الفني المختص أو متطلبات السلامة.", "Contenu éducatif de démonstration ; ne remplace ni les notices fabricants, ni l'évaluation d'un spécialiste, ni les règles de sécurité."),
      h("ابدأ بجرد الأصول والمناطق", "Commencer par l'inventaire des équipements et zones"),
      p("اجمع قائمة بالتجهيزات والمساحات التي تتطلب متابعة، مع توثيق موقعها وحالتها ومعلومات التشغيل المتاحة.", "Établissez une liste des équipements et zones à suivre, en documentant leur emplacement, leur état et les informations d'exploitation disponibles."),
      img("building-technical", "صورة مؤقتة لمساحة تقنية ضمن نموذج المقال.", "Visuel provisoire d'un espace technique dans cet exemple d'article."),
      h("أنشئ تقويماً واقعياً", "Créer un calendrier réaliste"),
      l(["فحوصات دورية بحسب طبيعة الموقع.", "مراجعات للعناصر ذات الأولوية.", "تدخلات وفق توصيات المصنع والمختصين.", "مراجعة الخطة والموارد بانتظام."], ["Contrôles périodiques selon le site.", "Revues des éléments prioritaires.", "Interventions selon les recommandations du fabricant et des spécialistes.", "Révision régulière du programme et des ressources."]),
      d(),
      h("وثّق كل ملاحظة حتى الإغلاق", "Tracer chaque observation jusqu'à sa clôture"),
      p("ينبغي تحديد مسؤول وإجراء وموعد مراجعة، ثم التحقق من معالجة السبب وتوثيق الإغلاق.", "Il convient de définir un responsable, une action et une date de revue, puis de vérifier le traitement de la cause et de documenter la clôture.")
    ]
  },
  {
    contentType: "article", slug: "demo-choosing-facility-services-partner",
    titleAr: "نموذج مقال: ما الذي توضحه قبل طلب عرض خدمات للمبنى؟",
    titleFr: "Article exemple : que préciser avant de demander une offre pour un bâtiment ?",
    subtitleAr: "معلومات بسيطة تجعل العرض أقرب إلى احتياجات الموقع",
    subtitleFr: "Quelques informations aident à obtenir une offre mieux adaptée au site",
    summaryAr: "قائمة عملية لأصحاب المباني ومديري الإقامات والمرافق التجارية قبل التواصل مع مزود خدمات التنظيف أو الصيانة.",
    summaryFr: "Liste pratique pour les propriétaires et gestionnaires avant de contacter un prestataire de nettoyage ou de maintenance.",
    category: "محتوى توضيحي · نصائح لأصحاب المرافق", layout: "immersive", width: "standard", cover: "property-management", showAuthor: true,
    blocks: [
      c("هذه إرشادات عامة ضمن محتوى تجريبي، وليست تسعيرة أو التزاماً تعاقدياً.", "Conseils généraux dans un contenu de démonstration ; ils ne constituent ni un devis ni un engagement contractuel."),
      p("كلما كانت المعلومات الأولية أوضح، أصبح من الأسهل تحديد نطاق الخدمة والموارد والجدول المقترح. لا تحتاج إلى إعداد ملف معقد؛ يكفي وصف منظم للموقع واحتياجاته.", "Plus les informations initiales sont claires, plus il est facile de définir le périmètre, les ressources et le calendrier. Une description structurée du site et de ses besoins suffit pour commencer."),
      h("المعلومات الأساسية", "Informations essentielles"),
      l(["نوع المنشأة وطبيعة استخدامها.", "المساحة التقريبية وعدد الطوابق أو الوحدات.", "الخدمات المطلوبة والمناطق المشمولة.", "أوقات العمل والقيود التشغيلية.", "الملاحظات أو الأولويات الحالية."], ["Type de site et usage principal.", "Surface approximative et nombre d'étages ou d'unités.", "Services souhaités et zones concernées.", "Horaires et contraintes d'exploitation.", "Observations ou priorités actuelles."]),
      q("العرض الجيد يبدأ بفهم الموقع قبل اقتراح الحل.", "Une offre pertinente commence par la compréhension du site avant la proposition d'une solution.")
    ]
  },
  {
    contentType: "announcement", slug: "demo-facility-assessment-appointments",
    titleAr: "نموذج إعلان: تنظيم مواعيد معاينة المرافق",
    titleFr: "Annonce exemple : organisation des visites de site",
    subtitleAr: "قالب لإبلاغ العملاء بآلية تحديد موعد المعاينة",
    subtitleFr: "Modèle pour informer les clients de la prise de rendez-vous",
    summaryAr: "إعلان توضيحي يعرض خطوات طلب معاينة أولية قبل إعداد نطاق خدمة أو عرض سعر.",
    summaryFr: "Annonce illustrative présentant les étapes d'une première visite avant la définition du service ou d'un devis.",
    category: "محتوى توضيحي · إعلانات وخدمات", layout: "compact", width: "narrow", cover: "site-visit",
    blocks: [
      c("هذا إعلان تجريبي. لا توجد مواعيد أو حملة فعلية مرتبطة بهذا المحتوى.", "Annonce fictive. Aucun créneau ni campagne réelle n'est associé à ce contenu."),
      h("ماذا يحدث خلال المعاينة؟", "Que se passe-t-il pendant la visite ?"),
      p("تُستخدم الزيارة لفهم طبيعة الموقع والمساحات المطلوب خدمتها وساعات النشاط وأي قيود ينبغي أخذها في الاعتبار عند إعداد المقترح.", "La visite permet de comprendre le site, les espaces concernés, les horaires d'activité et les contraintes à prendre en compte dans la proposition."),
      l(["تحديد نوع الخدمة المطلوبة.", "معاينة المساحات ذات الصلة.", "تسجيل المعلومات التشغيلية الأساسية.", "الاتفاق على الخطوة التالية لإعداد المقترح."], ["Identifier le service recherché.", "Visiter les espaces concernés.", "Recueillir les informations opérationnelles essentielles.", "Convenir de la prochaine étape pour préparer la proposition."])
    ]
  },
  {
    contentType: "announcement", slug: "demo-quote-request-information",
    titleAr: "نموذج إعلان: معلومات تساعد على إعداد عرض السعر",
    titleFr: "Annonce exemple : informations utiles pour préparer un devis",
    subtitleAr: "كلما كان وصف الاحتياج أدق، كانت دراسة الطلب أسهل",
    subtitleFr: "Une description précise facilite l'étude de votre demande",
    summaryAr: "قالب توجيهي يساعد العميل على تقديم معلومات مفيدة عن المبنى والخدمة المطلوبة.",
    summaryFr: "Modèle informatif pour aider le client à transmettre les informations utiles sur le bâtiment et le service souhaité.",
    category: "محتوى توضيحي · خدمة العملاء", layout: "editorial", width: "standard", cover: "quote-planning", showAuthor: true,
    blocks: [
      c("نموذج منشور لعرض تنسيق الإعلان. حدّثه بالمعلومات الرسمية قبل استخدامه كتعليمات فعلية.", "Exemple publié pour illustrer la mise en page. Ajoutez les informations officielles avant de l'utiliser comme consigne réelle."),
      p("عند التواصل بشأن التنظيف أو الصيانة أو التهيئة، يساعد وصف الموقع والخدمة المطلوبة على توجيه الطلب إلى المسار المناسب.", "Pour une demande de nettoyage, maintenance ou aménagement, la description du site et du service souhaité aide à orienter correctement le dossier."),
      h("أضف هذه التفاصيل إن توفرت", "Ajoutez ces détails, si disponibles"),
      l(["المدينة أو موقع المنشأة.", "نوع المبنى وطبيعة نشاطه.", "المساحات أو التجهيزات المعنية.", "التوقيت المفضل وأي قيود.", "وسيلة مناسبة للعودة إليك."], ["Ville ou emplacement du site.", "Type de bâtiment et activité.", "Espaces ou équipements concernés.", "Créneau souhaité et contraintes éventuelles.", "Moyen approprié pour vous recontacter."]),
      img("quote-request", "صورة مؤقتة لتوضيح موضع الصورة في الإعلان.", "Image provisoire pour visualiser l'emplacement du visuel dans l'annonce.")
    ]
  },
  {
    contentType: "announcement", slug: "demo-editorial-photo-guidance",
    titleAr: "نموذج إعلان: إرشادات استخدام الصور في الموقع",
    titleFr: "Annonce exemple : recommandations pour les visuels du site",
    subtitleAr: "الصورة تحتاج إلى وصف دقيق ومصدر واضح",
    subtitleFr: "Une image nécessite une description précise et une source claire",
    summaryAr: "قالب إرشادي يوضح جودة الصور والنصوص البديلة وحقوق الاستخدام قبل اعتماد النشر.",
    summaryFr: "Modèle de recommandations sur la qualité des images, les textes alternatifs et les droits d'utilisation avant publication.",
    category: "محتوى توضيحي · إرشادات النشر", layout: "immersive", width: "wide", cover: "photo-review",
    blocks: [
      c("هذه ملاحظة نموذجية قابلة للتحرير وليست سياسة رسمية معتمدة بعد.", "Note de démonstration modifiable, et non une politique officielle déjà adoptée."),
      h("قبل اعتماد أي صورة", "Avant de valider une image"),
      l(["تأكد من أن الصورة تخص الموقع أو الخدمة المقصودة.", "اكتب وصفاً بديلاً يصف الصورة الفعلية.", "أضف تعليقاً مختصراً عند الحاجة.", "تحقق من حق الاستخدام ومصدر الملف.", "اختبر وضوح الصورة على الهاتف."], ["Vérifiez que l'image correspond au site ou service concerné.", "Rédigez un texte alternatif décrivant le visuel réel.", "Ajoutez une légende courte si nécessaire.", "Vérifiez les droits d'utilisation et la source du fichier.", "Vérifiez la lisibilité de l'image sur mobile."]),
      img("photo-detail", "صورة مؤقتة لمعاينة كتلة الصورة.", "Visuel provisoire pour prévisualiser le bloc image.")
    ]
  },
  {
    contentType: "job", slug: "demo-cleaning-team-supervisor",
    titleAr: "نموذج فرصة عمل: مشرف فريق تنظيف",
    titleFr: "Exemple d'offre : superviseur d'équipe de nettoyage",
    subtitleAr: "قالب توضيحي لوصف مسؤوليات الإشراف والتشغيل",
    subtitleFr: "Modèle illustratif décrivant les responsabilités de supervision et d'exploitation",
    summaryAr: "نموذج إعلان وظيفي منظم يوضح المسؤوليات والمتطلبات وطريقة التقديم دون الإشارة إلى شاغر حقيقي.",
    summaryFr: "Modèle d'annonce structuré présentant les missions, le profil et la candidature sans correspondre à un poste réel.",
    category: "محتوى توضيحي · التوظيف", layout: "editorial", width: "standard", cover: "cleaning-supervisor",
    location: "يحدد عند اعتماد إعلان فعلي", expiresAt: "2027-06-30",
    blocks: [
      c("ليس إعلان توظيف فعلياً ولا توجد دعوة للتقديم. هذه بيانات تدريبية لاختبار نوع فرصة العمل في لوحة الإدارة.", "Ceci n'est pas une offre d'emploi réelle et aucune candidature n'est ouverte. Données de démonstration pour tester le type d'annonce dans l'administration."),
      h("المهام الرئيسية", "Missions principales"),
      l(["تنظيم توزيع المهام حسب خطة العمل.", "متابعة جودة التنفيذ واحترام إجراءات الموقع.", "تسجيل الاحتياجات والملاحظات ورفعها للمسؤول.", "توجيه أعضاء الفريق ومتابعة الالتزام بالمواعيد."], ["Organiser la répartition des tâches selon le programme.", "Suivre la qualité d'exécution et le respect des procédures du site.", "Consigner les besoins et observations et les transmettre au responsable.", "Accompagner l'équipe et suivre le respect des horaires."]),
      h("المؤهلات المطلوبة", "Profil recherché"),
      p("خبرة مناسبة في تنظيم فرق العمل، وقدرة على التواصل والمتابعة، والالتزام بتعليمات السلامة والنظافة المهنية.", "Expérience adaptée à l'organisation d'équipe, aptitude à communiquer et à assurer le suivi, respect des consignes de sécurité et d'hygiène."),
      h("طريقة التقديم", "Modalités de candidature"),
      p("عند اعتماد فرصة فعلية، يضاف البريد أو رابط التقديم الرسمي، مع تحديد موقع العمل وآخر أجل والوثائق المطلوبة.", "Lorsqu'un poste réel sera validé, ajoutez le canal officiel de candidature, le lieu de travail, la date limite et les pièces requises.")
    ]
  },
  {
    contentType: "job", slug: "demo-building-maintenance-technician",
    titleAr: "نموذج فرصة عمل: تقني صيانة مبانٍ",
    titleFr: "Exemple d'offre : technicien de maintenance des bâtiments",
    subtitleAr: "قالب لوصف المهام الفنية وشروط السلامة",
    subtitleFr: "Modèle de description des missions techniques et des règles de sécurité",
    summaryAr: "مثال فرصة عمل يبرز طبيعة المتابعة الفنية والتنسيق والتوثيق مع إبقاء الطابع التجريبي واضحاً.",
    summaryFr: "Exemple de poste présentant le suivi technique, la coordination et la traçabilité avec un caractère fictif clairement indiqué.",
    category: "محتوى توضيحي · التوظيف والصيانة", layout: "compact", width: "narrow", cover: "maintenance-technician",
    location: "يحدد حسب موقع المشروع", expiresAt: "2027-06-30", showAuthor: true,
    blocks: [
      c("نموذج وصفي فقط؛ ليس إعلان توظيف سارياً لدى DMC Group.", "Modèle descriptif uniquement ; il ne s'agit pas d'une offre d'emploi active chez DMC Group."),
      h("نطاق المسؤوليات", "Responsabilités"),
      l(["تنفيذ الفحوصات الأولية ضمن مجال الاختصاص.", "تسجيل الأعطال والملاحظات الفنية بدقة.", "تنسيق التدخلات مع مسؤول الموقع.", "احترام إجراءات السلامة واستخدام معدات الوقاية المناسبة."], ["Réaliser les contrôles initiaux dans son domaine de compétence.", "Documenter précisément les pannes et observations techniques.", "Coordonner les interventions avec le responsable du site.", "Respecter les règles de sécurité et utiliser les équipements de protection adaptés."]),
      p("تحدد الأعمال المسموح بها وفق المؤهلات والخبرة والتراخيص اللازمة، ولا تُسند الأعمال المتخصصة خارج نطاق الاختصاص.", "Les interventions autorisées dépendent des qualifications, de l'expérience et des habilitations requises. Aucune tâche spécialisée ne doit être confiée hors du domaine de compétence.")
    ]
  },
  {
    contentType: "job", slug: "demo-site-coordination-assistant",
    titleAr: "نموذج فرصة عمل: مساعد تنسيق مواقع",
    titleFr: "Exemple d'offre : assistant de coordination de site",
    subtitleAr: "قالب لدور إداري وميداني لمتابعة الأعمال اليومية",
    subtitleFr: "Modèle de rôle administratif et opérationnel pour le suivi quotidien",
    summaryAr: "قالب يوضح مهام التنسيق بين فريق الخدمة وإدارة الموقع وتحديث سجلات المتابعة.",
    summaryFr: "Modèle présentant la coordination entre l'équipe de service et la gestion du site, ainsi que la mise à jour des registres.",
    category: "محتوى توضيحي · التوظيف والتنسيق", layout: "immersive", width: "wide", cover: "site-coordination",
    location: "يحدد عند اعتماد فرصة فعلية", expiresAt: "2027-06-30", showDate: false,
    blocks: [
      c("هذا المحتوى افتراضي ولا يمثل وظيفة شاغرة أو دعوة فعلية للتقديم.", "Ce contenu est fictif et ne constitue ni un poste vacant ni un appel réel à candidature."),
      p("يساعد دور التنسيق على تنظيم المعلومات بين الأطراف المعنية، وتحديث الجداول، ومتابعة الملاحظات حتى تصل إلى المسؤول المناسب.", "La coordination permet d'organiser les informations entre les parties concernées, de mettre à jour les plannings et de transmettre les observations au bon interlocuteur."),
      h("أمثلة على المهام اليومية", "Exemples de tâches quotidiennes"),
      l(["تحديث جدول الزيارات والتدخلات.", "تجهيز ملخصات موجزة للاجتماعات.", "متابعة الطلبات المفتوحة والمواعيد.", "تنظيم الوثائق التشغيلية وحفظ نسخها."], ["Mettre à jour le calendrier des visites et interventions.", "Préparer de brefs comptes rendus de réunion.", "Suivre les demandes ouvertes et les échéances.", "Organiser les documents opérationnels et leurs versions."])
    ]
  }
];

export const DEMO_CONTENT_ITEMS: Array<Omit<SiteContent, "id" | "source" | "updatedAt" | "createdAt">> =
  specs.map((item, index) => ({
    contentType: item.contentType, slug: item.slug,
    titleAr: item.titleAr, titleFr: item.titleFr, subtitleAr: item.subtitleAr, subtitleFr: item.subtitleFr,
    summaryAr: item.summaryAr, summaryFr: item.summaryFr, descriptionAr: "", descriptionFr: "",
    blocks: item.blocks.map((block, blockIndex) => ({ id: \`\${item.slug}-block-\${blockIndex + 1}\`, ...block })),
    category: item.category, tags: ["DMC DEMO", "نموذج تجريبي", "Démonstration"],
    location: item.location || "", completedAt: item.completedAt || "", publishedAt: "2026-12-09",
    expiresAt: item.expiresAt || "", authorAr: "فريق DMC التحريري — نموذج",
    authorFr: "Équipe éditoriale DMC — exemple",
    coverImageUrl: placeholder(item.cover), coverImageAltAr: "صورة مؤقتة للمعاينة وليست توثيقاً لمشروع فعلي.",
    coverImageAltFr: "Image de remplacement pour la prévisualisation, sans lien avec une réalisation réelle.",
    status: "published", sortOrder: (index + 1) * 10, featured: item.featured === true,
    heroLayout: item.layout, contentWidth: item.width,
    showCoverImage: item.showCover !== false, showPublishedDate: item.showDate !== false,
    showAuthor: item.showAuthor === true,
    seoTitleAr: item.titleAr, seoTitleFr: item.titleFr,
    seoDescriptionAr: item.summaryAr.slice(0, 165), seoDescriptionFr: item.summaryFr.slice(0, 165),
  }));

const mediaSpecs = [
  ["hotel-lobby","cleaning","ردهة فندقية — صورة تجريبية","Hall hôtelier — image de démonstration"],
  ["hotel-room","cleaning","غرفة فندقية — صورة تجريبية","Chambre d'hôtel — image de démonstration"],
  ["shared-space","cleaning","مساحة مشتركة — صورة تجريبية","Espace commun — image de démonstration"],
  ["building-interior","construction","مساحة داخلية — صورة تجريبية","Espace intérieur — image de démonstration"],
  ["building-technical","maintenance","مساحة تقنية — صورة تجريبية","Local technique — image de démonstration"],
  ["property-management","real-estate","إدارة عقارية — صورة تجريبية","Gestion immobilière — image de démonstration"],
  ["site-visit","general","معاينة موقع — صورة تجريبية","Visite de site — image de démonstration"],
  ["photo-review","general","مكتبة الصور — صورة تجريبية","Médiathèque — image de démonstration"],
] as const;

export const DEMO_MEDIA_ITEMS = mediaSpecs.map(([seed, category, altAr, altFr], index) => ({
  publicId: \`demo/\${seed}\`, downloadURL: placeholder(seed),
  fileName: \`DEMO-\${seed}.jpg\`, contentType: "image/jpeg", size: 420000 + index * 17000,
  width: 1600, height: 1000, format: "jpg",
  altAr, altFr,
  captionAr: "صورة مؤقتة تجريبية من رابط خارجي لمعاينة مكتبة الوسائط.",
  captionFr: "Image provisoire de démonstration via une URL externe pour prévisualiser la médiathèque.",
  category, status: "published" as const, sortOrder: (index + 1) * 10,
}));
