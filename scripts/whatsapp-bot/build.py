#!/usr/bin/env python3
"""Builds /whatsapp-bot/ and /ru/whatsapp-bot/. Edit the texts here, run: python3 scripts/whatsapp-bot/build.py
Prices and terms must match pm-crm/worker/src/wa/demo.ts (DEMO price texts) and texts.ts (PRICE_B_NEW)."""
import html, json, re
from pathlib import Path

HERE = Path(__file__).parent
PUBLIC = HERE.parent.parent / 'public'
SITE = 'https://profitmedia.co.il'
PATHS = {'he': '/whatsapp-bot/', 'ru': '/ru/whatsapp-bot/'}
CSS_V = '20261231'
part = lambda name: (HERE / name).read_text()

n = lambda s: f'<span class="num">{s}</span>'
BIZ = ['tooth', 'scissors', 'carprofile', 'flowerlotus', 'pawprint', 'barbell', 'fan', 'camera', 'steeringwheel', 'graduationcap', 'pipewrench', 'scales']
FEATURE_ICONS = ['message', 'calendar', 'refresh', 'navigation', 'users', 'zap']

T = {
'he': dict(
  dir='rtl', locale='he_IL', home='/', other='ru', other_name='Русский',
  fonts='family=Assistant:wght@400;500;600;700;800',
  title='בוט וואטסאפ לעסק: עונה ללקוחות וקובע תורים 24/7 | Profit Media',
  desc='בוט וואטסאפ שעונה ללקוחות תוך שניות, קובע תורים ושולח תזכורות 24/7. הקמה 490 ₪ ואז 350 ₪ בחודש לפני מע״מ, בלי התחייבות לתקופה. אפשר לנסות עכשיו.',
  wa='היי, אפשר לנסות את הבוט?', code='קוד',
  nav=[('#loss', 'כמה זה עולה לכם היום'), ('#features', 'מה הבוט עושה'), ('#price', 'מחיר'), ('#faq', 'שאלות נפוצות')],
  nav_label='ניווט ראשי', menu='פתיחת תפריט', theme='החלפת ערכת נושא (בהיר / כהה)',
  cta='לנסות את הבוט בוואטסאפ', cta_short='לנסות את הבוט',
  eyebrow='מענה ללקוחות 24/7',
  h1='בוט וואטסאפ לעסק', h1b='עונה ללקוחות וקובע תורים',
  sub='לקוח כתב לכם בעשר בלילה? הבוט עונה תוך שניות על מחירים ושעות, קובע תור ושולח תזכורת. ואתם ממשיכים לעבוד או לישון.',
  second='למחיר',
  note='בלי הרשמה. כותבים לו כאילו אתם הלקוח ורואים איך הוא עונה.',
  chat_name='נועה', chat_sub='לקוחה חדשה', chat_label='דוגמה לשיחה: לקוחה שואלת על מחיר בלילה, בוחרת שעה והתור נקבע',
  chat=[('in', 'היי, כמה עולה ניקוי אבנית?', '22:14'), ('out', 'ניקוי אבנית עולה 400 ₪ ונמשך כ-40 דקות.\nמתי נוח לך להגיע?', '22:14'),
        ('in', 'אפשר מחר אחרי 16:00?', '22:15'), ('out', 'כן, יש תור פנוי מחר ב-17:00. לקבוע?', '22:15'), ('in', 'כן, תודה', '22:15'),
        ('card', 'התור נקבע|מחר בשעה 17:00|תזכורת וקישור לניווט יישלחו לפני התור', '22:16')],
  chat_note='הדגמה. השמות, המחירים והשעות לדוגמה.',
  loss_h='כמה עולה לכם', loss_hb='לקוח שלא קיבל תשובה?',
  loss_p='הוא לא מתלונן ולא מתקשר שוב. הוא קובע אצל מי שענה ראשון. שימו את המספרים שלכם:',
  loss_q1='כמה לקוחות בחודש לא מקבלים תשובה בזמן?', loss_q2='כמה מכניס לכם לקוח אחד בממוצע?',
  loss_month='הולך לאיבוד בחודש', loss_year='ובשנה',
  loss_cover={'1': 'לקוח אחד בחודש שלא הלך לאיבוד כבר מכסה את התשלום החודשי על הבוט.', '2': 'שני לקוחות בחודש שלא הלכו לאיבוד כבר מכסים את התשלום החודשי על הבוט.', 'n': '{n} לקוחות בחודש שלא הלכו לאיבוד כבר מכסים את התשלום החודשי על הבוט.'},
  loss_note='החישוב לפי המספרים שלכם: לקוחות כפול הכנסה מלקוח. התשלום החודשי הוא 350 ₪ לפני מע״מ. זו לא הבטחה לתוצאה.',
  feat_h='מה הבוט עושה', feat_hb='בשבילכם',
  feats=[('עונה תוך שניות', 'מחירים, שעות פתיחה, כתובת וחניה. גם בלילה, בשישי ובשבת.'),
         ('קובע תור', 'הלקוח רואה את השעות הפנויות ובוחר. התור נכנס מיד ליומן.'),
         ('מזיז ומבטל', 'הלקוח משנה את המועד לבד והשעה מתפנה ללקוח אחר.'),
         ('שולח תזכורת', 'לפני התור הלקוח מקבל תזכורת עם קישור לניווט ומאשר הגעה.'),
         ('שומר את כל הלקוחות', 'לכל לקוח יש כרטיס עם השיחה, התור והפרטים, במקום אחד.'),
         ('מעביר אליכם', 'שאלה שדורשת בן אדם עוברת אליכם ואתם מקבלים התראה.')],
  vid_h='רואים את זה', vid_hb='ב-38 שניות',
  vid_p='מה קורה כשלקוח כותב בזמן שאתם עסוקים: שאלה, תשובה, תור, תזכורת ושינוי מועד.',
  vid_points=['עובד בוואטסאפ. הלקוחות לא מורידים שום אפליקציה', 'עונה לפי השירותים, המחירים והשעות שלכם', 'עונה בעברית וברוסית'],
  vid_label='סרטון: כך עובד בוט הוואטסאפ',
  biz_h='מתאים לכל עסק', biz_hb='שעובד עם תורים',
  biz=['מרפאת שיניים', 'מספרה', 'מוסך', 'קוסמטיקה', 'וטרינר', 'מאמן כושר', 'טכנאי מזגנים', 'צלם', 'מורה נהיגה', 'מורה פרטי', 'אינסטלטור', 'עורך דין'],
  price_h='כמה עולה בוט וואטסאפ?', price_hb='490 ₪ הקמה, 350 ₪ בחודש',
  price_p='תנאי השקה ל-10 הלקוחות הראשונים. המחירים לפני מע״מ.',
  price_setup='הקמה, תשלום אחד', price_month='בחודש',
  price_list=['עד 300 שיחות בחודש', 'בלי תשלום נוסף על וואטסאפ או על הבינה המלאכותית', 'יומן, תזכורות וכרטיסי לקוחות', 'אנחנו מכינים את הבוט עם השירותים, השעות והמחירים שלכם', 'בלי התחייבות לתקופה'],
  cmp_h='מה זה לעומת מזכירה?',
  cmp_cols=['', 'הבוט', 'מזכירה במשרה חלקית'],
  cmp=[('עלות בחודש', '350 ₪ + מע״מ', '5,000 ₪ (לדוגמה: 100 שעות לפי 50 ₪)'), ('מתי עונים', '24 שעות, 7 ימים', 'בשעות העבודה'), ('כמה שיחות במקביל', 'כמה שיחות יחד', 'אחת בכל פעם'), ('שאלות מורכבות', 'מעביר אליכם', 'עונה בעצמה')],
  article=('/blog/kama-ole-bot-whatsapp/', 'כמה עולים בוטים אחרים ומה לשאול לפני שבוחרים'),
  cmp_note='יש לכם מזכירה? היא תתפנה ללקוחות שעומדים מולה.',
  how_h='איך מתחילים', how_hb='תוך 3–7 ימי עבודה',
  how=[('מנסים', 'כותבים לבוט עכשיו בוואטסאפ כאילו אתם לקוח שלכם.'), ('שיחה של 10 דקות עם לב', 'עוברים על השירותים, השעות והמחירים שלכם.'), ('הבוט עונה ללקוחות', 'אנחנו מחברים ומכינים הכול. אתם רואים כל שיחה וכל תור.')],
  faq_h='שאלות נפוצות',
  faq=[('כמה עולה בוט וואטסאפ לעסק?', 'ב-Profit Media ההקמה עולה 490 ₪ ואחר כך 350 ₪ בחודש, לפני מע״מ. אלה תנאי השקה ל-10 הלקוחות הראשונים. המחיר כולל עד 300 שיחות בחודש, יומן, תזכורות וכרטיסי לקוחות, בלי תשלום נוסף על וואטסאפ או על הבינה המלאכותית.'),
       ('הבוט באמת קובע תורים או רק עונה?', 'הוא קובע. הלקוח רואה שעות פנויות, בוחר והתור נכנס ליומן. הוא יכול גם לשנות מועד או לבטל לבד, בלי להתקשר אליכם.'),
       ('מה קורה כשהבוט לא יודע לענות?', 'השיחה עוברת אליכם ואתם מקבלים התראה. הבוט עונה לפי השירותים, המחירים והשעות שנתתם לו.'),
       ('יש לי כבר יומן או CRM. צריך להחליף?', 'לא. אפשר להשתמש ביומן שלנו רק לפניות מהוואטסאפ או שהבוט יאסוף את הפרטים ויעביר אליכם או ישלח קישור לדף ההזמנות שלכם. חיבור ישיר למערכת קיימת אפשרי רק אחרי בדיקה ובתמחור נפרד.'),
       ('כמה זמן לוקחת ההקמה?', '3–7 ימי עבודה. אנחנו מכינים את הבוט, אתם נותנים את רשימת השירותים, השעות והמחירים.'),
       ('יש התחייבות?', 'אין התחייבות לתקופה. אפשר להפסיק בהודעה מראש, כפי שכתוב בהסכם.'),
       ('הלקוח יודע שהוא מדבר עם בוט?', 'אם הלקוח שואל, הבוט עונה ביושר שזו מערכת אוטומטית ומציע להעביר אותו לבן אדם.')],
  end_h='כתבו לבוט', end_hb='כאילו אתם הלקוח',
  end_p='שאלו כמה זה עולה, קבעו תור והזיזו אותו. זה לוקח כשתי דקות.',
  end_num='או לשלוח הודעה למספר', end_call='מעדיפים לדבר? לקביעת שיחה עם לב', call_href='/book/',
  foot=[('/', 'לאתר'), ('/blog/', 'בלוג'), ('/about/', 'מי אנחנו'), ('/prat/', 'מדיניות הפרטיות'), ('/hatzara/', 'הצהרת נגישות')], foot_label='קישורים',
  service='בוט וואטסאפ לעסקים', crumb='בוט וואטסאפ לעסק',
),
'ru': dict(
  dir='ltr', locale='ru_RU', home='/ru/', other='he', other_name='עברית',
  fonts='family=Source+Sans+3:wght@400;500;600;700;800&family=Assistant:wght@400;500;600;700;800',
  title='WhatsApp-бот для бизнеса в Израиле: отвечает и записывает 24/7 | Profit Media',
  desc='WhatsApp-бот отвечает клиентам за секунды, записывает на приём и напоминает 24/7. Установка 490 ₪, затем 350 ₪ в месяц без НДС, без обязательства на срок. Можно попробовать сейчас.',
  wa='Здравствуйте, можно попробовать бота?', code='код',
  nav=[('#loss', 'Сколько вы теряете'), ('#features', 'Что умеет бот'), ('#price', 'Цена'), ('#faq', 'Вопросы')],
  nav_label='Главное меню', menu='Открыть меню', theme='Сменить тему (светлая / тёмная)',
  cta='Попробовать бота в WhatsApp', cta_short='Попробовать бота',
  eyebrow='Ответы клиентам 24/7',
  h1='WhatsApp-бот для бизнеса', h1b='отвечает клиентам и записывает',
  sub='Клиент написал в десять вечера? Бот за секунды ответит про цены и часы работы, запишет и напомнит о визите. А вы работаете или спите.',
  second='Узнать цену',
  note='Без регистрации. Пишите ему как клиент и смотрите, как он отвечает.',
  chat_name='Анна', chat_sub='Новая клиентка', chat_label='Пример переписки: клиентка ночью спрашивает цену, выбирает время и получает запись',
  chat=[('in', 'Здравствуйте, сколько стоит чистка зубов?', '22:14'), ('out', 'Чистка стоит 400 ₪ и занимает около 40 минут.\nКогда вам удобно прийти?', '22:14'),
        ('in', 'Можно завтра после 16:00?', '22:15'), ('out', 'Да, завтра свободно в 17:00. Записать вас?', '22:15'), ('in', 'Да, спасибо', '22:15'),
        ('card', 'Вы записаны|Завтра в 17:00|Перед визитом пришлём напоминание и маршрут', '22:16')],
  chat_note='Пример. Имена, цены и время условные.',
  loss_h='Сколько вам стоит', loss_hb='клиент без ответа?',
  loss_p='Он не жалуется и не перезванивает. Он записывается к тому, кто ответил первым. Подставьте свои числа:',
  loss_q1='Сколько клиентов в месяц не дожидаются ответа?', loss_q2='Сколько в среднем приносит один клиент?',
  loss_month='теряется в месяц', loss_year='а за год',
  loss_cover={'1': 'Один сохранённый клиент в месяц уже покрывает ежемесячную оплату бота.', '2': 'Два сохранённых клиента в месяц уже покрывают ежемесячную оплату бота.', 'n': 'Ежемесячную оплату бота покрывают сохранённые клиенты: {n} в месяц.'},
  loss_note='Расчёт по вашим числам: клиенты умножены на доход с клиента. Ежемесячная оплата 350 ₪ без НДС. Это не обещание результата.',
  feat_h='Что бот делает', feat_hb='вместо вас',
  feats=[('Отвечает за секунды', 'Цены, часы работы, адрес и парковка. В том числе ночью, в пятницу и субботу.'),
         ('Записывает', 'Клиент видит свободные часы и выбирает. Запись сразу попадает в календарь.'),
         ('Переносит и отменяет', 'Клиент сам меняет время, а освободившийся час достаётся другому.'),
         ('Напоминает', 'Перед визитом клиент получает напоминание с маршрутом и подтверждает приход.'),
         ('Хранит клиентов', 'У каждого клиента есть карточка с перепиской, записью и данными.'),
         ('Передаёт вам', 'Вопрос, где нужен человек, переходит к вам, и вы получаете уведомление.')],
  vid_h='Как это выглядит', vid_hb='за 38 секунд',
  vid_p='Что происходит, когда клиент пишет, а вы заняты: вопрос, ответ, запись, напоминание и перенос. Видео на иврите.',
  vid_points=['Работает в WhatsApp, клиентам не нужно ничего скачивать', 'Отвечает по вашим услугам, ценам и часам', 'Отвечает на иврите и на русском'],
  vid_label='Видео: как работает WhatsApp-бот',
  biz_h='Подходит всем,', biz_hb='кто работает по записи',
  biz=['Стоматология', 'Парикмахерская', 'Гараж', 'Косметология', 'Ветеринар', 'Фитнес-тренер', 'Мастер по кондиционерам', 'Фотограф', 'Инструктор по вождению', 'Репетитор', 'Сантехник', 'Адвокат'],
  price_h='Сколько стоит WhatsApp-бот?', price_hb='490 ₪ установка, 350 ₪ в месяц',
  price_p='Условия запуска для первых 10 клиентов. Цены без НДС.',
  price_setup='установка, один раз', price_month='в месяц',
  price_list=['До 300 диалогов в месяц', 'Без доплат за WhatsApp и искусственный интеллект', 'Календарь, напоминания и карточки клиентов', 'Мы готовим бота с вашими услугами, часами и ценами', 'Без обязательства на срок'],
  cmp_h='А если сравнить с секретарём?',
  cmp_cols=['', 'Бот', 'Секретарь на полставки'],
  cmp=[('Стоимость в месяц', '350 ₪ + НДС', '5,000 ₪ (пример: 100 часов по 50 ₪)'), ('Когда отвечает', '24 часа, 7 дней', 'В рабочие часы'), ('Сколько диалогов сразу', 'Несколько одновременно', 'Один за раз'), ('Сложные вопросы', 'Передаёт вам', 'Отвечает сам')],
  article=('/ru/blog/skolko-stoit-whatsapp-bot/', 'Сколько стоят другие боты и что спросить перед выбором'),
  cmp_note='Секретарь уже есть? У него останется больше времени на клиентов, которые пришли.',
  how_h='Как начать', how_hb='за 3–7 рабочих дней',
  how=[('Попробуйте', 'Напишите боту в WhatsApp, как будто вы свой клиент.'), ('10 минут разговора со Львом', 'Обсудим ваши услуги, часы и цены.'), ('Бот отвечает клиентам', 'Мы всё подключаем и готовим. Вы видите каждый диалог и каждую запись.')],
  faq_h='Частые вопросы',
  faq=[('Сколько стоит WhatsApp-бот для бизнеса?', 'В Profit Media установка стоит 490 ₪, затем 350 ₪ в месяц без НДС. Это условия запуска для первых 10 клиентов. В цену входит до 300 диалогов в месяц, календарь, напоминания и карточки клиентов, без доплат за WhatsApp и искусственный интеллект.'),
       ('Бот действительно записывает или только отвечает?', 'Записывает. Клиент видит свободные часы, выбирает, и запись попадает в календарь. Он может сам перенести или отменить её, не звоня вам.'),
       ('Что если бот не знает ответа?', 'Диалог переходит к вам, и вы получаете уведомление. Бот отвечает по услугам, ценам и часам, которые вы ему дали.'),
       ('У меня уже есть календарь или CRM. Нужно менять?', 'Нет. Можно вести в нашем календаре только записи из WhatsApp, либо бот соберёт данные и передаст вам или отправит ссылку на вашу страницу записи. Прямое подключение к вашей системе возможно только после проверки и оплачивается отдельно.'),
       ('Сколько занимает подключение?', '3–7 рабочих дней. Бота готовим мы, от вас нужен список услуг, часы и цены.'),
       ('Есть ли обязательства?', 'Обязательства на срок нет. Остановить можно, предупредив заранее, как указано в договоре.'),
       ('Клиент понимает, что говорит с ботом?', 'Если он спросит, бот честно ответит, что это автоматическая система, и предложит перейти к человеку.')],
  end_h='Напишите боту', end_hb='как будто вы клиент',
  end_p='Спросите цену, запишитесь и перенесите запись. Это займёт около двух минут.',
  end_num='или отправьте сообщение на номер', end_call='Удобнее поговорить? Выбрать время со Львом', call_href='/book/?lang=ru',
  foot=[('/ru/', 'На сайт'), ('/ru/blog/', 'Блог'), ('/ru/about/', 'О нас'), ('/ru/prat/', 'Конфиденциальность'), ('/ru/hatzara/', 'Доступность')], foot_label='Ссылки',
  service='WhatsApp-бот для бизнеса', crumb='WhatsApp-бот для бизнеса',
),
}

