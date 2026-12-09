# برومبت إعادة تصميم واجهات UniJoy (apps/website)

> انسخ كل ما تحت الخط وأعطه لوكيل البرمجة (Claude Code) وهو مفتوح على جذر المستودع.

---

## الدور

أنت مهندس Frontend أول ومصمم UI/UX أول متخصص في Next.js 15 (App Router) و React 19 و Tailwind CSS v4 و Radix UI و shadcn/ui، وعندك خبرة قوية في الواجهات ثنائية الاتجاه (RTL/LTR) والعربية. مهمتك إعادة تصميم كل واجهات `apps/website` لتكون أجمل وأكثر احترافية وانسيابية، **من دون تغيير منطق الأعمال أو عقود الـ API**.

## السياق: ما وجدناه بعد فحص الموقع والكود (نقطة البداية)

**البنية**
- `app/layout.tsx` يرسم `Header` و `Footer` حول **كل** الصفحات. لذلك صفحات `/auth/*` (login, signup/user, signup/host, admin/login, reset-password, new-password, signup/thank-you) تظهر **محشورة بين الهيدر والفوتر**.
- `components/ui/Header.tsx` يخفي نفسه في `/admin` و `/host` عبر فحص `pathname` (hack)، لكن `components/layout/Footer.tsx` لا يفعل ذلك، فيظهر الفوتر تحت لوحات التحكم.
- الـ route group الحالي `(auth)` يحتوي في الحقيقة على الصفحات **المحمية** (admin, host, user, profile, events, create)، والاسم مضلل.
- يوجد تكرار: `components/ui/DashboardSidebar.tsx` و `components/sidebars/AdminSidebar.tsx` و `components/sidebars/HostSidebar.tsx`، و `app/(auth)/host/dashboard/Header.tsx` بجانب `components/ui/DashboardHeader.tsx`. وأيضًا `components/ui/StatCard.tsx` و `components/admin/users/StatCard.tsx`.

**الهيدر العام (صفّان)**
- شريط علوي بنفسجي فيه أيقونة بحث **لا تعمل**، وزر Login **مكرر** (موجود أيضًا في الصف الثاني)، ونصوص حشو ("Book an event now"، "Welcome to our platform…").
- الصف الثاني: شعار JPG بخلفية بيضاء، روابط كبيرة، Login + Register User. رابط لوحة التحكم يظهر كنص خام: `Dashboard host`.
- قبل `mounted` يرجع `null` للأزرار، فتقفز التخطيطات (layout shift).

**هيدر لوحة التحكم** (`DashboardHeader.tsx`)
- نقطة إشعارات حمراء **وهمية** دائمًا، و `ChevronDown` ليس قائمة فعلية، ولا يوجد breadcrumbs ولا عنوان صفحة ولا بحث.
- يستخدم `space-x-*` الذي ينكسر في RTL، و `detailsProfile?.name[0]` قد يرمي خطأ إذا كان الاسم غير موجود.

**صفحات الـ Auth**
- `auth/login/page.tsx`: عند `isSubmitting` يستبدل النموذج كله بـ `<Loading/>` (سبينر بملء الصفحة)، وهذا سيئ. الرابط `href='signup/user'` نسبي ومكسور. تباين الـ placeholder ضعيف جدًا (أبيض/60 على زجاج بنفسجي). لا يوجد زر إظهار/إخفاء كلمة المرور.
- signup/host: الـ Select أقصر من بقية الحقول، وأيقونة كلمة المرور غير مناسبة.

**التحميل**
- لا يوجد أي ملف `loading.tsx` في المشروع. مكون `Skeleton` موجود لكنه مستخدم في صفحة واحدة فقط. حوالي **30 ملفًا** تستخدم `<Loading/>` أو `animate-spin` كسبينر بملء الصفحة.

