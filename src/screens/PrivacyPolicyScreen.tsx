import { motion } from 'framer-motion';

interface PrivacyPolicyScreenProps {
  onBack: () => void;
}

export function PrivacyPolicyScreen({ onBack }: PrivacyPolicyScreenProps) {
  return (
    <div
      style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: 'var(--dn-background)',
        overflow: 'hidden',
        direction: 'rtl',
      }}
    >
      {/* Header */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 40,
          backgroundColor: 'var(--bg-glass)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          boxShadow: '0 4px 30px rgba(216,75,97,0.08)',
          flexShrink: 0,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            paddingLeft: 8,
            paddingRight: 16,
            height: 64,
            gap: 4,
          }}
        >
          <button
            onClick={onBack}
            aria-label="חזור"
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--dn-on-surface-variant)',
              padding: 8,
              borderRadius: 999,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: 24 }}>
              arrow_forward
            </span>
          </button>
          <h1
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 19,
              fontWeight: 700,
              color: 'var(--dn-primary)',
              margin: 0,
              letterSpacing: '0.04em',
              flex: 1,
              textAlign: 'center',
            }}
          >
            מדיניות פרטיות
          </h1>
          {/* Spacer to centre title */}
          <div style={{ width: 40 }} />
        </div>
      </header>

      {/* Scrollable content */}
      <div style={{ flex: 1, overflowY: 'auto', paddingBottom: 40 }}>
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          style={{ padding: '28px 20px', display: 'flex', flexDirection: 'column', gap: 28 }}
        >

          {/* Intro */}
          <section>
            <div
              style={{
                backgroundColor: 'var(--dn-surface-container-lowest)',
                borderRadius: 20,
                border: '1px solid var(--dn-outline-variant)',
                padding: '20px 18px',
                boxShadow: '0 4px 30px rgba(216,75,97,0.06)',
              }}
            >
              <p
                style={{
                  fontFamily: 'var(--font-body)',
                  fontSize: 15,
                  lineHeight: 1.75,
                  color: 'var(--dn-on-surface)',
                  margin: 0,
                }}
              >
                אנחנו ב-<strong>DateNight</strong> מכבדים את הפרטיות שלכם.
                האפליקציה נבנתה מתוך עיקרון של <strong>מינימום נתונים</strong> —
                רוב המידע נשמר אצלכם בלבד, במכשיר, ואינו נשלח לשרתים חיצוניים.
              </p>
            </div>
          </section>

          {/* What is stored */}
          <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <SectionTitle icon="storage" text="מה נשמר במכשיר שלכם?" />
            <Card>
              <BulletList items={[
                'מיקום הבית ומיקום הנוכחי (lat/lng) — לצורך הצגת מקומות קרובים בלבד.',
                'העדפות: תקציב, מצב רוח, אמצעי תחבורה, כשרות, שבת.',
                'תוכניות דייט שמורות, דלוגות ומקומות חסומים.',
                'תמונות שהוספתם לגלריה — נשמרות כ-Data URL מקומי בלבד.',
                'פרטי פרופיל: שם, שם הפרטנר, אימוג\'י, תאריך מערכת יחסים.',
                'היסטוריית דייטים שהושלמו.',
              ]} />
              <Note text="כל הנתונים הללו מאוחסנים ב-localStorage של המכשיר בלבד ואינם מועברים לאף שרת." />
            </Card>
          </section>

          {/* External services */}
          <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <SectionTitle icon="cloud_upload" text="מה נשלח לשרתים חיצוניים?" />
            <Card>
              <p style={{ fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--dn-on-surface)', margin: '0 0 12px', lineHeight: 1.65 }}>
                האפליקציה שולחת מידע מינימלי לשלושה שירותים חיצוניים בלבד:
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <ServiceRow
                  icon="auto_awesome"
                  title="Groq AI (תכנון דייטים)"
                  description="כאשר אתם מדברים עם הקונסיירז', ההודעות שלכם נשלחות ל-Groq לצורך יצירת תוכנית הדייט. לא נשמר מידע מזהה אישי."
                />
                <ServiceRow
                  icon="map"
                  title="OpenStreetMap / Overpass API"
                  description="מיקום הנוכחי שלכם (lat/lng בלבד) נשלח לשאילתת מקומות קרובים. לא נשמר שם, מזהה מכשיר, או כל פרט אחר."
                />
                <ServiceRow
                  icon="star_rate"
                  title="Foursquare Places (אופציונלי)"
                  description="אם מוגדר מפתח API, שם המקום ומיקומו נשלחים לקבלת דירוגים ותמונות. ניתן להשבית על-ידי הסרת VITE_FOURSQUARE_KEY."
                />
              </div>
            </Card>
          </section>

          {/* Data not collected */}
          <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <SectionTitle icon="block" text="מה אנחנו לא אוספים?" />
            <Card>
              <BulletList items={[
                'לא אוספים כתובת מייל, מספר טלפון, או כל פרט מזהה.',
                'לא יוצרים חשבון משתמש ולא דורשים התחברות.',
                'לא משתמשים ב-Cookies מעקב או Analytics.',
                'לא מוכרים, מעבירים, או משתפים מידע עם צדדים שלישיים.',
                'לא שומרים מידע על שרתים שלנו — אין לנו שרתים.',
              ]} />
            </Card>
          </section>

          {/* Deletion */}
          <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <SectionTitle icon="delete_forever" text="כיצד למחוק את הנתונים?" />
            <Card>
              <p style={{ fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--dn-on-surface)', margin: '0 0 10px', lineHeight: 1.65 }}>
                כל הנתונים נמצאים במכשיר שלכם בלבד:
              </p>
              <BulletList items={[
                'לניקוי היסטוריית תכניות — לחצו "נקה היסטוריה" בהגדרות הפרופיל.',
                'למחיקה מלאה — מחקו את קבצי האפליקציה / נקו את localStorage של הדפדפן.',
                'הסרת האפליקציה מהמכשיר מוחקת את כל הנתונים לחלוטין.',
              ]} />
            </Card>
          </section>

          {/* Contact */}
          <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <SectionTitle icon="mail" text="יצירת קשר" />
            <Card>
              <p style={{ fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--dn-on-surface)', margin: 0, lineHeight: 1.65 }}>
                לשאלות בנושא פרטיות, צרו קשר בדוא"ל:{' '}
                <a
                  href="mailto:support@datenight.il"
                  style={{ color: 'var(--dn-primary)', fontWeight: 600, textDecoration: 'none' }}
                >
                  support@datenight.il
                </a>
              </p>
            </Card>
          </section>

          {/* Last updated */}
          <p
            style={{
              fontFamily: 'var(--font-body)',
              fontSize: 12,
              color: 'var(--dn-on-surface-variant)',
              textAlign: 'center',
              margin: 0,
            }}
          >
            עודכן לאחרונה: מאי 2026
          </p>

        </motion.div>
      </div>
    </div>
  );
}

// ── Sub-components ─────────────────────────────────────────────────────────────

function SectionTitle({ icon, text }: { icon: string; text: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <span
        className="material-symbols-outlined"
        style={{ fontSize: 20, color: 'var(--dn-primary)' }}
      >
        {icon}
      </span>
      <h2
        style={{
          fontFamily: 'var(--font-display)',
          fontSize: 17,
          fontWeight: 700,
          color: 'var(--dn-on-surface)',
          margin: 0,
        }}
      >
        {text}
      </h2>
    </div>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        backgroundColor: 'var(--dn-surface-container-lowest)',
        borderRadius: 16,
        border: '1px solid var(--dn-outline-variant)',
        padding: '16px 18px',
        boxShadow: '0 4px 30px rgba(216,75,97,0.04)',
      }}
    >
      {children}
    </div>
  );
}