def rich(text):
    """Keeps numbers, prices and hours in one piece in both directions."""
    return re.sub(r'(?<![\w>])(\d[\d,.:–/-]*\d|\d)( ₪)?', lambda m: n(m.group(1)) + ('\u00a0₪' if m.group(2) else ''), html.escape(text, quote=False))

ic = lambda name, cls='ic': f'<svg class="{cls}" aria-hidden="true"><use href="#i-{name}"></use></svg>'

def wa(t, cls='btn btn-profit', label=None, place=''):
    from urllib.parse import quote
    return f'<a class="{cls}" data-place="{place}" href="https://wa.me/972552546445?text={quote(t["wa"])}" target="_blank" rel="noopener">{ic("message")}<span>{label or t["cta"]}</span></a>'

def head2(a, b, p=''):
    return f'<div class="sec-header reveal"><h2 class="h2-title">{rich(a)} <span class="h2-muted">{rich(b)}</span></h2>' + (f'<p class="h2-sub">{rich(p)}</p>' if p else '') + '</div>'

def chat(t):
    out = []
    for i, (kind, text, at) in enumerate(t['chat']):
        if kind == 'card':
            a, b, c = text.split('|')
            body = f'<span class="cb-ok">{ic("check", "ic ic-sm")}</span><b>{rich(a)}</b><strong>{rich(b)}</strong><small>{rich(c)}</small>'
        else:
            body = rich(text).replace('\n', '<br>')
        out.append(f'<div class="cb cb--{kind}" style="--i:{i}">{body}<time>{n(at)}</time></div>')
    return ''.join(out)