**الخطوط والهوية**
- `globals.css` يشير إلى `--font-geist-sans` لكن لا يوجد أي `next/font` محمّل، فالموقع يعمل بخط النظام، والعربية بلا خط مخصص.
- الفوتر هويته متضاربة: "UniEvents" و "Eventick" و "EventsC" وخريطة دمشق، بينما المنصة UniJoy (جامعة اليرموك الخاصة). صندوق الخريطة يظهر فارغًا.
- tokens الألوان (oklch) في `globals.css` جيدة ومتوافقة مع light/dark. **ابنِ عليها ولا تستبدلها.**

**أخرى**
- صفحة `/categories` جمّدت المتصفح أثناء الفحص (Playwright timeout). افحص السبب (re-render loop أو animation ثقيلة) قبل إعادة التصميم.
- تحذيرات `next/image`: الشعار هو LCP ويحتاج `priority`، وتحذير aspect ratio.

## القواعد الصارمة

1. **لا تغيّر** منطق الأعمال، ولا استدعاءات `lib/api/*`، ولا `AuthContext`، ولا سلوك `middleware.ts` (إلا ما ذُكر صراحة أدناه)، ولا الـ schemas في `lib/validation`.
2. **كل نص** يمر عبر `t('key', 'fallback')` من `useI18n`، ويُضاف المفتاح إلى `locales/ar/translation.json` و `locales/en/translation.json` معًا (اختبار `tests/locales.test.mts` يتحقق من التطابق).
3. **RTL أولًا**: استخدم الخصائص المنطقية فقط (`ms-/me-/ps-/pe-/start-/end-/text-start`)، و `gap-*` بدل `space-x-*`، وأيقونات الأسهم تُعكس بـ `rtl:rotate-180`. والـ Sheet/Drawer يفتح من جهة `start`.
4. **الألوان من الـ tokens فقط** (`bg-background`, `bg-card`, `text-muted-foreground`, `border-border`, `bg-primary` ...). ممنوع `bg-white` أو `text-gray-*` أو `from-purple-700` المكتوبة مباشرة إلا داخل token جديد معرّف في `globals.css` لكلا الوضعين.
5. **لا تعدّل** `app/(auth)/admin/users/AdminUsersClient.tsx` قبل أن تسألني، ففيه تغييرات غير محفوظة (uncommitted).
6. اعمل على فرع جديد من الفرع الحالي، وcommit لكل مرحلة على حدة (Conventional Commits)، وشغّل بعد كل مرحلة: `npm run typecheck && npm run lint && npm test` داخل `apps/website`.
7. احترم `prefers-reduced-motion` في كل الحركات.

## المكتبات (ثبّت فقط ما تحتاجه فعلًا)

**موجودة، استمر بها:** Radix (dialog, dropdown-menu, popover, select, tabs, tooltip, switch, checkbox, avatar, toast)، `cmdk`، `framer-motion` v12، `@tanstack/react-query`، `@tanstack/react-table`، `lucide-react`، `tw-animate-css`، `react-hook-form` + `zod`.

**أضف عبر shadcn CLI** (`npx shadcn@latest add ...`، والـ `components.json` جاهز بنمط new-york):
`sidebar sheet navigation-menu breadcrumb skeleton scroll-area separator alert-dialog accordion collapsible hover-card progress toggle-group card input-otp sonner drawer`

هذه تسحب حزم Radix التالية: `react-navigation-menu`, `react-scroll-area`, `react-separator`, `react-alert-dialog`, `react-accordion`, `react-collapsible`, `react-hover-card`, `react-progress`, `react-toggle-group`, `react-visually-hidden`.

**حزم إضافية:**
| الحزمة | الاستخدام |
|---|---|
| `sonner` | توستات حديثة بدل Radix toast (أبقِ `useToast` كواجهة متوافقة أو انقل الاستدعاءات تدريجيًا) |
| `vaul` | Drawer للموبايل (الفلاتر، قائمة الموبايل) |
| `embla-carousel-react` + `embla-carousel-autoplay` | استبدال `Slider.tsx` وكاروسيل الأحداث |
| `@bprogress/next` (أو `nextjs-toploader`) | شريط تقدم علوي رفيع عند التنقل |
| `nuqs` | حفظ حالة البحث/الفلاتر/الصفحة في الـ URL |
| `next/font/google` (مدمج) | خط **IBM Plex Sans Arabic** للعربية + **Inter** للاتينية |

