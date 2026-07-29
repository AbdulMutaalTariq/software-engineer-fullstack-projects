import type { Dictionary } from "./en";

export const ar: Dictionary = {
  navbar: {
    logoAlt: "رويال وينج",
    home: "الرئيسية",
    about: "من نحن",
    services: "الخدمات",
    contact: "تواصل معنا",
    blog: "المدونة",
    languageLabel: "EN | العربية",
    languageAria: "اختيار اللغة",
    openMenu: "فتح القائمة",
    closeMenu: "إغلاق القائمة",
    estimate: {
      cta: "احصل على تقدير",
      ctaAria: "احصل على تقدير",
      title: "احصل على تقدير",
      fullName: "الاسم الكامل",
      phone: "رقم الهاتف",
      email: "البريد الإلكتروني",
      vehicleMakeModel: "ماركة وطراز السيارة",
      serviceRequired: "الخدمة المطلوبة",
      message: "الرسالة",
      submit: "احصل على تقدير",
      cancel: "إلغاء",
      close: "إغلاق",
      sending: "جارٍ الإرسال...",
      required: "هذا الحقل مطلوب",
      invalidEmail: "أدخل بريداً إلكترونياً صالحاً",
      success: "تم إرسال طلب التقدير بنجاح",
      successHint: "سيتواصل معك فريقنا قريباً.",
      error: "تعذر إرسال طلب التقدير. يرجى المحاولة مرة أخرى.",
    },
  },
  hero: {
    brandWatermark: "ROYAL WING",
    titleLine1: "نهتم بسيارتك",
    titleLine2: "بكل احترافية",
    description:
      "سواء كان فحصاً دورياً أو إصلاحاً كبيراً، فإن ميكانيكيينا ذوي المهارات العالية هنا لمساعدتك في الحفاظ على سيارتك تعمل بسلاسة وأمان وكفاءة.",
    cta: "تواصل معنا",
    contactAria: "تواصل معنا",
    imageAlt: "خدمة رويال وينج للسيارات الفاخرة",
  },
  stats: {
    years: "سنوات من الخبرة",
    cars: "سيارة تم خدمتها",
    customers: "عميل سعيد",
    sameDay: "في نفس اليوم",
    serviceAvailable: "خدمة متاحة",
    quality: "ضمان الجودة",
    technicians: "فنيون خبراء",
  },
  services: {
    heading: "خدماتنا:",
    intro:
      "نحن شغوفون بالسيارات، وندرك أهمية الحفاظ على أداء مركبتك بأفضل حال. فريقنا ملتزم بتقديم خدمة متميزة، سواء احتجت إلى ضبط سريع أو إصلاحات كبيرة أو مكان موثوق للإجابة عن أسئلتك حول سيارتك.",
    callNow: "اتصل الآن +971551807757",
    callAria: "اتصل الآن",
    prev: "الخدمة السابقة",
    next: "الخدمة التالية",
    items: [
      {
        id: "01",
        title: "الإصلاح العام",
        subtitle: "عن مهندسي رويال وينج الخبراء",
        description:
          "سواء كانت أصواتاً غير معتادة أو مشاكل في المحرك أو أي أعطال ميكانيكية، نحن مجهزون للتعامل مع مجموعة واسعة من الإصلاحات العامة. هدفنا هو تشخيص وإصلاح مشكلة سيارتك بأسرع وأكفأ طريقة ممكنة.",
        image: "/assets/general-repair.webp",
      },
      {
        id: "02",
        title: "خدمة الفرامل",
        subtitle: "عن مهارة رويال وينج",
        description:
          "من تآكل الوسائد إلى استبدال الدوارات، نضمن أن تكون فرامل سيارتك موثوقة وفعّالة.",
        image: "/assets/brakes-service.webp",
      },
      {
        id: "03",
        title: "خدمة تغيير الزيت",
        subtitle: "عن التكلفة المناسبة في رويال وينج",
        description:
          "نستخدم زيوتاً عالية الجودة مناسبة لاحتياجات سيارتك، سواء كانت تقليدية أو اصطناعية أو مخلوطة، لضمان أقصى أداء وحماية للمحرك.",
        image: "/assets/oil-change.webp",
      },
      {
        id: "04",
        title: "إصلاح / إعادة بناء المحرك",
        subtitle: "عن خبراء محركات رويال وينج",
        description:
          "سواء احتاج محركك إلى إصلاح شامل أو استبدال كامل، فإن كراج رويال وينج للسيارات يملك الخبرة للتعامل مع كل ذلك. أحضر سيارتك إلينا وسنضمن أن يعمل محركك كأنه جديد!",
        image: "/assets/service-engine-repair.webp",
      },
      {
        id: "05",
        title: "إصلاح وخدمة مكيف السيارة",
        subtitle: "عن رعاية التكييف في رويال وينج",
        description:
          "إذا لم يكن مكيف الهواء يخرج هواءً بارداً أو يصدر أصواتاً غير معتادة، فسنجري تشخيصاً شاملاً لتحديد المشكلة، سواء كان تسرب غاز التبريد أو ضاغطاً معطلاً أو مشاكل كهربائية.",
        image: "/assets/service-ac-repair.webp",
      },
      {
        id: "06",
        title: "الإطارات وموازنة العجلات",
        subtitle: "عن جاهزية الطريق في رويال وينج",
        description:
          "من تدوير الإطارات وموازنتها إلى تركيب إطارات جديدة، نضمن أن تتمتع سيارتك بالتماسك والاستقرار اللازمين لأي حالة طريق.",
        image: "/assets/service-tires-balancing.webp",
      },
      {
        id: "07",
        title: "إصلاح علبة التروس / ناقل الحركة",
        subtitle: "عن خبراء ناقل الحركة في رويال وينج",
        description:
          "إذا واجهت مشاكل مثل انزلاق التروس أو أصوات غريبة أو أضواء تحذير، نجري تشخيصاً شاملاً لتحديد المشكلة بدقة. أدواتنا التشخيصية الحديثة تتيح لنا تقييم حالة ناقل الحركة بدقة.",
        image: "/assets/service-transmission-repair.webp",
      },
      {
        id: "08",
        title: "إصلاح نظام التعليق",
        subtitle: "عن القيادة السلسة في رويال وينج",
        description:
          "القيادة السلسة ضرورية للراحة والسلامة. نقدم إصلاحات التعليق وخدمات المحاذاة لضمان أن تتعامل سيارتك بشكل مثالي.",
        image: "/assets/service-suspension-repair.webp",
      },
      {
        id: "09",
        title: "الفحص / التشخيص بالحاسوب",
        subtitle: "عن التشخيص في رويال وينج",
        description:
          "في كراج رويال وينج للسيارات، نقدم خدمات تشخيص وفحص شاملة للمساعدة في تحديد ومعالجة المشاكل المحتملة قبل أن تصبح كبيرة. يستخدم فنيونا ذوو الخبرة أحدث التقنيات والأدوات لضمان عمل سيارتك بسلاسة وأمان.",
        image: "/assets/service-diagnostics.webp",
      },
      {
        id: "10",
        title: "خدمة هيكل السيارة",
        subtitle: "عن أعمال الهيكل في رويال وينج",
        description:
          "عندما يتعلق الأمر بإصلاح الهيكل وإعادة الطلاء، فإن الجودة والدقة تصنعان الفارق. في كراج رويال وينج ندرك أن مظهر سيارتك لا يقل أهمية عن أدائها. لذلك نقدم خدمات هيكل وطلاء احترافية لإعادة جمال سيارتك الأصلي — أو لمنحها مظهراً جديداً بالكامل.",
        image: "/assets/service-body-repair.webp",
      },
      {
        id: "11",
        title: "تغيير / إصلاح قطع الغيار",
        subtitle: "عن القطع الأصلية في رويال وينج",
        description:
          "استخدام قطع عالية الجودة ليس فقط للحفاظ على تشغيل سيارتك — بل للحفاظ على الأداء والسلامة والقيمة. نحن نحصل على القطع فقط من مصنعين موثوقين لضمان مطابقتها لمواصفات سيارتك الأصلية.",
        image: "/assets/service-auto-parts.webp",
      },
      {
        id: "12",
        title: "زجاج السيارة / إصلاح الزجاج الأمامي",
        subtitle: "عن رعاية الزجاج في رويال وينج",
        description:
          "الزجاج الأمامي المتشقق أو التالف ليس مجرد منظر غير جميل — بل خطر على السلامة. نقدم خدمات سريعة وموثوقة لاستبدال وإصلاح الزجاج الأمامي للحفاظ على سلامة سيارتك.",
        image: "/assets/service-auto-glass.webp",
      },
      {
        id: "13",
        title: "استلام وتسليم السيارة مجاناً",
        subtitle: "عن راحة العملاء في رويال وينج",
        description:
          "في كراج رويال وينج للسيارات، نقدم خدمة استلام وتسليم مجانية من منزلك أو مكتبك. سواء كانت خدمة دورية أو إصلاحاً بسيطاً أو صيانة كبيرة، سنتولى كل شيء بينما تركز على يومك.",
        image: "/assets/service-pickup-dropoff.webp",
      },
    ],
  },
  customCta: {
    heading: "هل تحتاج مساعدة على الطريق؟",
    description:
      "نحن هنا لمساعدتك. متاحون على مدار الساعة للمساعدة على الطريق والسحب والدعم الطارئ كلما احتاجت سيارتك إلينا.",
    cta: "اطلب المساعدة",
    aria: "اطلب المساعدة",
    imageAlt: "المساعدة على الطريق واستعادة المركبات",
  },
  brands: {
    bookConsultation: "احجز استشارة",
    callNow: "اتصل الآن",
    whatsapp: "واتساب",
    call: "اتصل",
    callAria: "اتصل على +971551807757",
    whatsappAbout: "تواصل عبر واتساب بشأن",
    german: "السيارات الألمانية",
    american: "السيارات الأمريكية",
    british: "السيارات البريطانية",
    italian: "السيارات الإيطالية",
    consultation: {
      title: "احجز استشارة",
      fullName: "الاسم الكامل",
      phone: "رقم الهاتف",
      email: "البريد الإلكتروني",
      vehicleBrand: "ماركة السيارة",
      serviceRequired: "الخدمة المطلوبة",
      message: "الرسالة",
      submit: "احجز استشارة",
      cancel: "إلغاء",
      sending: "جاري الإرسال...",
      required: "هذا الحقل مطلوب",
      invalidEmail: "أدخل بريداً إلكترونياً صالحاً",
      success: "تم إرسال الطلب بنجاح",
      successHint: "سيتواصل فريقنا معك قريباً.",
      error: "تعذر إرسال الطلب. يرجى المحاولة مرة أخرى.",
    },
  },
  paymentPartners: {
    heading: "نقبل تابي وتمارا",
    subtitle: "ادفع بالتقسيط عبر تابي أو تمارا",
    tabbyAlt: "شعار تابي للدفع",
    tamaraAlt: "شعار تمارا للدفع",
  },
  tiktokVideos: {
    heading: "نحن على تيك توك",
  },
  about: {
    heading: "لماذا تختارنا",
    intro:
      "اختيار الكراج المناسب يضمن سلامة وموثوقية سيارتك. إليك لماذا يفضلنا العملاء:",
    readMore: "اقرأ المزيد",
    readLess: "اقرأ أقل",
    learnMore: "اعرف المزيد",
    learnMoreAria: "اعرف المزيد",
    whatWeOffer: "ما نقدمه",
    imageAlt: "ورشة رويال وينج للسيارات الفاخرة",
    points: [
      {
        title: "فنيون ذوو خبرة",
        text: "ميكانيكيون معتمدون بخبرة واسعة في جميع أنواع المركبات.",
      },
      {
        title: "جودة يمكنك الوثوق بها",
        text: "استخدام قطع أصلية عالية الجودة لإصلاحات تدوم طويلاً.",
      },
      {
        title: "الصدق والشفافية",
        text: "تواصل واضح وأسعار مسبقة دون مفاجآت.",
      },
      {
        title: "خدمة سريعة ومريحة",
        text: "عمليات فعّالة تضمن أوقات إنجاز سريعة.",
      },
      {
        title: "خدمات شاملة",
        text: "خدمات متكاملة من الصيانة إلى الإصلاحات المعقدة.",
      },
      {
        title: "نهج يركز على العميل",
        text: "نتعامل مع كل سيارة وكل عميل بعناية واحترام.",
      },
      {
        title: "خيارات دفع مرنة",
        text: "أسعار تنافسية وخطط دفع تناسب مختلف الميزانيات.",
      },
    ],
    accordion: [
      {
        id: "expert-engineers",
        title: "مهندسون خبراء",
        description:
          "مهندس الكراج هو محترف ماهر يقوم بتشخيص وإصلاح وصيانة المركبات. باستخدام الأدوات ومعدات التشخيص، يتعامل مع كل شيء من المحركات إلى الأنظمة الكهربائية، لضمان عمل المركبات بأمان وكفاءة. بخبرتهم في تقنيات السيارات وحل المشكلات، هؤلاء المهندسون أساسيون للحفاظ على جاهزية السيارات والشاحنات للطريق.",
      },
      {
        id: "experience-skills",
        title: "مهارات الخبرة",
        description:
          "يتميز مهندسو الكراج ذوو الخبرة في تشخيص المركبات وحل المشكلات والإصلاحات الدقيقة. لديهم معرفة تقنية قوية ويتواصلون جيداً مع العملاء ويتكيفون مع تقنيات السيارات الجديدة، مما يضمن خدمة فعّالة وموثوقة.",
      },
      {
        id: "guarantee-service",
        title: "خدمة مضمونة",
        description:
          "خدمة الضمان في الكراج تضمن أن الإصلاحات والصيانة تلبي معايير عالية، مما يمنح العملاء راحة البال. مع الضمان، يعد الكراج بإصلاح أي مشاكل ناتجة عن العمل الأخير خلال فترة محددة دون تكلفة إضافية. هذا يبني الثقة، إذ يعلم العملاء أن الكراج يقف خلف جودة عمله.",
      },
      {
        id: "trusted-work",
        title: "عمل موثوق",
        description:
          "العمل الموثوق في الكراج يعني إصلاحات موثوقة وخدمة صادقة وحرفية ماهرة. يمكن للعملاء الاعتماد على تشخيص دقيق وأسعار عادلة ونتائج عالية الجودة، لضمان أن تكون مركباتهم آمنة وجاهزة للطريق.",
      },
    ],
  },
  testimonials: {
    heading: "ماذا يقول عملاؤنا",
    intro: "إليك بعض آراء عملائنا حول رويال وينج.",
    verified: "موثّق",
    readMore: "اقرأ المزيد",
    swipeHint: "اسحب لرؤية المزيد من التقييمات",
    prev: "التقييمات السابقة",
    next: "التقييمات التالية",
    loading: "جارٍ تحميل تقييمات Google...",
    loadError: "تعذر تحميل تقييمات Google حالياً.",
    viewOnGoogle: "عرض على خرائط Google",
  },
  reviewsCta: {
    eyebrow: "طوارئ على مدار الساعة",
    phone: "+971 55 180 7757",
    subheading: "احجز موعداً اليوم",
    cta: "احجز الآن",
    bookAria: "احجز الآن",
  },
  appointmentCta: {
    appointmentTitle: "احجز موعداً",
    appointmentText:
      "اتصل بنا: +971 55 180 7757 لحجز موعدك مع أحد أعضاء فريقنا.",
    contactCta: "تواصل معنا الآن",
    contactAria: "تواصل معنا الآن",
    hoursTitle: "ساعات العمل",
    weekdayHours: "السبت إلى الخميس: ١٠:٠٠ ص – ٩:٠٠ م",
    fridayHours: "الجمعة: مغلق",
    emergencyTitle: "مكالمات الطوارئ على مدار الساعة",
    phone: "+971 55 180 7757",
    callNow: "اتصل الآن",
  },
  contact: {
    contactInfo: "معلومات التواصل",
    contactDesc:
      "تواصل مع رويال وينج في أي وقت لحجز الخدمات أو الدعم على الطريق أو استفسارات الورشة. نحن هنا لمساعدتك.",
    addressLabel: "العنوان:",
    address:
      "٤٤ شارع ٢٢ – رأس الخور الصناعية – رأس الخور الصناعية ٢ – دبي – الإمارات العربية المتحدة.",
    callUs: "اتصل بنا:",
    phone: "+971551807757",
    emailLabel: "البريد الإلكتروني:",
    email: "support@royalwing.org",
    openingHours: "ساعات العمل",
    hoursDesc:
      "زُر ورشتنا في دبي خلال ساعات العمل للصيانة والإصلاحات والرعاية الاحترافية للسيارات.",
    days: "السبت – الخميس",
    hours: "١٠:٠٠ ص – ٩:٠٠ م",
    imageAlt: "كراج رويال وينج للسيارات",
    formHeading: "أرسل لنا رسالة",
    name: "الاسم",
    emailField: "البريد الإلكتروني",
    phoneField: "رقم الهاتف",
    message: "الرسالة",
    send: "إرسال",
    sendAria: "إرسال",
    sending: "جارٍ الإرسال...",
    required: "هذا الحقل مطلوب",
    invalidEmail: "أدخل بريداً إلكترونياً صالحاً",
    success: "تم إرسال الرسالة بنجاح. سنتواصل معك قريباً.",
    error: "تعذر إرسال الرسالة. يرجى المحاولة مرة أخرى.",
  },
  footer: {
    logoAlt: "رويال وينج",
    description:
      "سواء كان فحصاً دورياً أو إصلاحاً كبيراً، فإن ميكانيكيينا ذوي المهارات العالية هنا لمساعدتك في الحفاظ على سيارتك تعمل بسلاسة وأمان وكفاءة.",
    contactInfo: "معلومات التواصل",
    address:
      "العنوان: ٤٤ شارع ٢٢ – رأس الخور الصناعية – رأس الخور الصناعية ٢ – دبي – الإمارات العربية المتحدة.",
    callUs: "اتصل بنا:",
    phone: "+971551807757",
    emailLabel: "البريد الإلكتروني:",
    email: "support@royalwing.org",
    hours: "السبت – الخميس: ١٠:٠٠ ص إلى ٩:٠٠ م",
    ourServices: "خدماتنا",
    moreServices: "المزيد من الخدمات",
    servicesCol1: [
      "صيانة السيارات",
      "إصلاح الفرامل والوسائد والدوارات",
      "استبدال الصدمات والدعامات",
      "تشخيص وإصلاح الأنظمة",
      "خدمات تكييف الهواء",
    ],
    servicesCol2: [
      "الإطارات وموازنة العجلات",
      "إصلاح الهيكل والطلاء",
      "خدمة السحب",
      "تشغيل البطارية",
    ],
    copyright: "حقوق النشر © ٢٠٢٦ رويال وينج",
    designedBy: "تصميم وتطوير الموقع بواسطة",
    designer: "Digital Dive Technologies",
  },
  pages: {
    aboutPage: {
      hero: {
        label: "من نحن",
        title: "Fixing Cars & Trucks For Over 23 Years",
        paragraphs: [
          "Royal Wing auto garage in dubai is serving since 2001 with trust of best quality work for any cars.",
          "Our team of skilled technicians is dedicated to providing exceptional service, ensuring that every vehicle we handle receives the utmost care and attention. Over the years, we have built a reputation for reliability and excellence, making us a trusted choice for car enthusiasts and everyday drivers alike.",
          "At Royal Wing, we understand the importance of keeping your vehicle in top condition. That’s why we use the latest technology and high-quality materials to ensure that every repair and modification meets the highest standards. Whether it’s a simple tune-up or a complete overhaul, we approach each task with precision and professionalism.",
          "We take pride in our customer-focused approach, listening carefully to your needs and providing personalized solutions to meet them. Our commitment to transparency and integrity means you’ll always know what to expect, with no hidden surprises. Visit us today and experience the Royal Wing difference, where your satisfaction is our top priority.",
        ],
        getEstimate: "احصل على تقدير",
        getEstimateAria: "احصل على تقدير",
        contactUs: "تواصل معنا",
        contactAria: "تواصل معنا",
        imageAlt:
          "فني يتفقد سيارة دفع رباعي ناردو رمادية في ورشة رويال وينج",
      },
    },
    services: {
      hero: {
        label: "خدماتنا",
        title: "خدمات سيارات عالية الجودة في دبي",
        description:
          "نحن شغوفون بالسيارات، وندرك أهمية الحفاظ على سيارتك في أفضل حالاتها. فريقنا ملتزم بتقديم خدمة احترافية سواء احتجت صيانة سريعة أو إصلاحات رئيسية أو مكاناً موثوقاً لاستشارة خبراء حول مركبتك.",
        bookAppointment: "احجز موعداً",
        bookAria: "احجز موعداً",
        imageAlt:
          "فني يتفقد سيارة دفع رباعي ناردو رمادية في ورشة رويال وينج الحديثة",
      },
      gridEyebrow: "ما نقدمه",
      gridTitle: "حلول ورشة متكاملة",
      gridDesc:
        "استكشف مجموعتنا الكاملة من خدمات السيارات الاحترافية التي يقدمها فنيون معتمدون.",
      cta: "احجز الخدمة",
      ctaAria: "احجز هذه الخدمة",
      getEstimate: "احصل على تقدير",
      getEstimateAria: "احصل على تقدير",
      manual: {
        label: "خدماتنا",
        title: "استكشف دليل خدماتنا الكامل",
        description:
          "تصفح كل خدمة يقدمها رويال وينج أوتو جراج. اختر أي خدمة من الدليل لعرض تفاصيلها الكاملة.",
        navAria: "فصول دليل الخدمات",
        callNow: "اتصل الآن",
        whatsapp: "واتساب",
        bookService: "احجز الخدمة",
        callAria: "اتصل على +971551807757",
        bookServiceAria: "احجز هذه الخدمة",
        whatsappPrefix: "تواصل عبر واتساب بشأن",
        items: [
          {
            category: "about royal wing expert engineers",
            title: "General Repair",
            description:
              "Whether it’s unusual noises, engine trouble, or any mechanical issues, we’re equipped to handle a wide variety of general repairs. Our goal is to diagnose and fix your vehicle’s problem as quickly and efficiently as possible.",
          },
          {
            category: "about royal wing skill",
            title: "Brakes Service",
            description:
              "From worn pads to rotor replacement, we ensure your vehicle’s brakes are reliable and effective.",
          },
          {
            category: "about royal wing low cost",
            title: "Oil Change Service",
            description:
              "We use high-quality oils suited to your vehicle’s specific needs, whether it’s conventional, synthetic, or a blend.",
          },
          {
            category: "",
            title: "Engine Repair / Rebuild",
            description:
              "Whether your engine needs a complete overhaul or a full replacement, ROYAL WING AUTO GARAGE has the expertise to handle it all. Bring your car to us, and we’ll ensure your engine is running like new again!",
          },
          {
            category: "about royal wing ac repair",
            title: "Car AC Repair & Service",
            description:
              "If your air conditioning isn’t blowing cold air or is making unusual noises, we’ll run a thorough diagnostic to pinpoint the problem, whether it’s a refrigerant leak, a faulty compressor, or electrical issues.",
          },
          {
            category: "about royal wing work",
            title: "Tires & Wheel Balancing",
            description:
              "From tire rotations and balancing to new tire installations, we’ll make sure your vehicle has the traction and stability it needs for any road condition.",
          },
          {
            category: "about royal wing expert engineers",
            title: "Gearbox / Transmission Repair",
            description:
              "If you’re facing issues like slipping gears, strange noises, or warning lights, we conduct a comprehensive diagnostic to pinpoint the exact problem. Our state-of-the-art diagnostic tools allow us to accurately assess your transmission’s condition.",
          },
          {
            category: "about royal wing skill",
            title: "Suspension Repair",
            description:
              "A smooth ride is essential for comfort and safety. We provide suspension repairs and alignment services to ensure your vehicle handles perfectly.",
          },
          {
            category: "about royal wing low cost",
            title: "Inspection / Computer Diagnostics",
            description:
              "At our Garage, we offer comprehensive diagnostic and inspection services to help identify and address potential issues before they become major problems. Our experienced technicians utilize the latest technology and tools to ensure your vehicle runs smoothly and safely.",
          },
          {
            category: "",
            title: "Body Shape Service",
            description:
              "When it comes to auto body repairs and repainting, quality and precision make all the difference. At Royal Wing Auto Care, we understand that your vehicle’s appearance is just as important as its performance. That’s why we offer expert bodywork and repainting services designed to bring your car back to its original beauty—or give it an entirely new look!",
          },
          {
            category: "about royal wing ac repair",
            title: "Auto Parts Change / Repair",
            description:
              "Using top-quality parts isn’t just about keeping your car running—it’s about maintaining the performance, safety, and value of your vehicle. Substandard parts can lead to frequent breakdowns, higher maintenance costs, and even safety risks. That’s why we only source parts from trusted manufacturers, ensuring they meet the original specifications for your vehicle.",
          },
          {
            category: "about royal wing expert engineers",
            title: "Auto Glass / Windscreen fix / Service",
            description:
              "A cracked or damaged windshield isn’t just an eyesore—it’s a safety hazard. We offer fast and reliable windshield replacement services to ensure your vehicle is safe.",
          },
          {
            category: "about royal wing skill",
            title: "Free Car Pickup & Drop off from Home / Office",
            description:
              "At Royal Wing Auto Garage, we understand that finding time for vehicle maintenance can be a challenge. That’s why we offer free pick-up and drop-off service for your convenience. Whether you need minor service, major service, or a routine check up, we’ll take care of everything while you focus on your day—no need to wait around or rearrange your schedule!",
          },
        ],
      },
    },
    contact: {
      heroLabel: "تواصل معنا",
      heroTitle: "تواصل معنا",
      heroDescription:
        "Looking for expert car and truck repair services in Dubai? Contact Royal Wing today! Our team is ready to assist you with top-quality automotive repairs, maintenance, and custom modifications. Whether you need a quick service or a complete overhaul, we are here to help.",
      heroImageAlt:
        "فني يتحدث مع عميل بجانب سيارة دفع رباعي ناردو رمادية في رويال وينج",
      getEstimate: "احصل على تقدير",
      getEstimateAria: "احصل على تقدير",
      callNow: "اتصل الآن",
      callNowAria: "اتصل الآن +971551807757",
      detailsTitle: "تفاصيل التواصل",
      detailsAddressLabel: "العنوان",
      detailsAddress:
        "٤٤ شارع ٢٢ – رأس الخور الصناعية – رأس الخور الصناعية ٢ – دبي – الإمارات العربية المتحدة.",
      detailsCallLabel: "اتصل بنا",
      detailsPhone: "+971551807757",
      detailsEmailLabel: "البريد الإلكتروني",
      detailsEmail: "support@royalwing.org",
      hoursTitle: "ساعات العمل",
      weekdayLabel: "السبت إلى الخميس",
      weekdayHours: "١٠ ص – ٩ م",
      fridayLabel: "الجمعة",
      fridayHours: "مغلق",
      formDesc: "املأ النموذج وسيتواصل معك فريقنا في أقرب وقت ممكن.",
      visitTitle: "زُر ورشتنا",
      visitDesc:
        "رويال وينج لإصلاح السيارات العامة — ٤٤ شارع ٢٢، رأس الخور الصناعية ٢، دبي.",
      openMaps: "افتح في خرائط Google",
      openMapsAria: "افتح موقع رويال وينج في خرائط Google",
      mapAria: "موقع رويال وينج على خرائط Google",
    },
    blog: {
      heroEyebrow: "رؤى ونصائح",
      heroTitle: "مدونة السيارات",
      heroDesc:
        "نصائح خبراء ورؤى الورشة وأدلة العناية للحفاظ على أداء سيارتك في أفضل حالاته.",
      readMore: "اقرأ المزيد",
      readMoreAria: "اقرأ المزيد عن هذا المقال",
      posts: [
        {
          id: "01",
          category: "الصيانة",
          title: "لماذا تحمي تغييرات الزيت الدورية محركك",
          excerpt:
            "الزيت الجديد يحافظ على برودة المحرك ونظافته وكفاءته. تعرّف كيف تمنع الفترات الصحيحة للتغيير التآكل المكلف.",
          image: "/assets/oil-change.webp",
        },
        {
          id: "02",
          category: "السلامة",
          title: "علامات تحذير فرامل لا يجب تجاهلها أبداً",
          excerpt:
            "الصرير ومسافات التوقف الأطول والاهتزاز إنذارات مبكرة. تحرّك مبكراً للبقاء آمناً على طرق دبي.",
          image: "/assets/brakes-service.webp",
        },
        {
          id: "03",
          category: "الأداء",
          title: "كيف توفر أنظمة التشخيص الوقت وتكاليف الإصلاح",
          excerpt:
            "التشخيص الحاسوبي الحديث يحدد الأعطال بسرعة ليصلح الفنيون المشكلة الحقيقية من المرة الأولى.",
          image: "/assets/service-diagnostics.webp",
        },
        {
          id: "04",
          category: "التكييف",
          title: "حافظ على برودة تكييف سيارتك في ذروة الصيف",
          excerpt:
            "من تسربات المبرد إلى صحة الضاغط، خدمة التكييف الصحيحة تبقي راحة المقصورة موثوقة في حر الإمارات.",
          image: "/assets/service-ac-repair.webp",
        },
        {
          id: "05",
          category: "الهيكل",
          title: "بودي كيت والتشطيب: جودة تدوم",
          excerpt:
            "التركيب الدقيق والتشطيب الفاخر يحميان مظهر سيارتك وقيمتها بعد ترقيات الإكسسوارات.",
          image: "/assets/service-body-repair.webp",
        },
        {
          id: "06",
          category: "الراحة",
          title: "شرح خدمة الاستلام والتوصيل المجانية",
          excerpt:
            "وفر وقتك مع الجمع والتسليم المجاني بينما تتولى رويال وينج خدمتك بعناية.",
          image: "/assets/service-pickup-dropoff.webp",
        },
      ],
    },
  },
};
