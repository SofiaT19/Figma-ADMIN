import { Fragment, useEffect, useRef, useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import {
  COURSE_DATES_STORAGE_KEY,
  COURSES_STORAGE_KEY,
  formatCourseDate,
  makeCourseDateKey,
  parseCourseDateKey,
  readCreatedCourseDateKeys,
  saveCourseBooking,
} from '../lib/course-dates'
import './index.css'

export const Route = createFileRoute('/')({
  component: Home,
})

const weekdays = ['Mån', 'Tis', 'Ons', 'Tors', 'Fre', 'Lör', 'Sön']
const monthAbbreviations = ['Jan', 'Feb', 'Mar', 'Apr', 'Maj', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dec']
const calendarYear = new Date().getFullYear()
const defaultCourseDateKeys = [14, 21, 28].map((day) =>
  makeCourseDateKey(calendarYear, 10, day),
)

function getCalendarDays(monthIndex, { fillPreviousMonth = false, fillNextMonth = false } = {}) {
  const firstWeekday = (new Date(calendarYear, monthIndex, 1).getDay() + 6) % 7
  const daysInMonth = new Date(calendarYear, monthIndex + 1, 0).getDate()
  const trailingDays = 42 - firstWeekday - daysInMonth
  const daysInPreviousMonth = new Date(calendarYear, monthIndex, 0).getDate()

  return [
    ...Array.from({ length: firstWeekday }, (_, index) =>
      fillPreviousMonth
        ? {
            day: daysInPreviousMonth - firstWeekday + index + 1,
            monthIndex: monthIndex - 1,
            isAdjacentMonth: true,
          }
        : null,
    ),
    ...Array.from({ length: daysInMonth }, (_, index) => ({
      day: index + 1,
      monthIndex,
      isAdjacentMonth: false,
    })),
    ...Array.from({ length: trailingDays }, (_, index) =>
      fillNextMonth
        ? { day: index + 1, monthIndex: monthIndex + 1, isAdjacentMonth: true }
        : null,
    ),
  ]
}

const novemberDays = getCalendarDays(10, { fillPreviousMonth: true, fillNextMonth: true })
const decemberDays = getCalendarDays(11, { fillPreviousMonth: true, fillNextMonth: true })

const courseDetails = [
  ['Plats', 'Ljusrum fotostudio på Södermalm i Stockholm och utomhus i närheten.'],
  ['Ingår', 'Handledning, övningsmaterial och fika. Lunch ingår inte.'],
  ['Tid', 'Kl. 10–15.'],
  ['Gruppstorlek', 'Högst 10 deltagare.'],
  ['Pris', '1 200 kr inklusive moms.'],
  [
    'Ta med',
    <>
      Egen kamera där det går att ställa in bländare, slutartid och ISO, laddat
      batteri och minneskort.
      <br />
      Mobilkamera räcker inte. Extra objektiv och stativ behövs inte.
    </>,
  ],
]

const inspirationImages = [
  {
    src: '/Figma-ADMIN/assets/workshop-forest-light.png',
    alt: 'Solstrålar mellan träd i skogen',
  },
  {
    src: '/Figma-ADMIN/assets/workshop-forest-golden.png',
    alt: 'Solbelysta grenar över skogen',
  },
  {
    src: '/Figma-ADMIN/assets/workshop-forest-dark.png',
    alt: 'Mörk skog med ett mjukt ljus',
  },
  {
    src: '/Figma-ADMIN/assets/workshop-mist.png',
    alt: 'Dimma över en grön skog',
  },
]

function Home() {
  const [step, setStep] = useState('landing')
  const [selectedDate, setSelectedDate] = useState(null)
  const [createdCourseDateKeys, setCreatedCourseDateKeys] = useState(
    readCreatedCourseDateKeys,
  )
  const [bookingSubmitError, setBookingSubmitError] = useState('')
  const availableCourseDateKeys = [
    ...new Set([...defaultCourseDateKeys, ...createdCourseDateKeys]),
  ].filter((dateKey) => parseCourseDateKey(dateKey)?.year === calendarYear)
  const availableCourseDates = availableCourseDateKeys
    .map(parseCourseDateKey)
    .filter(Boolean)

  useEffect(() => {
    document
      .querySelector(`[data-flow-step="${step}"] h1`)
      ?.focus({ preventScroll: true })
  }, [step])

  useEffect(() => {
    function updateCreatedCourseDates(event) {
      if (
        event.key === null ||
        event.key === COURSE_DATES_STORAGE_KEY ||
        event.key === COURSES_STORAGE_KEY
      ) {
        setCreatedCourseDateKeys(readCreatedCourseDateKeys())
      }
    }

    window.addEventListener('storage', updateCreatedCourseDates)
    return () => window.removeEventListener('storage', updateCreatedCourseDates)
  }, [])

  function showBooking(date) {
    setSelectedDate(date)
    setStep('booking')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function goTo(nextStep) {
    setStep(nextStep)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function submitBooking(event) {
    event.preventDefault()
    if (!selectedDate) {
      setBookingSubmitError('Välj ett kursdatum innan du bokar.')
      return
    }

    const formData = new FormData(event.currentTarget)
    const readTextField = (field) => {
      const value = formData.get(field)
      return typeof value === 'string' ? value : ''
    }

    try {
      const dateKey = makeCourseDateKey(
        selectedDate.year,
        selectedDate.monthIndex,
        selectedDate.day,
      )
      saveCourseBooking({
        dateKey,
        name: readTextField('name'),
        email: readTextField('email'),
        address: readTextField('address'),
        phone: readTextField('phone'),
        experience: readTextField('experience'),
        allergies: readTextField('allergies'),
        notes: readTextField('notes'),
      })
      setBookingSubmitError('')
      goTo('confirmation')
    } catch (error) {
      console.error('Could not save the course booking.', error)
      setBookingSubmitError(
        'Bokningen kunde inte sparas. Kontrollera att webbläsarens lagring är tillgänglig och försök igen.',
      )
    }
  }

  return (
    <main className="course-page">
      {step === 'landing' && (
        <Landing
          availableCourseDateKeys={availableCourseDateKeys}
          onChooseDate={showBooking}
        />
      )}
      {step === 'booking' && (
        <Booking
          availableCourseDates={availableCourseDates}
          selectedDate={selectedDate}
          onChooseDate={setSelectedDate}
          onBack={() => goTo('landing')}
          onContinue={() => goTo('customer')}
        />
      )}
      {step === 'customer' && (
        <CustomerInformation
          selectedDate={selectedDate}
          error={bookingSubmitError}
          onBack={() => goTo('booking')}
          onSubmit={submitBooking}
        />
      )}
      {step === 'confirmation' && (
        <Confirmation
          selectedDate={selectedDate}
          onCancel={() => {
            setSelectedDate(null)
            goTo('landing')
          }}
        />
      )}
    </main>
  )
}

function Landing({ onChooseDate, availableCourseDateKeys }) {
  return (
    <div className="landing-screen" data-flow-step="landing">
      <header className="landing-hero">
        <div className="hero-copy">
          <p className="eyebrow">Workshop Ljusrum · Södermalm</p>
          <h1 tabIndex="-1">Ta Kontroll över din kamera</h1>
          <p className="hero-subtitle">En fotokurs för nyfikna nybörjare</p>
          <div className="hero-actions">
            <a className="button button-primary" href="#booking">
              Boka
            </a>
            <a className="button button-secondary" href="#information">
              Kursinformation
            </a>
          </div>
        </div>
        <div className="hero-media">
          <div className="hero-image-wrap">
            <img
              className="hero-image-blur"
              src="/Figma-ADMIN/assets/workshop-hero.png"
              alt=""
              aria-hidden="true"
            />
            <img
              className="hero-image"
              src="/Figma-ADMIN/assets/workshop-hero.png"
              alt="Grön skog och en liten bro över ett vattendrag"
            />
          </div>
        </div>
      </header>

      <section className="inspiration-section" aria-labelledby="intro-title">
        <div className="intro-copy">
          <p className="intro-eyebrow">Välkommen till Workshop Ljusrum</p>
          <h2 id="intro-title">Upptäck mer med din kamera</h2>
          <p className="intro-lead">
            En välkomnande workshop för vuxna nybörjare som vill komma vidare
            från autoläget. Vi varvar korta genomgångar med praktiska
            fotoövningar, både inne och ute.
          </p>
          <p>
            Du får utforska bländare, slutartid, ISO, fokus, ljus och
            komposition i lugn takt. Inga tidigare fotokunskaper behövs.
          </p>
        </div>
        <InspirationGallery />
      </section>

      <div className="landing-details">
        <CourseInformation />
        <BookingCalendar
          availableCourseDateKeys={availableCourseDateKeys}
          onChooseDate={onChooseDate}
        />
      </div>
    </div>
  )
}

function InspirationGallery() {
  const galleryRef = useRef(null)
  const dialogRef = useRef(null)
  const [isVisible, setIsVisible] = useState(false)
  const [selectedImage, setSelectedImage] = useState(null)

  useEffect(() => {
    const gallery = galleryRef.current
    if (!gallery || !('IntersectionObserver' in window)) {
      setIsVisible(true)
      return
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true)
          observer.disconnect()
        }
      },
      { threshold: 0.15 },
    )
    observer.observe(gallery)

    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const dialog = dialogRef.current
    if (selectedImage && !dialog.open) {
      dialog.showModal()
    } else if (!selectedImage && dialog.open) {
      dialog.close()
    }
  }, [selectedImage])

  return (
    <>
      <div
        ref={galleryRef}
        className={`inspiration-gallery${isVisible ? ' is-visible' : ''}`}
        role="group"
        aria-label="Inspiration från kursen"
      >
        {inspirationImages.map((image) => (
          <button
            className="gallery-image"
            key={image.src}
            type="button"
            onClick={() => setSelectedImage(image)}
            aria-label={`Visa större: ${image.alt}`}
          >
            <img src={image.src} alt={image.alt} />
          </button>
        ))}
      </div>
      <dialog
        className="image-lightbox"
        ref={dialogRef}
        aria-label={selectedImage?.alt ?? 'Förstorad bild'}
        onCancel={() => setSelectedImage(null)}
        onClose={() => setSelectedImage(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            dialogRef.current?.close()
          }
        }}
      >
        {selectedImage && (
          <div className="image-lightbox-content">
            <button
              className="image-lightbox-close"
              type="button"
              aria-label="Stäng bilden"
              onClick={() => dialogRef.current?.close()}
            >
              ×
            </button>
            <img src={selectedImage.src} alt={selectedImage.alt} />
          </div>
        )}
      </dialog>
    </>
  )
}