def schema(lang, t, url):
    org = {'@id': SITE + '/#organization', '@type': 'Organization', 'name': 'Profit Media', 'url': SITE + '/', 'telephone': '+972-55-254-6445'}
    spec = lambda price, name, **k: {'@type': 'UnitPriceSpecification', 'price': price, 'priceCurrency': 'ILS', 'valueAddedTaxIncluded': False, 'name': name, **k}
    return json.dumps({'@context': 'https://schema.org', '@graph': [
        org,
        {'@type': 'Service', '@id': url + '#service', 'name': t['service'], 'serviceType': t['service'], 'description': t['desc'], 'url': url, 'provider': {'@id': org['@id']}, 'areaServed': {'@type': 'Country', 'name': 'Israel'},
         'offers': {'@type': 'Offer', 'url': url + '#price', 'priceCurrency': 'ILS', 'price': '350', 'description': t['price_p'],
                    'priceSpecification': [spec('490', t['price_setup']), spec('350', t['price_month'], unitCode='MON')]}},
        {'@type': 'VideoObject', 'name': t['vid_label'], 'description': t['vid_p'], 'thumbnailUrl': SITE + '/whatsapp-bot/secretary-poster.webp', 'contentUrl': SITE + '/whatsapp-bot/secretary.mp4', 'uploadDate': '2027-01-01T12:00:00+02:00', 'duration': 'PT38S', 'inLanguage': 'he'},
        {'@type': 'FAQPage', '@id': url + '#faq', 'inLanguage': lang, 'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}} for q, a in t['faq']]},
        {'@type': 'BreadcrumbList', 'itemListElement': [{'@type': 'ListItem', 'position': 1, 'name': 'Profit Media', 'item': SITE + t['home']}, {'@type': 'ListItem', 'position': 2, 'name': t['crumb'], 'item': url}]},
    ]}, ensure_ascii=False)

def sketch(a, b, hero=False):
    extra = ' sketch-net--hero' if hero else ''
    nodes = ' data-nodes="36"' if hero else ''
    return f'<canvas class="sketch-net sketch-net--left{extra}" data-seed="{a}"{nodes}></canvas><canvas class="sketch-net sketch-net--right{extra}" data-seed="{b}"{nodes}></canvas>'

def page(lang):
    t, url, other = T[lang], SITE + PATHS[lang], T[lang]['other']
    nav = ''.join(f'<a href="{h}">{rich(l)}</a>' for h, l in t['nav'])
    check = f'<span class="li-ic li-ic--profit" aria-hidden="true">{ic("check", "ic ic-sm")}</span>'
    li = lambda items: ''.join(f'<li>{check}<span>{rich(x)}</span></li>' for x in items)
    e = lambda s: html.escape(s, quote=True)
    alt = ''.join(f'<link rel="alternate" hreflang="{h}" href="{SITE}{PATHS[l]}">\n' for h, l in (('he', 'he'), ('ru', 'ru'), ('x-default', 'he')))
    faq = ''.join(f'<div class="faq-item{" is-open" if i == 0 else ""}"><button type="button" class="faq-trigger" aria-expanded="{"true" if i == 0 else "false"}"><span>{rich(q)}</span><span class="faq-plus" aria-hidden="true">{ic("plus", "ic ic-sm")}</span></button><div class="faq-panel"><div class="faq-panel-inner"><div class="faq-body">{rich(a)}</div></div></div></div>' for i, (q, a) in enumerate(t['faq']))
    script = part('page.js').replace('{{network}}', part('network.js')).replace('{{cover}}', json.dumps(t['loss_cover'], ensure_ascii=False)).replace('{{code}}', t['code'])
    return f'''<!DOCTYPE html>
<!-- Generated by scripts/whatsapp-bot/build.py: edit the texts there. -->
<html data-theme="dark" lang="{lang}" dir="{t['dir']}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{e(t['title'])}</title>
<meta name="description" content="{e(t['desc'])}">
<meta name="theme-color" content="#070E1D">
<link rel="canonical" href="{url}">
{alt}<meta property="og:type" content="website">
<meta property="og:locale" content="{t['locale']}">
<meta property="og:site_name" content="Profit Media">
<meta property="og:title" content="{e(t['title'])}">
<meta property="og:description" content="{e(t['desc'])}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}/assets/img/share.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.ico?v=3" sizes="48x48">
<link rel="icon" type="image/svg+xml" href="/favicon.svg?v=3">
<script>try{{var t=localStorage.getItem('pm-theme');if(t==='light'||t==='dark')document.documentElement.setAttribute('data-theme',t)}}catch(e){{}}</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?{t['fonts']}&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/redesign.css?v={CSS_V}">
<link rel="stylesheet" href="/assets/v2.css?v={CSS_V}">
{part('analytics.html').replace('{{lang}}', lang)}<script type="application/ld+json">{schema(lang, t, url)}</script>
<style>
{part('page.css')}</style>
</head>
<body class="wb">
<svg xmlns="http://www.w3.org/2000/svg" style="display:none" aria-hidden="true">
{part('sprite.svg')}</svg>

<header class="site-header"><div class="header-inner">
  <a href="{t['home']}" class="brand" aria-label="Profit Media"><img src="/assets/img/logo-dark.svg" alt="Profit Media" class="logo-for-light"><img src="/assets/img/logo-white.svg" alt="Profit Media" class="logo-for-dark"></a>
  <nav class="nav-links" aria-label="{t['nav_label']}">{nav}</nav>
  <div class="nav-actions">
    <a href="{PATHS[other]}" class="lang-link" lang="{other}">{t['other_name']}</a>
    <button type="button" id="themeToggle" class="theme-toggle" aria-label="{t['theme']}">{ic('moon', 'ic theme-icon-moon')}{ic('sun', 'ic theme-icon-sun')}</button>
    {wa(t, 'btn btn-profit wb-top', t['cta_short'], 'header')}
  </div>
</div></header>

<main id="top">
<section class="hero" id="heroSection">
  <div class="ambient-layer" aria-hidden="true"><div class="mesh-blob mesh-blob--1"></div><div class="mesh-blob mesh-blob--2"></div><div class="mesh-blob mesh-blob--3"></div>{sketch(70211, 70229, True)}</div>
  <div class="container"><div class="hero-grid">
    <div>
      <div class="eyebrow"><span class="status-dot status-dot--live" aria-hidden="true"></span><span>{rich(t['eyebrow'])}</span></div>
      <h1 class="hero-h1">{t['h1']} <span class="hero-h1-sub wb-h1b">{t['h1b']}</span></h1>
      <p class="hero-sub">{rich(t['sub'])}</p>
      <div class="btn-row">{wa(t, place='hero')}<a class="btn btn-secondary" href="#price"><span>{t['second']}</span></a></div>
      <p class="hero-next">{rich(t['note'])}</p>
    </div>
    <figure class="phone" role="img" aria-label="{e(t['chat_label'])}">
      <div class="phone-bar"><span class="phone-av" aria-hidden="true">{t['chat_name'][0]}</span><span><b>{t['chat_name']}</b><small>{t['chat_sub']}</small></span><span class="phone-time">{n('22:14')}</span></div>
      <div class="phone-body">{chat(t)}</div>
      <figcaption>{t['chat_note']}</figcaption>
    </figure>
  </div></div>
</section>

<section class="sec sec--alt" id="loss"><div class="container">
  {head2(t['loss_h'], t['loss_hb'], t['loss_p'])}
  <div class="card-shell calc reveal">
    <div class="calc-in">
      <label for="cLost"><span>{t['loss_q1']}</span><output id="cLostOut">3</output></label>
      <input type="range" class="pm-range" id="cLost" min="1" max="20" step="1" value="3">
      <label for="cWorth"><span>{t['loss_q2']}</span><output id="cWorthOut">600 ₪</output></label>
      <input type="range" class="pm-range" id="cWorth" min="50" max="3000" step="50" value="600">
    </div>
    <div class="calc-out" aria-live="polite">
      <strong id="cMonth">1,800 ₪</strong><span>{t['loss_month']}</span>
      <p>{t['loss_year']}: <b id="cYear">21,600 ₪</b></p>
      <p class="calc-cover" id="cCover">{t['loss_cover']['1']}</p>
    </div>
  </div>
  <p class="wb-note">{rich(t['loss_note'])}</p>
</div></section>

<section class="sec" id="features"><div class="container">
  {head2(t['feat_h'], t['feat_hb'])}
  <div class="feats">{''.join(f'<div class="card-shell feat reveal" style="--d:{i % 3 * 70}ms"><span class="ic-tile ic-brand" aria-hidden="true">{ic(FEATURE_ICONS[i])}</span><h3>{rich(a)}</h3><p>{rich(b)}</p></div>' for i, (a, b) in enumerate(t['feats']))}</div>
  <div class="mid-cta">{wa(t, place='features')}</div>
</div></section>

<section class="sec sec--alt" id="video"><div class="container"><div class="vid">
  <div class="reveal"><h2 class="h2-title">{t['vid_h']} <span class="h2-muted">{rich(t['vid_hb'])}</span></h2><p class="h2-sub">{t['vid_p']}</p><ul class="icon-list">{li(t['vid_points'])}</ul></div>
  <div class="vid-frame reveal"><video controls playsinline preload="none" poster="/whatsapp-bot/secretary-poster.webp" width="720" height="1280" aria-label="{e(t['vid_label'])}"><source src="/whatsapp-bot/secretary.mp4" type="video/mp4"></video></div>
</div></div></section>

<section class="sec" id="who"><div class="container">
  {head2(t['biz_h'], t['biz_hb'])}
  <ul class="biz reveal">{''.join(f'<li><svg aria-hidden="true" class="c{i % 4}"><use href="#b-{b}"></use></svg><span>{l}</span></li>' for i, (b, l) in enumerate(zip(BIZ, t['biz'])))}</ul>
</div></section>

<section class="sec sec--alt" id="price"><div class="container">
  {head2(t['price_h'], t['price_hb'], t['price_p'])}
  <div class="price-duo">
    <div class="card-shell price reveal">
      <div class="price-sums"><div><strong>{rich('490 ₪')}</strong><span>{t['price_setup']}</span></div><div><strong>{rich('350 ₪')}</strong><span>{t['price_month']}</span></div></div>
      <ul class="icon-list">{li(t['price_list'])}</ul>
      {wa(t, place='price')}
    </div>
    <div class="reveal cmp"><h3>{t['cmp_h']}</h3>
      <table><thead><tr>{''.join(f'<th scope="col">{c}</th>' if c else '<td></td>' for c in t['cmp_cols'])}</tr></thead><tbody>{''.join(f'<tr><th scope="row">{a}</th><td>{rich(b)}</td><td>{rich(c)}</td></tr>' for a, b, c in t['cmp'])}</tbody></table>
      <p class="wb-note">{t['cmp_note']}</p>
      <p class="wb-note"><a href="{t['article'][0]}">{t['article'][1]}</a></p>
    </div>
  </div>
</div></section>

<section class="sec" id="start"><div class="container">
  {head2(t['how_h'], t['how_hb'])}
  <ol class="steps">{''.join(f'<li class="reveal" style="--d:{i * 70}ms"><span class="step-n" aria-hidden="true">{i + 1}</span><h3>{rich(a)}</h3><p>{rich(b)}</p></li>' for i, (a, b) in enumerate(t['how']))}</ol>
</div></section>

<section class="sec sec--alt" id="faq"><div class="container"><div class="faq-split">
  <div class="faq-sticky reveal"><h2 class="h2-title">{t['faq_h']}</h2></div>
  <div class="faq-list reveal">{faq}</div>
</div></div></section>

<section class="has-sketch sec band-dark" id="try">
  <div class="sketch" aria-hidden="true">{sketch(51277, 66103)}</div>
  <div class="container wb-end"><h2 class="h2-title">{t['end_h']} <span class="h2-muted">{t['end_hb']}</span></h2><p class="h2-sub">{t['end_p']}</p>
    {wa(t, place='end')}
    <p class="wb-phone">{t['end_num']} {n('055-254-6445')}</p>
    <a class="wb-call" href="{t['call_href']}">{t['end_call']}</a>
  </div>
</section>
</main>

<footer class="site-footer band-dark"><div class="container lp-foot">
  <a class="brand" href="{t['home']}"><img src="/assets/img/logo-white.svg" alt="Profit Media"></a>
  <nav aria-label="{t['foot_label']}">{''.join(f'<a href="{h}">{l}</a>' for h, l in t['foot'])}<a href="{PATHS[other]}" lang="{other}">{t['other_name']}</a></nav>
</div></footer>
<script>
{script}</script>
<script defer src="/assets/js/a11y-widget.js?v=20261219"></script>
</body>
</html>
'''

for lang, path in PATHS.items():
    out = PUBLIC / path.strip('/') / 'index.html'
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(page(lang))
    print(out.relative_to(PUBLIC), out.stat().st_size)