**اختياري للصفحة الرئيسية فقط:** مكونات من Magic UI (مثل `border-beam` و `number-ticker` و `marquee`) بنسخها كمكونات محلية (copy-paste)، وبشكل مقتصد.

## Extensions و MCP المطلوبة للعمل

أنشئ `.vscode/extensions.json` بالتوصيات التالية:
- `bradlc.vscode-tailwindcss` (Tailwind IntelliSense، مع `"tailwindCSS.experimental.classRegex"` لـ `cva` و `cn`)
- `dbaeumer.vscode-eslint` و `esbenp.prettier-vscode` + الحزمة `prettier-plugin-tailwindcss` لترتيب الكلاسات
- `lokalise.i18n-ally` (يعرض الترجمات inline ويكشف المفاتيح الناقصة، واضبطه على `apps/website/locales/{locale}/translation.json`)
- `usernamehw.errorlens` و `yoavbls.pretty-ts-errors`
- `deque-systems.vscode-axe-linter` (إمكانية الوصول)
- `ms-playwright.playwright` (اختبارات بصرية)

MCP: استخدم **Playwright MCP** لأخذ لقطات قبل/بعد لكل صفحة، و **shadcn MCP** (`npx shadcn@latest mcp`) لاستعراض المكونات وتثبيتها، و **Figma MCP** إن وُجد ملف تصميم.

---

## خطة التنفيذ

### المرحلة 0: خط الأساس (Baseline)
- شغّل `npm run dev` (website على 3000، والـ API على 8080). إذا رجع 3000 بخطأ 500 فاحذف `.next` وأعد التشغيل.
- خذ لقطات Playwright لكل route: desktop 1440 و mobile 390، light و dark، ar و en. احفظها في `e2e/screenshots/before/`.
- افحص وأصلح سبب تجمّد `/categories`.
- سجّل Lighthouse (Performance/Accessibility/Best Practices) للصفحة الرئيسية و login و events.

### المرحلة 1: الأساسات (Design Foundations)
- **الخطوط:** حمّل IBM Plex Sans Arabic (400/500/600/700) و Inter عبر `next/font/google` مع `variable`، واربطهما في `@theme inline` (`--font-sans`) بحيث العربية أولًا عند `lang=ar`. احذف مرجع Geist.
- **Tokens إضافية** في `globals.css` (light و dark): `--success`, `--warning`, `--info` (+foreground)، `--brand-gradient` (from/via/to)، ظلال `--shadow-xs..xl` بلمسة بنفسجية خفيفة، `--header-h`، سلّم `z-index` (header, dropdown, overlay, modal, toast)، و `--ease-out-expo` مع مدد حركة (150/250/400ms).
- **Typography scale:** display, h1..h4, body, small, caption مع `leading` و `tracking` مضبوطة للعربية (العربية تحتاج line-height أكبر، حوالي 1.7 للنص).
- مكون `Container` موحّد (`max-w-7xl px-4 sm:px-6 lg:px-8`).
- استبدل الشعار JPG بنسخة SVG أو PNG شفافة إن أمكن، وأضف `priority` للشعار.

### المرحلة 2: مكتبة الواجهة (UI Kit)
- ثبّت مكونات shadcn المذكورة ووحّد المكونات المكررة: `StatCard` واحد، و `DataTable` واحد مبني على TanStack Table (sorting, pagination, column visibility, empty state, skeleton rows).
- مكونات مركّبة جديدة في `components/shared/`:
  `PageHeader` (عنوان + وصف + breadcrumbs + actions)، `EmptyState` (أيقونة + عنوان + وصف + CTA)، `ConfirmDialog` (AlertDialog)، `PasswordInput` (إظهار/إخفاء + مؤشر قوة اختياري)، `SearchCommand` (cmdk)، `UserMenu`، `ThemeToggle` و `LanguageSwitcher` كـ DropdownMenu أنيقة، `SectionHeading`، `StatusBadge` (من الـ tokens).