function CourseInformation() {
  return (
    <section className="information-section course-information" id="information">
      <p className="booking-facts-eyebrow">Praktisk information</p>
      <h2>Workshop Ljusrum</h2>
      <p className="booking-facts-intro">
        Från dagens tider till kameran och förberedelser.
      </p>
      <CourseFactList />
    </section>
  )
}

function CourseFactList() {
  return (
    <dl className="booking-facts-list">
      {courseDetails.map(([label, detail]) => (
        <div className="booking-fact" key={label}>
          <BookingFactIcon label={label} />
          <div className="booking-fact-copy">
            <dt>{label}:</dt>
            <dd>{detail}</dd>
          </div>
        </div>
      ))}
    </dl>
  )
}

function BookingCalendar({ onChooseDate, availableCourseDateKeys }) {
  const hasDecemberCourses = availableCourseDateKeys.some(
    (dateKey) => parseCourseDateKey(dateKey)?.monthIndex === 11,
  )

  return (
    <section className="calendar-section" id="booking">
      <h2>Boka din workshop</h2>
      <p className="calendar-intro">Lediga tider, välj din önskade tid</p>
      <div className="calendar" aria-label={`Workshopdatum ${calendarYear}`}>
        <div className="calendar-months">
          <CalendarMonth
            month="November"
            days={novemberDays}
            availableCourseDateKeys={availableCourseDateKeys}
            onChooseDate={onChooseDate}
            showLegend
          />
          <CalendarMonth
            month="December"
            days={decemberDays}
            availableCourseDateKeys={availableCourseDateKeys}
            notice={
              hasDecemberCourses
                ? null
                : 'Fler workshops är på gång! Nya datum publiceras här så snart de är klara.'
            }
          />
        </div>
      </div>
    </section>
  )
}

