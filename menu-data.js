/* بيانات المنيو الافتراضية لمطعم سفاري | SAFARI (60 وجبة ضمن 6 تصنيفات) */
window.SAFARI_DEFAULT_DATA = {
  restaurant: {
    nameAr: "سفاري",
    nameEn: "SAFARI",
    tagline: "نكهات عصرية محضّرة يومياً بشغف",
    aboutText: "في مطعم سفاري نجمع بين المكونات الطازجة والوصفات المحضّرة يومياً لنقدّم لكم تجربة طعام متكاملة.",
    phone: "0770 123 4567",
    whatsapp: "07726151606",
    deliveryFee: 2000,
    instagram: "safari.food.iq",
    address: "البصرة، الجزائر – شارع المطاعم",
    mapUrl: "https://www.openstreetmap.org/?mlat=30.5085&mlon=47.7804#map=16/30.5085/47.7804",
    workingHours: "يومياً من 12 ظهراً إلى 1 بعد منتصف الليل",
    deliveryInfo: "صالة عائلية فاخرة وخدمة ضيافة متكاملة يومياً",
    heroTitle: "طعمٌ استثنائي في كل لقمة",
    heroSubtitle: "استعرض قائمة سفاري المختارة من البرغر المشوي، بيتزا الحطب، اللفات الساخنة، والمشروبات المنعشة.",
    heroImage: "assets/images/hero-safari.jpg",
    logoImage: "",
    bgImage: "",
    bgColor: "#FAF5EE",
    uiTexts: {
      searchPlaceholder: "ابحث في المنيو...",
      allCategoryLabel: "الكل",
      tabMenuLabel: "المنيو",
      tabFavLabel: "المفضلة",
      tabCartLabel: "السلة",
      tabInfoLabel: "المطعم",
      favPageTitle: "وجباتي المفضلة",
      favEmptyText: "قائمة المفضلة فارغة حالياً",
      callBtnTitle: "اتصال مباشر",
      igBtnTitle: "إنستغرام",
      addressLabel: "الموقع (اضغط للفتح على الخريطة)",
      hoursLabel: "ساعات العمل",
      serviceLabel: "الضيافة والخدمة",
      currencyLabel: "د.ع",
      favAddLabel: "إضافة للمفضلة",
      favSavedLabel: "في المفضلة",
      shareBtnLabel: "مشاركة",
      doneBtnLabel: "تم"
    }
  },
  categories: [
    {
      id: "cat-burgers",
      name: "برغر",
      image: "assets/images/burger-smash.jpg"
    },
    {
      id: "cat-pizza",
      name: "بيتزا",
      image: "assets/images/pizza-pepperoni.jpg"
    },
    {
      id: "cat-wraps",
      name: "لفات وسندويشات",
      image: "assets/images/wrap-shawarma.jpg"
    },
    {
      id: "cat-appetizers",
      name: "مقبلات",
      image: "assets/images/app-cheese-fries.jpg"
    },
    {
      id: "cat-drinks",
      name: "مشروبات",
      image: "assets/images/drink-strawberry-mojito.jpg"
    },
    {
      id: "cat-desserts",
      name: "حلويات",
      image: "assets/images/dessert-lava-cake.jpg"
    }
  ],
  meals: [
    /* 1. برغر (10 وجبات) */
    {
      id: "meal-1",
      name: "برغر سفاري سماش المزدوج",
      description: "شريحتا لحم بقر طازج مشوي على الصاج مع جبنة الشيدر الذائبة، مخلل خيار، بصل أحمر، وصوص سفاري الخاص في خبز البريوش.",
      price: 11500,
      categoryId: "cat-burgers",
      image: "assets/images/burger-smash.jpg",
      visible: true,
      featured: true
    },
    {
      id: "meal-2",
      name: "كلاسيك تشيز برغر",
      description: "قطعة لحم بقري مشوية بعناية مع شريحة شيدر، خس مقرمش، طماطم طازجة، وصوص الكوكتيل في خبز السمسم الدافئ.",
      price: 8500,
      categoryId: "cat-burgers",
      image: "assets/images/burger-truffle-combo.jpg",
      visible: true,
      featured: false
    },
    {
      id: "meal-3",
      name: "كرسبي تشيكن برغر",
      description: "صدر دجاج مقرمش متبل بالأعشاب مع سلطة الكولسلو الطازجة، مخلل، وصوص السبايسي مايو في خبز بريوش محمص.",
      price: 9000,
      categoryId: "cat-burgers",
      image: "assets/images/burger-crispy.jpg",
      visible: true,
      featured: false
    },
    {
      id: "meal-4",
      name: "مشروم سويس برغر",
      description: "لحم بقري فاخر مغطى بفطر طازج مشوح بالزبدة والثوم مع جبنة السويس الذائبة والجرجير وصوص الكمأة.",
      price: 12500,
      categoryId: "cat-burgers",
      image: "assets/images/burger-mushroom.jpg",
      visible: true,
      featured: false
    },
    {
      id: "meal-5",
      name: "سموكي باربكيو برغر",
      description: "شريحة لحم مشوي مع حلقات البصل المقرمشة، جبنة الشيدر، شرائح اللحم المدخن، وصوص الباربكيو الغني.",
      price: 12000,
      categoryId: "cat-burgers",
      image: "assets/images/burger-bbq.jpg",
      visible: true,
      featured: false
    },
    {
      id: "meal-6",
      name: "ترافل كومبو برغر",
      description: "برغر سماش مزدوج يقدم مع بطاطا الترافل بالبارميزان وصوص الثوم الكريمي لتجربة متكاملة.",
      price: 14500,
      categoryId: "cat-burgers",
      image: "assets/images/burger-truffle-combo.jpg",
      visible: true,
      featured: false
    },
    {
      id: "meal-7",
      name: "تشيكن زنجر سبايسي",
      description: "دجاج فيليه حار مقرمش على الطريقة الخاصة مع جبنة الشيدر، خس، وصوص الشيبوتلي المدخن.",
      price: 9500,
      categoryId: "cat-burgers",
      image: "assets/images/burger-crispy.jpg",
      visible: true,
      featured: false
    },
    {
      id: "meal-8",
      name: "رويال دبل دجاج",
      description: "طبقتان من الدجاج المشوي والمقرمش مع الجبن المزدوج، صوص الرانش، وشرائح الخيار المخلل.",
      price: 11000,
      categoryId: "cat-burgers",
      image: "assets/images/burger-smash.jpg",
      visible: true,
      featured: false
    },
    {
      id: "meal-41",
      name: "دبل ترافل واغيو برغر",
      description: "لحم بقري فاخر مع صوص الترافل الأسود، بصل مكرمل، وجبنة الإمنتال الذائبة داخل خبز البريوش المحمص بالزبدة.",
      price: 16500,
      categoryId: "cat-burgers",
      image: "assets/images/burger-mushroom.jpg",
      visible: true,
      featured: false
    },
    {
      id: "meal-42",
      name: "سلايدرز سفاري الثلاثية",
      description: "ثلاث قطع ميني برغر بنكهات مختلفة: كلاسيك شيدر، سموكي باربكيو، وكرسبي تشيكن تقدم مع بطاطا مقرمشة.",
      price: 13000,
      categoryId: "cat-burgers",
      image: "assets/images/burger-bbq.jpg",
      visible: true,
      featured: false
    },

    /* 2. بيتزا (10 وجبات) */
    {
      id: "meal-9",
      name: "بيتزا مارغريتا نابولي",
      description: "عجينة مخمرة على الطريقة الإيطالية مع صلصة الطماطم الإيطالية، جبنة الموزاريلا الطازجة، وأوراق الريحان وزيت الزيتون.",
      price: 12000,
      categoryId: "cat-pizza",
      image: "assets/images/pizza-margherita.jpg",
      visible: true,
      featured: false
    },
    {
      id: "meal-10",
      name: "بيتزا بيبروني كلاسيك",
      description: "شرائح البيبروني البقري المقرمشة فوق طبقة غنية من الموزاريلا الذائبة وصلصة الطماطم بالأعشاب.",
      price: 14000,
      categoryId: "cat-pizza",
      image: "assets/images/pizza-pepperoni.jpg",
      visible: true,
      featured: true
    },
    {
      id: "meal-11",
      name: "بيتزا دجاج ألفريدو",
      description: "صلصة الكريمة البيضاء بالبارميزان مع شرائح الدجاج المشوي، الفطر الطازج، والأوريغانو.",
      price: 14500,
      categoryId: "cat-pizza",
      image: "assets/images/pizza-alfredo.jpg",
      visible: true,
      featured: false
    },
    {
      id: "meal-12",
      name: "بيتزا باربكيو تشيكن",
      description: "دجاج مشوي متبل بصلصة الباربكيو المدخنة مع البصل الأحمر، الفلفل الملون، ومزيج الشيدر والموزاريلا.",
      price: 14500,
      categoryId: "cat-pizza",
      image: "assets/images/pizza-bbq.jpg",
      visible: true,
      featured: false
    },
    {
      id: "meal-13",
      name: "بيتزا سفاري سوبريم",
      description: "تشكيلة فاخرة من اللحم المتبل، البيبروني، الفطر، الزيتون الأسود، والفلفل الأخضر مع موزاريلا غنية.",
      price: 16000,
      categoryId: "cat-pizza",
      image: "assets/images/pizza-neapolitan.jpg",
      visible: true,
      featured: false
    },
    {
      id: "meal-14",
      name: "بيتزا الأجبان الأربعة",
      description: "تناغم كريمي من جبنة الموزاريلا، الشيدر، البارميزان، والجبنة الكريمية على عجينة مقرمشة.",
      price: 13500,
      categoryId: "cat-pizza",
      image: "assets/images/pizza-margherita.jpg",
      visible: true,
      featured: false
    },
    {
      id: "meal-15",
      name: "بيتزا رانش الدجاج المقرمش",
      description: "قطع دجاج مقرمشة مع صوص الرانش الكريمي، الفلفل البارد، وأعشاب الحديقة فوق الموزاريلا.",
      price: 15000,
      categoryId: "cat-pizza",
      image: "assets/images/pizza-alfredo.jpg",
      visible: true,
      featured: false
    },
    {
      id: "meal-43",
      name: "بيتزا بوراتا وريحان طازج",
      description: "عجينة مخمرة 48 ساعة مع صلصة سان مارزانو، كرات جبنة البوراتا الكريمية، وزيت الريحان البكر.",
      price: 15500,
      categoryId: "cat-pizza",
      image: "assets/images/pizza-neapolitan.jpg",
      visible: true,
      featured: false
    },
    {
      id: "meal-44",
      name: "بيتزا ترافل وفطر بري",
      description: "صلصة كريمة الكمأة الفاخرة مع تشكيلة الفطر البري المشوي، الموزاريلا، ورشة بارميزان معتّق.",
      price: 16000,
      categoryId: "cat-pizza",
      image: "assets/images/pizza-alfredo.jpg",
      visible: true,
      featured: false
    },
    {
      id: "meal-45",
      name: "بيتزا خضار متوسطية مشوية",
      description: "فلفل ألوان مشوي، كوسا، باذنجان، زيتون كلاماتا، وطماطم كرزية فوق طبقة موزاريلا وأعشاب إيطالية.",
      price: 12500,
      categoryId: "cat-pizza",
      image: "assets/images/pizza-bbq.jpg",
      visible: true,
      featured: false
    },

    /* 3. لفات وسندويشات (10 وجبات) */
    {
      id: "meal-16",
      name: "لفة شاورما دجاج عربي",
      description: "شرائح دجاج متبلة ومشوية مع صوص الثومية الكريمي، المخلل، والبطاطا في خبز الصاج المحمص.",
      price: 6000,
      categoryId: "cat-wraps",
      image: "assets/images/wrap-shawarma.jpg",
      visible: true,
      featured: true
    },
    {
      id: "meal-17",
      name: "تورتيلا كرسبي رانش",
      description: "أصابع الدجاج المقرمشة ملفوفة بخبز التورتيلا مع الخس الطازج، الطماطم، جبنة الشيدر، وصوص الرانش.",
      price: 7500,
      categoryId: "cat-wraps",
      image: "assets/images/wrap-crispy-ranch.jpg",
      visible: true,
      featured: false
    },
    {
      id: "meal-18",
      name: "كلوب سندويش سفاري",
      description: "ثلاث طبقات من التوست المحمص محشوة بالدجاج المشوي، الشيدر، اللحم المدخن، الطماطم، والخس مع البطاطا.",
      price: 9500,
      categoryId: "cat-wraps",
      image: "assets/images/wrap-club.jpg",
      visible: true,
      featured: false
    },
    {
      id: "meal-19",
      name: "فيلي ستيك سندويش",
      description: "شرائح ستيك لحم طرية مشوحة مع البصل المكرمل والفلفل الأخضر ومغطاة بجبنة ذائبة في خبز الباغيت الطازج.",
      price: 11500,
      categoryId: "cat-wraps",
      image: "assets/images/wrap-philly.jpg",
      visible: true,
      featured: false
    },
    {
      id: "meal-20",
      name: "فاهيتا دجاج مكسيكي",
      description: "دجاج مشوي مع الفلفل الملون والبصل بتتبيلة الفاهيتا الخاصة وجبنة الموزاريلا في خبز التورتيلا الدافئ.",
      price: 8000,
      categoryId: "cat-wraps",
      image: "assets/images/wrap-shawarma.jpg",
      visible: true,
      featured: false
    },
    {
      id: "meal-21",
      name: "سندويش باربكيو تشيكن باغيت",
      description: "صدر دجاج مشوي بصوص الباربكيو مع الخس، المخلل، وجبنة الشيدر في خبز فرنسي مقرمش.",
      price: 8500,
      categoryId: "cat-wraps",
      image: "assets/images/wrap-philly.jpg",
      visible: true,
      featured: false
    },
    {
      id: "meal-22",
      name: "راب سيزر الدجاج",
      description: "قطع دجاج مشوي مع خس الرومين، جبنة البارميزان، وصوص السيزر الكلاسيكي داخل خبز التورتيلا الدافئ.",
      price: 7500,
      categoryId: "cat-wraps",
      image: "assets/images/wrap-crispy-ranch.jpg",
      visible: true,
      featured: false
    },
    {
      id: "meal-46",
      name: "راب دجاج بافلو سبايسي",
      description: "دجاج مقرمش مغطى بصوص البافلو الحار مع سلطة الكولسلو وجبنة الشيدر في خبز تورتيلا محمص.",
      price: 8000,
      categoryId: "cat-wraps",
      image: "assets/images/wrap-crispy-ranch.jpg",
      visible: true,
      featured: false
    },
    {
      id: "meal-47",
      name: "تورتيلا ستيك بالجبن السائح",
      description: "شرائح لحم مشوي متبلة بالفلفل الأسود والأعشاب مع جبنة الشيدر الذائبة وصوص الثوم المحمص.",
      price: 10500,
      categoryId: "cat-wraps",
      image: "assets/images/wrap-philly.jpg",
      visible: true,
      featured: false
    },
    {
      id: "meal-48",
      name: "سندويش دجاج بيستو إيطالي",
      description: "صدر دجاج مشوي مع صوص البيستو بالريحان، جبنة الموزاريلا، وطماطم مجففة في خبز بانيني محمص.",
      price: 9000,
      categoryId: "cat-wraps",
      image: "assets/images/wrap-club.jpg",
      visible: true,
      featured: false
    },

    /* 4. مقبلات (10 وجبات) */
    {
      id: "meal-23",
      name: "تشيلي تشيز فرايز",
      description: "بطاطا مقلية ذهبية مغطاة بصلصة الشيدر الساخنة، قطع اللحم المقرمش، وشرائح الهالبينو مع صوص الرانش.",
      price: 6500,
      categoryId: "cat-appetizers",
      image: "assets/images/app-cheese-fries.jpg",
      visible: true,
      featured: true
    },
    {
      id: "meal-24",
      name: "أجنحة بافلو مقرمشة",
      description: "8 قطع أجنحة دجاج مقلية ومغلفة بصوص البافلو الحار والسمسم تقدم مع صوص الرانش وأعواد الكرفس.",
      price: 8000,
      categoryId: "cat-appetizers",
      image: "assets/images/app-wings.jpg",
      visible: true,
      featured: false
    },
    {
      id: "meal-25",
      name: "أصابع موزاريلا مقرمشة",
      description: "6 أصابع جبنة موزاريلا مغلفة بالبقسماط المتبل ومقلية حتى الذوبان، تقدم مع صلصة المارينارا الإيطالية.",
      price: 6000,
      categoryId: "cat-appetizers",
      image: "assets/images/app-mozzarella.jpg",
      visible: true,
      featured: false
    },
    {
      id: "meal-26",
      name: "ناتشوز وحلقات بصل مقرمشة",
      description: "طبق مشاركة يجمع حلقات البصل الذهبية مع رقائق التورتيلا المقرمشة والغواكامولي الطازج.",
      price: 7500,
      categoryId: "cat-appetizers",
      image: "assets/images/app-onion-nachos.jpg",
      visible: true,
      featured: false
    },
    {
      id: "meal-27",
      name: "بطاطا ترافل بالبارميزان",
      description: "بطاطا رفيعة مقرمشة متبلة بزيت الكمأة الفاخر، جبنة البارميزان المبشورة، والبقدونس الطازج.",
      price: 5500,
      categoryId: "cat-appetizers",
      image: "assets/images/app-cheese-fries.jpg",
      visible: true,
      featured: false
    },
    {
      id: "meal-28",
      name: "أجنحة هوني باربكيو",
      description: "أجنحة دجاج مشوية ومقرمشة مطلية بصلصة العسل والباربكيو الدافئة مع رشة سمسم محمص.",
      price: 8000,
      categoryId: "cat-appetizers",
      image: "assets/images/app-wings.jpg",
      visible: true,
      featured: false
    },
    {
      id: "meal-49",
      name: "ديناميت شرمب مقرمش",
      description: "روبيان مقرمش مغلف بصلصة الديناميت الحارة والكريمية مع رشة بصل أخضر وسمسم محمص.",
      price: 11000,
      categoryId: "cat-appetizers",
      image: "assets/images/app-wings.jpg",
      visible: true,
      featured: false
    },
    {
      id: "meal-50",
      name: "تشيزي تندر دجاج مقرمش",
      description: "شرائح صدر دجاج مقرمشة ذهبية تقدم مع صوص الشيدر الدافئ وصوص الهوني ماسترد.",
      price: 8500,
      categoryId: "cat-appetizers",
      image: "assets/images/app-mozzarella.jpg",
      visible: true,
      featured: false
    },
    {
      id: "meal-51",
      name: "حلقات بصل مقرمشة بصوص السبايسي",
      description: "حلقات بصل مغلفة بعجينة مقرمشة ذهبية تقدم مع صوص الشيبوتلي المدخن.",
      price: 5500,
      categoryId: "cat-appetizers",
      image: "assets/images/app-onion-nachos.jpg",
      visible: true,
      featured: false
    },
    {
      id: "meal-52",
      name: "بطاطا سفاري بالثوم والأعشاب",
      description: "بطاطا مقرمشة متبلة بخليط أعشاب البحر والثوم المشوي مع صوص الرانش الجانبي.",
      price: 5000,
      categoryId: "cat-appetizers",
      image: "assets/images/app-cheese-fries.jpg",
      visible: true,
      featured: false
    },

    /* 5. مشروبات (11 وجبة) */
    {
      id: "meal-61",
      name: "آيس كوفي",
      description: "قهوة إسبرسو باردة فاخرة ممزوجة بالحليب الطازج ومكعبات الثلج لنكهة متوازنة ومنعشة.",
      price: 4500,
      categoryId: "cat-drinks",
      image: "assets/images/drink-iced-coffee.jpg",
      visible: true,
      featured: false
    },
    {
      id: "meal-29",
      name: "موهيتو فراولة ونعناع",
      description: "مشروب منعش من الفراولة الطازجة، أوراق النعناع، شرائح الليمون الحامض، والثلج المجروش مع الصودا.",
      price: 4500,
      categoryId: "cat-drinks",
      image: "assets/images/drink-strawberry-mojito.jpg",
      visible: true,
      featured: true
    },
    {
      id: "meal-30",
      name: "موهيتو مانجو وباشن فروت",
      description: "مزيج استوائي من عصير الباشن فروت الطبيعي والمانجو مع النعناع الطازج والليمون المثلج.",
      price: 5000,
      categoryId: "cat-drinks",
      image: "assets/images/drink-mango-passion.jpg",
      visible: true,
      featured: false
    },
    {
      id: "meal-31",
      name: "آيس كراميل ماكياتو",
      description: "إسبرسو مزدوج محمص حديثاً مع الحليب البارد، الثلج، وصوص الكراميل الغني.",
      price: 4500,
      categoryId: "cat-drinks",
      image: "assets/images/drink-caramel-latte.jpg",
      visible: true,
      featured: false
    },
    {
      id: "meal-32",
      name: "موهيتو ليمون وبرتقال منعش",
      description: "شرائح البرتقال والليمون الطازج مع النعناع الأخضر والثلج البارد والماء الفوار.",
      price: 4000,
      categoryId: "cat-drinks",
      image: "assets/images/drink-citrus-mint.jpg",
      visible: true,
      featured: false
    },
    {
      id: "meal-33",
      name: "ثنائي سفاري البارد",
      description: "عرض ثنائي يضم كوب آيس كراميل ماكياتو مع كوب موهيتو الباشن فروت المنعش.",
      price: 8500,
      categoryId: "cat-drinks",
      image: "assets/images/drink-duo.jpg",
      visible: true,
      featured: false
    },
    {
      id: "meal-34",
      name: "سبانيش لاتيه مثلج",
      description: "قهوة إسبرسو باردة ممزوجة بالحليب المكثف المحلى وكريمة الفانيليا الخفيفة.",
      price: 5000,
      categoryId: "cat-drinks",
      image: "assets/images/drink-caramel-latte.jpg",
      visible: true,
      featured: false
    },
    {
      id: "meal-53",
      name: "موهيتو توت بري منعش",
      description: "كوكتيل فوار من التوت البري المهروس مع شرائح الليمون الطازجة والنعناع والثلج.",
      price: 4500,
      categoryId: "cat-drinks",
      image: "assets/images/drink-strawberry-mojito.jpg",
      visible: true,
      featured: false
    },
    {
      id: "meal-54",
      name: "آيس وايت موكا بالكراميل",
      description: "قهوة إسبرسو ممزوجة بالشوكولاتة البيضاء الذائبة والحليب البارد مع طبقة كراميل خفيفة.",
      price: 5000,
      categoryId: "cat-drinks",
      image: "assets/images/drink-caramel-latte.jpg",
      visible: true,
      featured: false
    },
    {
      id: "meal-55",
      name: "عصير حمضيات استوائي طازج",
      description: "عصير برتقال وليمون معصور طازجاً مع لمسة نعناع وقطع أناناس منعشة.",
      price: 4500,
      categoryId: "cat-drinks",
      image: "assets/images/drink-citrus-mint.jpg",
      visible: true,
      featured: false
    },
    {
      id: "meal-56",
      name: "ميلك شيك فانيليا وباشن",
      description: "مزيج بارد من آيس كريم الفانيليا الطبيعي ونكهة الباشن فروت الاستوائية.",
      price: 6000,
      categoryId: "cat-drinks",
      image: "assets/images/drink-mango-passion.jpg",
      visible: true,
      featured: false
    },

    /* 6. حلويات (10 وجبات) */
    {
      id: "meal-35",
      name: "لافا كيك شوكولاتة بلجيكية",
      description: "كيك شوكولاتة دافئ بقلب شوكولاتة سائل وغني، يقدم مع كرة آيس كريم الفانيليا والتوت الطازج.",
      price: 7500,
      categoryId: "cat-desserts",
      image: "assets/images/dessert-lava-cake.jpg",
      visible: true,
      featured: true
    },
    {
      id: "meal-36",
      name: "تشيز كيك كنافة الفستق",
      description: "شريحة تشيز كيك فاخرة بنكهة الفستق الحلبي تعلوها طبقة كنافة محمصة مقرمشة وبتلات الورد.",
      price: 8000,
      categoryId: "cat-desserts",
      image: "assets/images/dessert-pistachio-kunafa.jpg",
      visible: true,
      featured: false
    },
    {
      id: "meal-37",
      name: "سوفليه شوكولاتة داكنة",
      description: "حلوى شوكولاتة مخبوزة طازجة تقدم ساخنة مع صوص الشوكولاتة الداكنة ورشة سكر ناعم.",
      price: 7000,
      categoryId: "cat-desserts",
      image: "assets/images/dessert-lava-cake.jpg",
      visible: true,
      featured: false
    },
    {
      id: "meal-38",
      name: "تشيز كيك سفاري بالفستق",
      description: "طبقة بسكويت مقرمشة مع كريمة الجبن الغنية وتغطية فستق حلبي وكنافة ذهبية.",
      price: 7500,
      categoryId: "cat-desserts",
      image: "assets/images/dessert-pistachio-kunafa.jpg",
      visible: true,
      featured: false
    },
    {
      id: "meal-39",
      name: "براونيز آيس كريم سيزلر",
      description: "قطعة براونيز فادج دافئة تقدم مع آيس كريم الفانيليا وصوص الشوكولاتة الدافئ.",
      price: 7000,
      categoryId: "cat-desserts",
      image: "assets/images/dessert-lava-cake.jpg",
      visible: true,
      featured: false
    },
    {
      id: "meal-40",
      name: "كنافة باردة بالكريمة والفستق",
      description: "تحلية شرقية عصرية بطبقات الكريمة المخفوقة والكنافة المحمصة مع الفستق الحلبي.",
      price: 6500,
      categoryId: "cat-desserts",
      image: "assets/images/dessert-pistachio-kunafa.jpg",
      visible: true,
      featured: false
    },
    {
      id: "meal-57",
      name: "فوندان شوكولاتة بالبندق",
      description: "فوندان دافئ محشو بكريمة البندق والشوكولاتة الفاخرة مع كرة آيس كريم فانيليا.",
      price: 8500,
      categoryId: "cat-desserts",
      image: "assets/images/dessert-lava-cake.jpg",
      visible: true,
      featured: false
    },
    {
      id: "meal-58",
      name: "تشيز كيك كراميل وفستق حلبي",
      description: "تشيز كيك مخبوز بقوام كريمي مع طبقة كنافة ذهبية وفستق مجروش وصوص كراميل مملح.",
      price: 8000,
      categoryId: "cat-desserts",
      image: "assets/images/dessert-pistachio-kunafa.jpg",
      visible: true,
      featured: false
    },
    {
      id: "meal-59",
      name: "مولتن تريبل شوكليت",
      description: "مزيج ثلاثي من الشوكولاتة الداكنة والحليب والبيضاء في كيك دافئ مع توت طازج.",
      price: 8000,
      categoryId: "cat-desserts",
      image: "assets/images/dessert-lava-cake.jpg",
      visible: true,
      featured: false
    },
    {
      id: "meal-60",
      name: "تارت الفستق والورد الدمشقي",
      description: "تارت مقرمش محشو بكريمة الفستق الغنية ومزين بالكنافة المقرمشة وبتلات الورد.",
      price: 7500,
      categoryId: "cat-desserts",
      image: "assets/images/dessert-pistachio-kunafa.jpg",
      visible: true,
      featured: false
    }
  ]
};