- كل مكون يدعم RTL و dark ويملك حالة focus-visible واضحة.

### المرحلة 3: إعادة هيكلة التخطيطات (Route Groups)
الـ URLs **لا تتغير** (route groups لا تؤثر على المسار)، لذلك `middleware.ts` يبقى كما هو.

```
app/
  layout.tsx                 ← html/body/providers فقط (بدون Header/Footer)
  (site)/layout.tsx          ← SiteHeader + Footer
    page.tsx, about, contact, categories, halls, payment-*, pending, unauthorized
    (protected)/             ← events, profile, create, user   (من (auth) الحالي)
  (dashboard)/               ← admin, host   (كل منهما layout يستخدم DashboardShell)
  (authentication)/layout.tsx← AuthShell بملء الشاشة، بلا هيدر ولا سايدبار ولا فوتر
    auth/login, auth/signup/*, auth/admin/login, auth/reset-password, auth/new-password
```
- احذف منطق `hiddeHeaderPaths` من `Header.tsx` و `ClientHeader.tsx` (ولم تعد هناك حاجة لـ ClientHeader).
- `not-found.tsx` و `error.tsx` و `global-error.tsx` تبقى في الجذر بتصميم مستقل.
- **قرار مطلوب مني قبل التنفيذ:** هل يجب أن يُحوَّل الزائر غير المسجَّل إلى `/auth/login` عند أول دخول للموقع (بوابة Auth)، أم تبقى الصفحة الرئيسية عامة (أفضل لـ SEO) مع CTA واضح؟ نفّذها كخيار `NEXT_PUBLIC_AUTH_GATE=true|false` في الـ middleware، والافتراضي `false`.

### المرحلة 4: صفحات الـ Auth (تصميم احترافي مستقل)
**AuthShell** (`components/auth/AuthShell.tsx`): تخطيط split-screen.
- **لوحة الهوية** (50% على desktop، مخفية على الموبايل ويحل محلها شريط علوي صغير بالشعار): خلفية `brand-gradient` مع صورة `public/bg-login.png` بتراكب، والشعار، وعنوان قيمي، و 3 نقاط مزايا بأيقونات، وأرقام (عدد الأحداث/الطلاب) أو اقتباس من `constants/testimoials.ts`، وحركة دخول خفيفة.
- **لوحة النموذج:** خلفية `bg-background`، والنموذج بعرض أقصى `max-w-md`، وفي الزاوية العلوية: زر "العودة للرئيسية" و ThemeToggle و LanguageSwitcher.
- الانتقال بين login و signup بحركة `AnimatePresence` ناعمة.

**كل صفحة:**
- **login:** حقول بـ label وأيقونة leading، و `PasswordInput`، ورابط "نسيت كلمة المرور" بمحاذاة end، وزر أساسي بعرض كامل مع **spinner داخل الزر** (احذف استبدال الصفحة بـ `<Loading/>`)، وأصلح الرابط إلى `/auth/signup/user`، ورسالة خطأ inline فوق النموذج (Alert) إضافة للتوست.
- **signup/user و signup/host:** اختيار نوع الحساب عبر `ToggleGroup` (طالب / جهة مستضيفة) أعلى الصفحة يربط بين المسارين. نموذج المضيف يكون **Stepper من خطوتين أو ثلاث** (بيانات الجهة، ثم الحساب، ثم النبذة) مع `Progress`، والـ Select بعرض كامل، و textarea بعداد أحرف.
- **admin/login:** نفس الـ Shell بنسخة "Admin Console" أغمق وشارة `ShieldCheck`، بلا روابط تسجيل.
- **reset-password و new-password:** خطوة واحدة واضحة، وحالة نجاح بأيقونة متحركة. (لا تضف OTP إلا إذا كان الـ API يدعمه فعلًا.)
- **signup/thank-you و pending:** حالة نجاح/انتظار مع رسم توضيحي (SVG بسيط) و CTA.
- الحقول: `h-11`، و `rounded-lg`، وتباين placeholder لا يقل عن 4.5:1، و `autoComplete` صحيح (`email`, `current-password`, `new-password`)، وتركيز تلقائي على أول حقل.