function CalendarMonth({
  month,
  days,
  onChooseDate,
  notice,
  showLegend,
  availableCourseDateKeys,
}) {
  return (
    <div className="calendar-month-column">
      <div className="calendar-month-panel" role="group" aria-label={`${month} ${calendarYear}`}>
        <div className="calendar-month">{month}</div>
        <div className="calendar-weekdays" aria-hidden="true">
          {weekdays.map((day) => (
            <span key={day}>{day}</span>
          ))}
        </div>
        <div className="calendar-days">
          {days.map((date, index) => {
            if (date === null) {
              return <span className="calendar-day is-empty" key={`empty-${index}`} aria-hidden="true" />
            }

            const monthAbbreviation = monthAbbreviations[(date.monthIndex + 12) % 12]
            if (date.isAdjacentMonth) {
              return (
                <span className="calendar-day is-outside-month" key={`${date.monthIndex}-${date.day}`} aria-hidden="true">
                  <img src="/Figma-ADMIN/assets/calendar-day.svg" alt="" />
                  <span>
                    {date.day}
                    <small>{monthAbbreviation}</small>
                  </span>
                </span>
              )
            }

            const dateKey = makeCourseDateKey(calendarYear, date.monthIndex, date.day)
            const available =
              dateKey !== null && availableCourseDateKeys.includes(dateKey)
            return available ? (
              <button
                className="calendar-day is-available"
                key={date.day}
                onClick={() =>
                  onChooseDate({
                    year: calendarYear,
                    monthIndex: date.monthIndex,
                    day: date.day,
                  })
                }
                type="button"
                aria-label={`Boka den ${formatCourseDate({
                  year: calendarYear,
                  monthIndex: date.monthIndex,
                  day: date.day,
                })}`}
              >
                <img src="/Figma-ADMIN/assets/calendar-available.svg" alt="" />
                <span>
                  {date.day}
                  <small>{month.slice(0, 3)}</small>
                </span>
              </button>
            ) : (
              <span
                className="calendar-day is-unavailable"
                key={date.day}
                tabIndex={0}
                role="img"
                aria-label={`${date.day} ${month.toLowerCase()}, ej tillgänglig`}
              >
                <img src="/Figma-ADMIN/assets/calendar-day.svg" alt="" />
                <span>
                  {date.day}
                  <small>{month.slice(0, 3)}</small>
                </span>
              </span>
            )
          })}
        </div>
      </div>
      {showLegend && <CalendarLegend />}
      {notice && <p className="calendar-month-notice">{notice}</p>}
    </div>
  )
}