function BulletList({ items }: { items: string[] }) {
  return (
    <ul
      style={{
        margin: 0,
        padding: 0,
        listStyle: 'none',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
      }}
    >
      {items.map((item, i) => (
        <li
          key={i}
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: 10,
            fontFamily: 'var(--font-body)',
            fontSize: 14,
            color: 'var(--dn-on-surface)',
            lineHeight: 1.6,
          }}
        >
          <span
            style={{
              width: 6,
              height: 6,
              borderRadius: '50%',
              backgroundColor: 'var(--dn-primary)',
              flexShrink: 0,
              marginTop: 7,
            }}
          />
          {item}
        </li>
      ))}
    </ul>
  );
}

function Note({ text }: { text: string }) {
  return (
    <div
      style={{
        marginTop: 14,
        padding: '10px 14px',
        backgroundColor: 'rgba(142,58,77,0.08)',
        borderRadius: 10,
        borderRight: '3px solid var(--dn-primary)',
      }}
    >
      <p
        style={{
          fontFamily: 'var(--font-body)',
          fontSize: 13,
          color: 'var(--dn-on-surface)',
          margin: 0,
          lineHeight: 1.6,
        }}
      >
        {text}
      </p>
    </div>
  );
}

function ServiceRow({
  icon,
  title,
  description,
}: {
  icon: string;
  title: string;
  description: string;
}) {
  return (
    <div
      style={{
        display: 'flex',
        gap: 12,
        alignItems: 'flex-start',
        paddingBottom: 14,
        borderBottom: '1px solid var(--dn-surface-container)',
      }}
    >
      <span
        className="material-symbols-outlined"
        style={{ fontSize: 22, color: 'var(--dn-primary)', flexShrink: 0, marginTop: 1 }}
      >
        {icon}
      </span>
      <div>
        <div
          style={{
            fontFamily: 'var(--font-body)',
            fontSize: 14,
            fontWeight: 700,
            color: 'var(--dn-on-surface)',
            marginBottom: 4,
          }}
        >
          {title}
        </div>
        <div
          style={{
            fontFamily: 'var(--font-body)',
            fontSize: 13,
            color: 'var(--dn-on-surface-variant)',
            lineHeight: 1.6,
          }}
        >
          {description}
        </div>
      </div>
    </div>
  );
}