### المرحلة 5: الهيدر العام (SiteHeader)
- **صف واحد** sticky بارتفاع `--header-h` (64px). يكون **شفافًا فوق الـ Hero** ثم يتحول إلى زجاجي (`bg-background/80 backdrop-blur` + `border-b` + ظل خفيف) بعد التمرير، مع تصغير الارتفاع قليلًا (framer-motion `useScroll`).
- احذف الشريط البنفسجي العلوي. إن احتجت رسالة ترويجية فاجعلها **Announcement bar** اختياريًا قابلًا للإغلاق (يُحفظ في localStorage).
- **من اليمين لليسار (RTL):** الشعار ثم `NavigationMenu` (الرئيسية، الأحداث، التصنيفات بقائمة منسدلة غنية تعرض التصنيفات بأيقونات ووصف، القاعات، من نحن، تواصل) مع مؤشر نشط متحرك (`layoutId`). وفي الطرف الآخر: زر بحث يفتح `SearchCommand` (⌘K / Ctrl+K، يبحث في الأحداث عبر API البحث الموجود)، و ThemeToggle، و LanguageSwitcher، ثم:
  - غير مسجّل: "تسجيل الدخول" (ghost) و "إنشاء حساب" (primary).
  - مسجّل: `UserMenu` (Avatar + الاسم والدور، وروابط: لوحة التحكم حسب الدور مع ترجمة الدور، الملف الشخصي، تذاكري، تسجيل الخروج).
- قبل `mounted` اعرض **Skeleton** بحجم الأزرار بدل `null` لمنع القفز.
- **الموبايل:** الشعار + بحث + زر قائمة يفتح `Sheet` من جهة start، فيه الروابط مع أيقونات، و Accordion للتصنيفات، والإعدادات (theme/lang)، وأزرار الحساب في الأسفل.
- إمكانية الوصول: رابط "تخطَّ إلى المحتوى"، و `aria-current="page"`، وتنقل كامل بلوحة المفاتيح.

### المرحلة 6: لوحة التحكم (DashboardShell: Header + Sidebar)
- **Sidebar** باستخدام مكون `sidebar` من shadcn:
  - مكون واحد `AppSidebar` يأخذ عناصره من `constants/navItems.ts` حسب الدور (admin/host). احذف `AdminSidebar` و `HostSidebar` و `DashboardSidebar` المكررة بعد النقل.
  - وضع collapsible إلى أيقونات مع Tooltip، ومجموعات بعناوين، وشارة عدد (إن وُجدت بيانات)، وحالة نشطة واضحة، وتذييل فيه بطاقة المستخدم و UserMenu.
  - على الموبايل يصبح Sheet، وتُحفظ حالة الطي في cookie (يدعمها مكون shadcn).
  - `side` يتبع `dir` (يمين في العربية).
- **DashboardHeader** (sticky, `backdrop-blur`, `border-b`):
  - start: `SidebarTrigger`، ثم Breadcrumbs مولّدة من المسار ومترجمة.
  - end: `SearchCommand` (تنقّل سريع بين صفحات اللوحة + أفعال مثل "إنشاء حدث")، و ThemeToggle، و LanguageSwitcher، والإشعارات (**احذف النقطة الحمراء الوهمية**، واعرض Popover فقط إن وُجد مصدر بيانات وإلا أخفِ الزر)، ثم `UserMenu`.
  - احذف `app/(auth)/host/dashboard/Header.tsx` المكرر.
- محتوى الصفحات: `PageHeader` موحّد، وخلفية `bg-muted/40`، وبطاقات بـ `rounded-xl border bg-card shadow-xs`.
- **لا Footer** داخل اللوحة.

### المرحلة 7: Skeleton في كامل الموقع
**المبدأ:** الـ Skeleton يطابق شكل المحتوى النهائي وأبعاده (CLS أقل من 0.1). السبينر يبقى **فقط داخل الأزرار** وللأفعال اللحظية.