function CalendarLegend() {
  return (
    <div className="calendar-legend">
      <p className="calendar-note">
        <span className="calendar-note-dot is-available" aria-hidden="true" />
        Lediga datum
      </p>
      <p className="calendar-note">
        <span className="calendar-note-dot is-unavailable" aria-hidden="true" />
        Ej tillgängliga
      </p>
    </div>
  )
}

function BookingFactIcon({ label }) {
  const icons = {
    Plats: (
      <>
        <path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z" />
        <circle cx="12" cy="10" r="2.25" />
      </>
    ),
    Tid: (
      <>
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 7v5l3.5 2" />
      </>
    ),
    'Ta med': (
      <>
        <path d="M4 8h3l1.5-2h7L17 8h3v11H4z" />
        <circle cx="12" cy="13.5" r="3.5" />
      </>
    ),
    'Ingår': (
      <>
        <circle cx="12" cy="12" r="8.5" />
        <path d="m8 12 2.5 2.5L16 9" />
      </>
    ),
    Pris: (
      <>
        <path d="M20 13 13 20 4 11V4h7z" />
        <circle cx="8" cy="8" r="1" />
      </>
    ),
    Gruppstorlek: (
      <>
        <circle cx="9" cy="8" r="3" />
        <circle cx="17" cy="9" r="2.25" />
        <path d="M3.5 19c.4-3.1 2.2-4.8 5.5-4.8s5.1 1.7 5.5 4.8M15 14.5c2.8-.2 4.4 1.2 4.8 3.8" />
      </>
    ),
  }

  return (
    <span className="booking-fact-icon" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" focusable="false">
        {icons[label]}
      </svg>
    </span>
  )
}