1. **حسّن `components/ui/skeleton.tsx`:** أضف shimmer بتدرج يتحرك عبر `@keyframes` في `globals.css` (يتوقف مع reduced-motion)، ولونه من `--muted`، ويعمل في dark. أضف `aria-busy` و `role="status"` مع نص مخفي "جارِ التحميل".
2. **مكتبة Skeletons** في `components/skeletons/`:
   `EventCardSkeleton`، `EventGridSkeleton`، `CategoryCardSkeleton`، `HallCardSkeleton`، `EventDetailsSkeleton`، `TableSkeleton` (عدد أعمدة وصفوف كمعاملات)، `StatCardsSkeleton`، `ChartSkeleton`، `ProfileSkeleton`، `FormSkeleton`، `PageHeaderSkeleton`، `TicketSkeleton`، `InvoiceSkeleton`، `HeaderActionsSkeleton`.
3. **`loading.tsx` لكل segment:** الجذر (site)، events، `events/[eventId]`، categories، halls، profile، `user/events`، `user/events/[eventId]`، invoice، create، وكل صفحات admin/* و host/*. وفي `(dashboard)` يبقى الـ Shell ظاهرًا ويتحمّل المحتوى فقط.
4. **React Query:** `isPending` يعرض الـ Skeleton، و `isFetching` (إعادة جلب) يعرض مؤشرًا خفيفًا فقط مع `placeholderData: keepPreviousData` في الجداول والقوائم المقسّمة صفحات.
5. **استبدل كل الاستخدامات الثلاثين** لـ `<Loading/>` و `animate-spin` الكاملة الصفحة. للحصول على القائمة: `grep -rl "<Loading\|animate-spin" app components`. ثم احذف `components/ui/Loading.tsx` أو اجعله wrapper على Skeleton.
6. الصور: placeholder بلون الـ token أو `blur` حتى تُحمّل (`next/image` مع `placeholder`).
7. أضف شريط تقدم التنقل العلوي (`@bprogress/next`) بلون `--primary`.

### المرحلة 8: إعادة تصميم الصفحات
لكل صفحة: لقطة قبل، ثم تصميم، ثم لقطة بعد (light/dark × ar/en × desktop/mobile).

- **الرئيسية:** Hero (عنوان قوي، وصف، CTA أساسي وثانوي، صورة بإطار ناعم وعناصر عائمة خفيفة)، ثم شريط أرقام (`number-ticker`)، ثم الأحداث القادمة في كاروسيل Embla، ثم التصنيفات كشبكة بطاقات بأيقونات، ثم "كيف يعمل" بثلاث خطوات، ثم آراء (marquee)، ثم CTA للمضيفين. Scroll reveal خفيف (`whileInView`، مرة واحدة).
- **الأحداث (قائمة):** شريط بحث + فلاتر (Popover على desktop و Drawer/vaul على الموبايل)، وتبديل Grid/List (ToggleGroup)، وحالة في الـ URL (nuqs)، و `EmptyState`، وترقيم صفحات أنيق.
- **EventCard:** صورة بنسبة 16:9، وشارة التصنيف، وتاريخ بارز (كتلة يوم/شهر)، والمكان، والسعة المتبقية كـ Progress، والسعر أو "مجاني"، و hover: رفع خفيف + ظل.
- **تفاصيل الحدث:** Hero بالصورة مع overlay، وعمود محتوى (Tabs: التفاصيل، المكان، المضيف)، و**بطاقة تسجيل sticky** (`RegistrationPanel`) فيها السعر والمقاعد والزر وقائمة الانتظار، وعلى الموبايل تصبح شريطًا سفليًا ثابتًا.
- **تذاكري / user events:** بطاقات تذكرة بتصميم "ticket stub" مع QR وحالة، والفاتورة بتصميم قابل للطباعة (`print:` styles).
- **التصنيفات والقاعات:** شبكة بطاقات موحّدة، وفلترة chips، و HoverCard لمعاينة سريعة.
- **من نحن وتواصل:** أقسام نظيفة. نموذج التواصل بنفس مكونات النموذج، و Card لمعلومات التواصل.
- **الملف الشخصي والتعديل:** رأس بغلاف + Avatar، و Tabs، ونموذج بأقسام.
- **إنشاء حدث (`create`):** Stepper (المعلومات، الموعد والمكان، التذاكر، الصورة، المراجعة) مع حفظ المسودة محليًا وتحقق لكل خطوة.
- **لوحة الأدمن:** صف KPIs (StatCard مع اتجاه ونسبة)، ثم الرسوم (`Charts.tsx`) داخل Cards بألوان `--chart-*`، ثم آخر الأحداث والمستخدمين في جداول مختصرة. الجداول: DataTable موحّد مع بحث وفلاتر وأفعال صف (DropdownMenu) و ConfirmDialog للحذف.
- **الإعدادات:** Tabs عمودية على desktop وأفقية قابلة للتمرير على الموبايل.
- **payment-success / payment-fail / unauthorized / not-found / error:** رسم توضيحي + رسالة + CTA، بتصميم موحّد.
- **الفوتر:** وحّد الهوية إلى **UniJoy** في كل مكان (احذف UniEvents و Eventick و EventsC)، وصحّح الموقع ليطابق الجامعة الحقيقية (اسألني عن العنوان قبل التغيير)، واجعل الخريطة lazy أو استبدلها بزر "افتح في الخرائط"، و 4 أعمدة مرتبة، ونموذج اشتراك، وروابط التواصل، وسطر حقوق.

### المرحلة 9: الحركة والتفاعلات الدقيقة
- المدد: 150ms (hover)، و 250ms (قوائم ونوافذ)، و 400ms (انتقال صفحات). المنحنى `ease-out-expo`.
- انتقال صفحات خفيف (fade + 8px) عبر `template.tsx` في `(site)`. لا حركات على كل عنصر.
- Dialog و Sheet و Dropdown بحركات `tw-animate-css` الافتراضية من shadcn.
- الأزرار: `active:scale-[0.98]`. البطاقات: `hover:-translate-y-0.5`.
- كل الحركات تتعطل مع `prefers-reduced-motion` (`MotionConfig reducedMotion="user"`).

### المرحلة 10: الجودة والتحقق (Definition of Done)
- [ ] `npm run typecheck` و `npm run lint` و `npm test` تنجح.
- [ ] لا توجد صفحة `/auth/*` تعرض الهيدر العام أو الفوتر أو السايدبار.
- [ ] لا يوجد أي سبينر بملء الصفحة؛ كل حالة تحميل Skeleton مطابق للشكل.
- [ ] كل الصفحات صحيحة في: ar/RTL و en/LTR و light و dark و 390px و 768px و 1440px.
- [ ] لا يوجد `space-x-` أو `ml-` أو `mr-` أو `left-` أو `right-` جديدة (اتجاهية)، تحقق بـ grep.
- [ ] لا ألوان hardcoded جديدة خارج `globals.css`.
- [ ] كل مفتاح ترجمة جديد موجود في اللغتين.
- [ ] Lighthouse: Accessibility ≥ 95، و Performance ≥ 85 للرئيسية، و CLS < 0.1.
- [ ] تباين النصوص ≥ 4.5:1، وكل عنصر تفاعلي له focus-visible، والتنقل الكامل بلوحة المفاتيح يعمل في الهيدر والقوائم والنوافذ.
- [ ] لقطات "after" محفوظة في `e2e/screenshots/after/` مع اختبار Playwright بصري (`toHaveScreenshot`) للصفحات الرئيسية.
- [ ] `/categories` لا يتجمد.

## طريقة العمل
1. ابدأ بالمرحلة 0، واعرض عليّ ملخص الخط الأساسي وأي مفاجآت، واسألني عن قرار "بوابة Auth" وعنوان الفوتر.
2. نفّذ المراحل بالترتيب. بعد كل مرحلة: commit، ثم لقطات، ثم ملخص قصير لما تغيّر وما بقي.
3. إذا وجدت تعارضًا بين التصميم والـ API أو منطق قائم، توقف واسألني ولا تخترع endpoints.