function Booking({
  selectedDate,
  availableCourseDates,
  onChooseDate,
  onContinue,
  onBack,
}) {
  const [hoveredDate, setHoveredDate] = useState(null)
  const orderedDates = [...availableCourseDates].sort(
    (first, second) =>
      new Date(first.year, first.monthIndex, first.day) -
      new Date(second.year, second.monthIndex, second.day),
  )
  const selectedDateKey = makeCourseDateKey(
    selectedDate.year,
    selectedDate.monthIndex,
    selectedDate.day,
  )

  return (
    <div className="flow-screen booking-screen" data-flow-step="booking">
      <section className="date-selection" aria-labelledby="date-title">
        <p className="booking-step">Bokning <span aria-hidden="true">/</span> Steg 1 av 3</p>
        <h1 id="date-title" tabIndex="-1">Välj din kursdag</h1>
        <p className="selected-date" aria-live="polite">
          <span>Valt datum</span>
          <strong>{formatCourseDate(selectedDate)}</strong>
        </p>
        <p className="section-hint">Välj ett annat datum om du vill byta kursdag</p>
        <div
          className="date-options"
          role="group"
          aria-label="Välj kursdatum"
          onMouseLeave={() => setHoveredDate(null)}
        >
          {orderedDates.map((date) => {
            const dateKey = makeCourseDateKey(date.year, date.monthIndex, date.day)
            const weekday = formatCourseDate(date, { weekday: 'short' })

            return (
              <button
                className={`date-option${selectedDateKey === dateKey ? ' is-selected is-active' : ''}${hoveredDate === dateKey && selectedDateKey !== dateKey ? ' is-hovered' : ''}`}
                key={dateKey}
                onClick={() => {
                  setHoveredDate(null)
                  onChooseDate(date)
                }}
                onMouseEnter={() => setHoveredDate(dateKey)}
                type="button"
                aria-pressed={selectedDateKey === dateKey}
                aria-label={`${weekday}, ${formatCourseDate(date)}`}
              >
                <span className="date-option-weekday">{weekday}</span>
                <span className="date-option-number">{date.day}</span>
                <span className="date-option-month">
                  {monthAbbreviations[date.monthIndex]}
                </span>
              </button>
            )
          })}
        </div>
      </section>

      <section className="booking-facts" aria-labelledby="facts-title">
        <p className="booking-facts-eyebrow">Praktisk information</p>
        <h2 id="facts-title">Bra att veta inför kursstart</h2>
        <p className="booking-facts-intro">
          Från dagens tider till kameran och förberedelser.
        </p>
        <CourseFactList />
      </section>

      <div className="booking-actions">
        <button className="button button-secondary" onClick={onBack} type="button">
          Tillbaka till föregående sida
        </button>
        <button className="button button-primary" onClick={onContinue} type="button">
          Gå vidare, Bekräfta bokning
        </button>
      </div>
    </div>
  )
}

function CustomerInformation({ selectedDate, error, onBack, onSubmit }) {
  return (
    <div className="flow-screen customer-screen" data-flow-step="customer">
      <header className="customer-heading">
        <div className="customer-heading-copy">
          <p className="booking-step">Bokning <span aria-hidden="true">/</span> Steg 2 av 3</p>
          <h1 tabIndex="-1">Vi behöver veta mer om dig</h1>
          <p>Vänligen fyll i vårt formulär</p>
        </div>
        <div className="customer-date">
          <span>Kursdag</span>
          <strong>{formatCourseDate(selectedDate)}</strong>
        </div>
      </header>
      <div className="customer-intro">
        <p>Vi kommer att bjuda på fika, har du allergier vänligen meddela oss.</p>
        <p>Dubbelkolla och se till att alla dina uppgifter stämmer.</p>
        <p className="required-note">
          <span aria-hidden="true">*</span> Obligatoriskt. Övriga fält är frivilliga.
        </p>
      </div>
      <form className="customer-form" onSubmit={onSubmit}>
        <div className="form-grid">
          <FormField
            icon="person"
            label="Ditt namn"
            name="name"
            autoComplete="name"
            required
          />
          <FormField
            icon="email"
            label="E-Postadress"
            name="email"
            type="email"
            autoComplete="email"
            required
          />
          <FormField
            icon="home"
            label="Bostad"
            name="address"
            autoComplete="street-address"
            required
          />
          <FormField
            icon="phone"
            label="Telefon nr"
            name="phone"
            type="tel"
            autoComplete="tel"
            required
          />
          <FormField icon="camera" label="Förkunskaper" name="experience" />
          <FormField icon="allergy" label="Allergier" name="allergies" required />
          <label className="form-field form-field-wide">
            <span className="form-field-label">
              <FieldIllustration type="idea" />
              <span>Vad vill du meddela oss?</span>
            </span>
            <textarea name="notes" rows="5" />
          </label>
        </div>
        {error && (
          <p className="booking-submit-error" role="alert">
            {error}
          </p>
        )}
        <div className="form-actions">
          <button className="button button-muted" onClick={onBack} type="button">
            Tillbaka till datum
          </button>
          <button className="button button-primary" type="submit">
            Bekräfta din bokning
          </button>
        </div>
      </form>
    </div>
  )
}

function FormField({
  icon,
  label,
  name,
  type = 'text',
  autoComplete,
  required = false,
}) {
  return (
    <label className="form-field">
      <span className="form-field-label">
        <FieldIllustration type={icon} />
        <span>
          {label}
          {required && (
            <span className="required-indicator" aria-hidden="true">
              {' '}*
            </span>
          )}
        </span>
      </span>
      <input
        autoComplete={autoComplete}
        name={name}
        required={required}
        type={type}
      />
    </label>
  )
}

function FieldIllustration({ type }) {
  const illustrations = {
    person: (
      <>
        <circle cx="12" cy="8" r="3.25" />
        <path d="M5.5 20c.45-4 2.65-6 6.5-6s6.05 2 6.5 6" />
        <path d="M9.5 8.5c.6.7 1.4 1 2.5 1s1.9-.3 2.5-1" />
      </>
    ),
    email: (
      <>
        <rect x="3.5" y="5.5" width="17" height="13" rx="2.2" />
        <path d="m4.5 7 7.5 6 7.5-6" />
      </>
    ),
    home: (
      <>
        <path d="m3.5 11 8.5-7 8.5 7" />
        <path d="M5.5 10v10h13V10M9.5 20v-6h5v6" />
        <path d="M17 7V5h2v3" />
      </>
    ),
    phone: (
      <>
        <rect x="7" y="3" width="10" height="18" rx="2" />
        <path d="M10 6h4M10.5 18h3" />
      </>
    ),
    camera: (
      <>
        <path d="M4 8h3l1.5-2h7L17 8h3v11H4z" />
        <circle cx="12" cy="13.5" r="3.5" />
        <circle cx="18" cy="10" r=".7" fill="currentColor" stroke="none" />
      </>
    ),
    allergy: (
      <>
        <path d="M12 4c2.8 2.4 5.2 5.1 5.2 8.4A5.2 5.2 0 0 1 6.8 12.4C6.8 9.1 9.2 6.4 12 4Z" />
        <path d="M12 6.5c-1.6 2-2.8 4-2.8 6.2M8 16.3l8-8" />
        <path className="allergy-cross" d="m15 14.5 6 6m0-6-6 6" />
      </>
    ),
    idea: (
      <>
        <path d="M8.2 14.5a6.1 6.1 0 1 1 7.6 0c-.9.7-1.3 1.5-1.3 2.5h-5c0-1-.4-1.8-1.3-2.5Z" />
        <path d="M9.5 19h5M10.2 21h3.6M12 2V.8M4.7 4.2 3.8 3.3m14.5.9.9-.9M3 10H1.8m20.4 0H21" />
      </>
    ),
  }

  return (
    <span className="field-illustration" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" focusable="false">
        {illustrations[type]}
      </svg>
    </span>
  )
}

function Confirmation({ selectedDate, onCancel }) {
  return (
    <div className="flow-screen confirmation-screen" data-flow-step="confirmation">
      <header className="confirmation-hero-layout">
        <div className="confirmation-title-copy">
          <h1 className="confirmation-congrats" tabIndex="-1">Grattis</h1>
          <p className="confirmation-ready">Nu är din bokning klar!</p>
        </div>
        <div className="confirmation-hero-media">
          <img
            className="confirmation-hero"
            src="/Figma-ADMIN/assets/booking-confirmation-hero.png"
            alt="En bro bland grönskande träd"
          />
        </div>
      </header>
      <section className="confirmation-copy">
        <h2>Fotokurs, workshop Ljusrum</h2>
        <p className="confirmation-subtitle">Ta kontroll över din kamera</p>
        <div className="confirmation-message">
          <p>
            Vi har nu tagit emot din bokning och du har en plats i vår workshop
            studio.
          </p>
          <p className="confirmation-date">
            Välkommen den {formatCourseDate(selectedDate)}
          </p>
          <p>Kom ihåg, ta med dig egen kamera.</p>
          <p>
            Var på plats kl. 10.00. Vi bjuder på enklare fika. Vill du ha lunch
            tar du med dig det själv.
          </p>
          <p className="confirmation-email">
            Bokningen visas i adminvyn i samma webbläsare. Ingen bekräftelse
            skickas via mejl automatiskt.
          </p>
          <p className="confirmation-location">
            Fotostudio Ljusrum Södermalm
            <br />
            Maria Skolgata 89
          </p>
        </div>
      </section>
      <footer className="confirmation-outro">
        <div className="confirmation-outro-content">
          <p className="confirmation-thanks">Tack för din bokning</p>
        </div>
        <img
          className="confirmation-photographer"
          src="/Figma-ADMIN/assets/booking-photographer.png"
          alt="Fotograf som håller en kamera"
        />
        <div className="confirmation-outro-actions">
          <button className="button button-muted" onClick={onCancel} type="button">
            Ångra Bokning
          </button>
        </div>
      </footer>
    </div>
  )
}
