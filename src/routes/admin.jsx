import { Fragment, useEffect, useRef, useState } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import {
  COURSE_BOOKINGS_STORAGE_KEY,
  COURSE_DATES_STORAGE_KEY,
  COURSES_STORAGE_KEY,
  makeCourseDateKey,
  parseCourseDateKey,
  readCourseBookings,
  readCreatedCourses,
  readCreatedCourseDateKeys,
  saveCreatedCourse,
} from '../lib/course-dates'
import './admin.css'

export const Route = createFileRoute('/admin')({
  component: Admin,
  head: () => ({ meta: [{ title: 'Admin · Fotoworkshopen' }] }),
})

const calendarYear = new Date().getFullYear()

const attendeesByDate = {
  14: [
    {
      name: 'Alma Lind',
      email: 'alma.lind@example.com',
      comment: 'Hej! Jag skulle vilja ta med en vän. Finns det plats?',
      allergy: 'Nej',
      firstMessage: 'Hej! Jag skulle vilja ta med en vän. Finns det plats?',
      hasChat: false,
    },
    {
      name: 'Robin Berg',
      email: 'robin.berg@example.com',
      comment:
        'Hoppas ni såg min kommentar. Jag har allergier, vad kommer ni bjuda på för fika?',
      allergy: 'Ja',
      firstMessage:
        'Hoppas ni såg min kommentar. Jag har allergier, vad kommer ni bjuda på för fika?',
      hasChat: true,
    },
    {
      name: 'Sam Ek',
      email: 'sam.ek@example.com',
      comment: 'Kul, vilken spännande kurs.',
      allergy: 'Nej',
      firstMessage: 'Kul, vilken spännande kurs.',
      hasChat: false,
    },
  ],
  21: [
    {
      name: 'Kim Dahl',
      email: 'kim.dahl@example.com',
      comment: 'Jag tar med mig egen fika. Jag tänkte baka, får jag bjuda alla på kursen?',
      allergy: 'Ja',
      firstMessage:
        'Jag tar med mig egen fika. Jag tänkte baka, får jag bjuda alla på kursen?',
      hasChat: false,
    },
    {
      name: 'Alex Holm',
      email: 'alex.holm@example.com',
      comment:
        'Jag tar med mig egen fika. Jag tänkte baka, får jag ta med mig och bjuda alla på kursen?',
      allergy: 'Ja',
      firstMessage:
        'Jag tar med mig egen fika. Jag tänkte baka, får jag ta med mig och bjuda alla på kursen?',
      hasChat: true,
    },
  ],
  28: [
    {
      name: 'Noor Lund',
      email: 'noor.lund@example.com',
      comment: 'Nej',
      allergy: 'Nej',
      firstMessage:
        'Finns det platser kvar? Har en kompis som jag skulle vilja ta med!',
      hasChat: true,
    },
  ],
}

const allAttendees = Object.entries(attendeesByDate).flatMap(([day, people]) => {
  const dayNumber = Number(day)
  const dateKey = makeCourseDateKey(calendarYear, 10, dayNumber)
  return people.map((person, index) => ({
    ...person,
    id: `sample-${day}-${index}`,
    dateKey,
    day: dayNumber,
    month: 'November',
  }))
})

const weekdays = ['Måndag', 'Tisdag', 'Onsdag', 'Torsdag', 'Fredag', 'Lördag', 'Söndag']
const novemberDates = Array.from({ length: 28 }, (_, index) => index + 4)
const decemberDates = Array.from({ length: 28 }, (_, index) => index + 1)
const firstCalendarDate = makeCourseDateKey(calendarYear, 10, 4)
const lastCalendarDate = makeCourseDateKey(calendarYear, 11, 28)

function attendeeKey(person) {
  return person.id || person.name
}

function mapBookingToAttendee(booking) {
  const date = parseCourseDateKey(booking.dateKey)
  const month = new Intl.DateTimeFormat('sv-SE', { month: 'long' }).format(
    new Date(date.year, date.monthIndex, 1),
  )

  return {
    ...booking,
    comment: booking.notes || '',
    allergy: booking.allergies,
    firstMessage: booking.notes || 'Bokning från Fotokurs hemsida.',
    hasChat: false,
    day: date.day,
    month: month.charAt(0).toUpperCase() + month.slice(1),
  }
}

function isExistingCourseDate(dateKey, createdCourseDateKeys) {
  const date = parseCourseDateKey(dateKey)
  return Boolean(
    date &&
      ((date.monthIndex === 10 && [14, 21, 28].includes(date.day)) ||
        createdCourseDateKeys.includes(dateKey)),
  )
}

function Admin() {
  const [activeView, setActiveView] = useState('schedule')
  const [selectedMonth, setSelectedMonth] = useState('November')
  const [selectedDay, setSelectedDay] = useState(21)
  const [createdCourseDateKeys, setCreatedCourseDateKeys] = useState(
    readCreatedCourseDateKeys,
  )
  const [createdCourses, setCreatedCourses] = useState(readCreatedCourses)
  const [bookings, setBookings] = useState(readCourseBookings)
  const [courseToCreate, setCourseToCreate] = useState(null)
  const [courseSaveError, setCourseSaveError] = useState('')
  const [sharedDataError, setSharedDataError] = useState('')
  const [selectedCustomer, setSelectedCustomer] = useState(null)
  const [selectedChat, setSelectedChat] = useState(null)
  const [sentMessages, setSentMessages] = useState({})
  const attendeeRecords = [
    ...allAttendees,
    ...bookings.map(mapBookingToAttendee),
  ].sort(
    (first, second) =>
      first.dateKey.localeCompare(second.dateKey) ||
      (first.createdAt || '').localeCompare(second.createdAt || '') ||
      first.id.localeCompare(second.id),
  )

  useEffect(() => {
    function syncSharedData(event) {
      try {
        if (event.key === null || event.key === COURSE_BOOKINGS_STORAGE_KEY) {
          setBookings(readCourseBookings())
        }
        if (
          event.key === null ||
          event.key === COURSE_DATES_STORAGE_KEY ||
          event.key === COURSES_STORAGE_KEY
        ) {
          setCreatedCourses(readCreatedCourses())
          setCreatedCourseDateKeys(readCreatedCourseDateKeys())
        }
        setSharedDataError('')
      } catch (error) {
        console.error('Could not sync shared course data.', error)
        setSharedDataError(
          'Kurs- eller bokningsdata kunde inte läsas från webbläsarens lagring.',
        )
      }
    }

    window.addEventListener('storage', syncSharedData)
    return () => window.removeEventListener('storage', syncSharedData)
  }, [])

  function createCourse(courseDetails) {
    if (!courseToCreate) return

    const date = parseCourseDateKey(courseDetails.dateKey)
    if (!date) {
      setCourseSaveError('Välj ett giltigt datum för kurstillfället.')
      return
    }
    if (
      date.year !== calendarYear ||
      date.monthIndex < 10 ||
      date.monthIndex > 11 ||
      (date.monthIndex === 10 && date.day < 4) ||
      (date.monthIndex === 11 && date.day > 28)
    ) {
      setCourseSaveError('Välj ett datum som visas i schemat.')
      return
    }
    if (isExistingCourseDate(courseDetails.dateKey, createdCourseDateKeys)) {
      setCourseSaveError('Det finns redan ett kurstillfälle på det datumet.')
      return
    }

    try {
      const savedCourses = saveCreatedCourse(courseDetails)
      setCreatedCourses(savedCourses)
      setCreatedCourseDateKeys(readCreatedCourseDateKeys())
      setSelectedMonth(date.monthIndex === 10 ? 'November' : 'December')
      setSelectedDay(date.day)
      setCourseToCreate(null)
      setCourseSaveError('')
      setActiveView('schedule')
    } catch (error) {
      console.error('Could not save the created course.', error)
      setCourseSaveError(
        'Kurstillfället kunde inte sparas. Kontrollera att lokal lagring är tillgänglig och att datumet inte redan används.',
      )
    }
  }

  function showSchedule() {
    setActiveView('schedule')
    setCourseToCreate(null)
    setCourseSaveError('')
  }

  function requestCreateCourse(month, day) {
    const monthIndex = month === 'November' ? 10 : 11
    const dateKey = makeCourseDateKey(calendarYear, monthIndex, day)
    if (!dateKey) return

    setCourseSaveError('')
    setCourseToCreate({
      month,
      day,
      dateKey,
      date: { year: calendarYear, monthIndex, day },
    })
    setActiveView('course-create')
  }

  function openChat(person) {
    setSelectedChat(person)
    setActiveView('conversation')
    setSelectedCustomer(null)
  }

  function showChatOverview() {
    setSelectedChat(null)
    setActiveView('chat')
  }

  function sendMessage(person, message) {
    const text = message.trim()
    if (!text) return

    setSentMessages((current) => ({
      ...current,
      [attendeeKey(person)]: [
        ...(current[attendeeKey(person)] || []),
        text,
      ],
    }))
  }

  const viewTitles = {
    schedule: 'Boknings schema',
    'course-create': 'Nytt kurstillfälle',
    customers: 'Kundöversikt',
    chat: 'Chatt',
    conversation: 'Chatt',
  }

  return (
    <main className="admin-page">
      <header className="admin-header">
        <div className="admin-header__inner">
          <h1>
            <strong>Admin</strong> {viewTitles[activeView]}
          </h1>
          <nav className="admin-nav" aria-label="Administrationsmeny">
            <button
              className={
                activeView === 'schedule' || activeView === 'course-create'
                  ? 'is-active'
                  : ''
              }
              type="button"
              onClick={showSchedule}
            >
              Schema
            </button>
            <button
              className={activeView === 'customers' ? 'is-active' : ''}
              type="button"
              onClick={() => setActiveView('customers')}
            >
              Kursdeltagare
            </button>
            <button
              className={
                activeView === 'chat' || activeView === 'conversation'
                  ? 'is-active'
                  : ''
              }
              type="button"
              onClick={showChatOverview}
            >
              Chatt
            </button>
            <Link to="/" aria-label="Fotokurs hemsida">
              Fotokurs hemsida
            </Link>
          </nav>
        </div>
      </header>

      {sharedDataError && (
        <p className="course-create-error" role="alert">
          {sharedDataError}
        </p>
      )}

      {activeView === 'schedule' && (
        <ScheduleView
          attendees={attendeeRecords}
          createdCourses={createdCourses}
          createdCourseDateKeys={createdCourseDateKeys}
          selectedDay={selectedDay}
          selectedMonth={selectedMonth}
          onRequestCreateCourse={requestCreateCourse}
          onOpenChat={openChat}
          onSelectDate={(month, day) => {
            setSelectedMonth(month)
            setSelectedDay(day)
          }}
          onOpenCustomer={setSelectedCustomer}
        />
      )}
      {activeView === 'customers' && (
        <CustomersView
          attendees={attendeeRecords}
          onOpenCustomer={setSelectedCustomer}
          onOpenChat={openChat}
        />
      )}
      {activeView === 'chat' && (
        <ChatView
          attendees={attendeeRecords}
          onSendMessage={sendMessage}
          onOpenChat={openChat}
        />
      )}
      {activeView === 'conversation' && selectedChat && (
        <ConversationView
          attendees={attendeeRecords}
          key={attendeeKey(selectedChat)}
          person={selectedChat}
          sentMessages={sentMessages}
          onSendMessage={sendMessage}
          onSelectParticipant={openChat}
          onBack={showChatOverview}
        />
      )}

      {activeView === 'course-create' && courseToCreate && (
        <CourseCreateView
          key={courseToCreate.dateKey}
          dateKey={courseToCreate.dateKey}
          createdCourseDateKeys={createdCourseDateKeys}
          error={courseSaveError}
          onCancel={showSchedule}
          onSubmit={createCourse}
        />
      )}

      {selectedCustomer && (
        <CustomerDialog
          attendees={attendeeRecords}
          customer={selectedCustomer}
          onClose={() => setSelectedCustomer(null)}
          onOpenChat={() => openChat(selectedCustomer)}
          onSelectCustomer={setSelectedCustomer}
        />
      )}
    </main>
  )
}

function ScheduleView({
  attendees: attendeeRecords,
  createdCourses,
  createdCourseDateKeys,
  selectedDay,
  selectedMonth,
  onSelectDate,
  onRequestCreateCourse,
  onOpenCustomer,
  onOpenChat,
}) {
  const bookingListRef = useRef(null)
  const bookingPanelRef = useRef(null)
  const [hasBookingListOverflow, setHasBookingListOverflow] = useState(false)
  const [bookingListAtEnd, setBookingListAtEnd] = useState(false)
  function selectScheduleDate(month, day) {
    onSelectDate(month, day)

    if (window.matchMedia('(max-width: 1050px)').matches) {
      window.requestAnimationFrame(() => {
        bookingPanelRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        })
      })
    }
  }

  const selectedDateKey = makeCourseDateKey(
    calendarYear,
    selectedMonth === 'November' ? 10 : 11,
    selectedDay,
  )
  const attendees = attendeeRecords.filter(
    (person) => person.dateKey === selectedDateKey,
  )
  const createdCourse = createdCourses.find(
    (course) => course.dateKey === selectedDateKey,
  )

  useEffect(() => {
    const list = bookingListRef.current
    if (!list) return

    list.scrollTop = 0
    const updateScrollState = () => {
      setHasBookingListOverflow(list.scrollHeight > list.clientHeight + 1)
      setBookingListAtEnd(
        list.scrollTop + list.clientHeight >= list.scrollHeight - 1,
      )
    }

    updateScrollState()
    list.addEventListener('scroll', updateScrollState)
    window.addEventListener('resize', updateScrollState)

    return () => {
      list.removeEventListener('scroll', updateScrollState)
      window.removeEventListener('resize', updateScrollState)
    }
  }, [selectedDay, selectedMonth, attendees.length])

  return (
    <div className="schedule-layout">
      <section className="calendar-stack" aria-label="Kurstillfällen">
        <CalendarMonth
          month="November"
          days={novemberDates}
          selectedDay={selectedMonth === 'November' ? selectedDay : null}
          createdCourseDateKeys={createdCourseDateKeys}
          onRequestCreateCourse={onRequestCreateCourse}
          onSelect={(day) => selectScheduleDate('November', day)}
        />
        <CalendarMonth
          month="December"
          days={decemberDates}
          selectedDay={selectedMonth === 'December' ? selectedDay : null}
          createdCourseDateKeys={createdCourseDateKeys}
          onRequestCreateCourse={onRequestCreateCourse}
          onSelect={(day) => selectScheduleDate('December', day)}
        />
      </section>

      <section
        className="booking-panel"
        aria-labelledby="booking-date"
        ref={bookingPanelRef}
      >
        <header className="booking-panel__heading" id="booking-date">
          {selectedDay} {selectedMonth}
        </header>
        <p className="booking-panel__count">
          Antal bokade{' '}
          <strong>{attendees.length}/{createdCourse?.participantCount ?? 10}</strong>{' '}
          personer
        </p>
        {createdCourse && (
          <section className="created-course-summary" aria-label="Kursinformation">
            <h2>Kurstillfälle</h2>
            <p>{createdCourse.courseInformation}</p>
            {createdCourse.customerComment && (
              <p>
                <strong>Meddelande till kund:</strong>{' '}
                {createdCourse.customerComment}
              </p>
            )}
          </section>
        )}
        <div
          aria-label="Deltagare och bokningsplatser"
          className="booking-table-scroll"
          id="booking-participants-list"
          ref={bookingListRef}
          role="region"
          tabIndex={0}
        >
          <table className="booking-table">
            <thead>
              <tr>
                <th scope="col">Tid</th>
                <th scope="col">Person</th>
                <th scope="col">Antal</th>
                <th scope="col">Kommentarer</th>
              </tr>
            </thead>
            <tbody>
              {Array.from(
                { length: Math.max(10, attendees.length) },
                (_, index) => {
                const person = attendees[index]

                return (
                  <tr className={person ? '' : 'booking-table__empty'} key={index}>
                    <td>10- 16</td>
                    <td>
                      {person && (
                        <button
                          aria-label={`Visa kundinformation om ${person.name}`}
                          className="text-button"
                          type="button"
                          onClick={() =>
                            onOpenCustomer({
                              ...person,
                              day: selectedDay,
                              month: selectedMonth,
                            })
                          }
                        >
                          {person.name}
                        </button>
                      )}
                    </td>
                    <td>{person ? '1 pers' : ''}</td>
                    <td className="booking-table__comment">
                      {person && (
                        <button
                          aria-label={`Öppna chatt med ${person.name}: ${person.comment}`}
                          className="text-button text-button--comment"
                          type="button"
                          onClick={() => onOpenChat(person)}
                        >
                          {person.comment}
                        </button>
                      )}
                    </td>
                  </tr>
                )
                },
              )}
            </tbody>
          </table>
        </div>
        {hasBookingListOverflow && !bookingListAtEnd && (
          <button
            aria-controls="booking-participants-list"
            aria-label="Skrolla ned för att se fler deltagare"
            className="booking-panel__scroll"
            type="button"
            onClick={() => {
              bookingListRef.current?.scrollBy({
                top: bookingListRef.current.clientHeight * 0.7,
                behavior: 'smooth',
              })
            }}
          >
            <img
              src="/Figma-ADMIN/assets/admin-scroll-arrow.svg"
              alt=""
              aria-hidden="true"
              width="732"
              height="38"
            />
          </button>
        )}
      </section>
    </div>
  )
}

function CalendarMonth({
  month,
  days,
  selectedDay,
  createdCourseDateKeys,
  onSelect,
  onRequestCreateCourse,
  selectionMode = false,
  onSelectDate,
  showMonthHeading = true,
}) {
  return (
    <section className="calendar-month" aria-label={`${month} kalender`}>
      {showMonthHeading && <h2>{month}</h2>}
      <div className="calendar-weekdays" aria-hidden="true">
        {weekdays.map((day) => (
          <span key={day} data-short={day.slice(0, 3)}>
            {day}
          </span>
        ))}
      </div>
      <div className="calendar-days">
        {days.map((day) => {
          const isSelected = selectedDay === day
          const monthIndex = month === 'November' ? 10 : 11
          const dateKey = makeCourseDateKey(calendarYear, monthIndex, day)
          const isAvailable = isExistingCourseDate(
            dateKey,
            createdCourseDateKeys,
          )
          const canCreateCourse = dateKey !== null && !isAvailable
          const circleAsset = isSelected
            ? 'admin-circle-40.svg'
            : isAvailable
              ? month === 'November' && day === 14
                ? 'admin-circle-38.svg'
                : 'admin-circle-41.svg'
              : (month === 'November' && day === 18) ||
                    (month === 'December' && day === 1)
                  ? 'admin-circle-39.svg'
                  : 'admin-circle-37.svg'

          return (
            <button
              aria-label={`${day} ${month}${isAvailable ? ', kurstillfälle' : canCreateCourse ? selectionMode ? ', välj datum' : ', skapa ny kurs' : ''}`}
              aria-pressed={isSelected}
              className={`calendar-date${isSelected ? ' is-selected' : ''}${isAvailable ? ' is-available' : ''}${canCreateCourse ? ' is-creatable' : ''}`}
              disabled={
                selectionMode
                  ? !canCreateCourse
                  : !isAvailable && !canCreateCourse
              }
              key={`${month}-${day}`}
              type="button"
              onClick={() => {
                if (selectionMode && canCreateCourse) onSelectDate(dateKey)
                else if (isAvailable) onSelect(day)
                else if (canCreateCourse) onRequestCreateCourse(month, day)
              }}
            >
              <img
                className="calendar-date__circle"
                src={`/Figma-ADMIN/assets/${circleAsset}`}
                alt=""
                aria-hidden="true"
                width="61"
                height="56"
              />
              <span className="calendar-date__label">
                <span>{day}</span>
                <span>{month === 'November' ? 'Nov' : 'Dec'}</span>
              </span>
              {canCreateCourse && (
                <span className="calendar-date__hover-label" aria-hidden="true">
                  {selectionMode ? 'Välj datum' : 'Skapa ny kurs'}
                </span>
              )}
            </button>
          )
        })}
      </div>
    </section>
  )
}

function CustomersView({ attendees, onOpenCustomer, onOpenChat }) {
  const [search, setSearch] = useState('')
  const filteredAttendees = attendees.filter((person) =>
    `${person.name} ${person.comment}`.toLowerCase().includes(search.toLowerCase()),
  )

  return (
    <div className="secondary-layout participants-layout">
      <section className="admin-card participants-card">
        <h2 className="admin-card__heading">Deltagare</h2>
        <label className="table-search">
          <span>Sök deltagare</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Namn eller kommentar"
          />
        </label>
        <div className="participants-table-scroll">
          <table className="participants-table">
            <thead>
              <tr>
                <th scope="col">Datum</th>
                <th scope="col">Deltagare</th>
                <th scope="col">Kommentarer</th>
                <th scope="col">Allergier</th>
                <th scope="col">Chatt</th>
              </tr>
              <tr className="participants-divider-row">
                <td aria-hidden="true" colSpan="5" />
              </tr>
            </thead>
            <tbody>
              {filteredAttendees.map((person, index) => {
                const previous = filteredAttendees[index - 1]
                const next = filteredAttendees[index + 1]
                const newDate = !previous || previous.dateKey !== person.dateKey

                return (
                  <Fragment key={attendeeKey(person)}>
                    <tr className={newDate ? 'new-date' : ''}>
                      <td>
                        {newDate ? `${person.day} ${person.month}` : ''}
                      </td>
                      <td>
                        <button
                          aria-label={`Visa kundinformation om ${person.name}`}
                          className="participant-chip"
                          type="button"
                          onClick={() => onOpenCustomer(person)}
                        >
                          {person.name}
                        </button>
                      </td>
                      <td className="participant-comment">
                        <button
                          aria-label={`Öppna chatt med ${person.name}: ${person.comment}`}
                          className="text-button text-button--comment"
                          type="button"
                          onClick={() => onOpenChat(person)}
                        >
                          {person.comment}
                        </button>
                      </td>
                      <td>{person.allergy}</td>
                      <td>
                        <button
                          className="small-action participant-chat-action"
                          type="button"
                          onClick={() => onOpenChat(person)}
                        >
                          {person.hasChat ? 'Se chatt' : 'Starta chatt'}
                        </button>
                      </td>
                    </tr>
                    {(!next || next.dateKey !== person.dateKey) && (
                      <tr className="participants-divider-row">
                        <td aria-hidden="true" colSpan="5" />
                      </tr>
                    )}
                  </Fragment>
                )
              })}
              {filteredAttendees.length === 0 && (
                <tr>
                  <td className="empty-search" colSpan="5">
                    Inga deltagare matchar sökningen.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}

function ChatView({ attendees, onSendMessage, onOpenChat }) {
  const [search, setSearch] = useState('')
  const [drafts, setDrafts] = useState({})
  const newChats = attendees.filter((person) => person.hasChat)
  const searchResults = search.trim()
    ? attendees.filter((person) =>
        `${person.name} ${person.comment}`
          .toLowerCase()
          .includes(search.trim().toLowerCase()),
      )
    : []

  function submitQuickReply(event, person) {
    event.preventDefault()
    const key = attendeeKey(person)
    onSendMessage(person, drafts[key] || '')
    setDrafts((current) => ({ ...current, [key]: '' }))
  }

  return (
    <div className="secondary-layout chat-layout">
      <section className="admin-card chat-card chat-overview-card">
        <h2 className="admin-card__heading">Kontakta deltagaren</h2>
        <div className="chat-overview">
          <section
            aria-labelledby="start-chat-title"
            className="chat-start-panel"
          >
            <h3 id="start-chat-title">Starta ny chatt</h3>
            <label className="chat-search-field">
              <span>Sök deltagare</span>
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Namn eller kommentar"
              />
            </label>
            {search.trim() ? (
              <div aria-live="polite" className="chat-search-results">
                {searchResults.map((person) => (
                  <div
                    className="chat-search-result"
                    key={attendeeKey(person)}
                  >
                    <button
                      aria-label={`Öppna chatt med ${person.name}`}
                      className="chat-search-result__name"
                      type="button"
                      onClick={() => onOpenChat(person)}
                    >
                      {person.name}
                    </button>
                    <span>
                      Kursdeltagare · {person.day} {person.month}
                    </span>
                  </div>
                ))}
                {searchResults.length === 0 && (
                  <p className="empty-search">
                    Inga deltagare matchar sökningen.
                  </p>
                )}
              </div>
            ) : (
              <p className="chat-start-hint">
                Sök efter en deltagare för att öppna en egen konversation.
              </p>
            )}
          </section>

          <section
            aria-labelledby="new-chats-title"
            className="chat-inbox-panel"
          >
            <p className="inbox-eyebrow">Inkommande</p>
            <h3 id="new-chats-title">Nya chatter</h3>
            <div className="quick-chat-list">
              {newChats.map((person) => (
                <article className="quick-chat-card" key={attendeeKey(person)}>
                  <div className="quick-chat-card__message">
                    <h4 className="quick-chat-card__name">{person.name}</h4>
                    <button
                      aria-label={`Öppna chatt med ${person.name}: ${person.firstMessage}`}
                      className="quick-chat-card__preview"
                      type="button"
                      onClick={() => onOpenChat(person)}
                    >
                      {person.firstMessage}
                    </button>
                  </div>
                  <form
                    className="quick-chat-card__form"
                    onSubmit={(event) => submitQuickReply(event, person)}
                  >
                    <textarea
                      aria-label={`Svara ${person.name}`}
                      value={drafts[attendeeKey(person)] || ''}
                      onChange={(event) =>
                        setDrafts((current) => ({
                          ...current,
                          [attendeeKey(person)]: event.target.value,
                        }))
                      }
                      placeholder={`Svara ${person.name}`}
                      rows={3}
                    />
                    <div className="chat-form-actions chat-form-actions--overview">
                      <button className="small-action" type="submit">
                        Skicka svar
                      </button>
                      <a
                        className="small-action small-action--secondary"
                        href={`mailto:${person.email}`}
                      >
                        Skicka Mail
                      </a>
                    </div>
                  </form>
                </article>
              ))}
              {newChats.length === 0 && (
                <p className="empty-search">Det finns inga nya chattar.</p>
              )}
            </div>
          </section>
        </div>
      </section>
    </div>
  )
}

function ConversationView({
  attendees,
  person,
  sentMessages,
  onSendMessage,
  onSelectParticipant,
  onBack,
}) {
  const [draft, setDraft] = useState('')
  const [showParticipants, setShowParticipants] = useState(false)
  const historyRef = useRef(null)
  const replies = sentMessages[attendeeKey(person)] || []
  const messages = replies.map((text) => ({
    direction: 'sent',
    text,
  }))

  useEffect(() => {
    const history = historyRef.current
    if (history) history.scrollTop = history.scrollHeight
  }, [messages.length, person.name])

  function submitReply(event) {
    event.preventDefault()
    if (!draft.trim()) return

    onSendMessage(person, draft)
    setDraft('')
  }

  return (
    <div className="secondary-layout chat-layout">
      <div className="chat-detail-shell">
        <button
          className="chat-back-button"
          type="button"
          onClick={onBack}
        >
          <span aria-hidden="true">←</span> Tillbaka till översikten
        </button>
        <section className="admin-card chat-card chat-detail-card">
          <h2 className="admin-card__heading chat-detail-heading">
            <span>{person.name}</span>
            <span className="chat-detail-heading__subtitle">Konversation</span>
          </h2>
          <div className="chat-detail-layout">
          <aside className="conversation-participant-panel">
            <div className="conversation-detail-content">
              <div className="conversation-participant-picker">
                <span className="conversation-detail-label">Deltagare</span>
                <button
                  aria-expanded={showParticipants}
                  className="conversation-participant-trigger"
                  type="button"
                  onClick={() => setShowParticipants((visible) => !visible)}
                >
                  Byt deltagare
                  <span aria-hidden="true">{showParticipants ? '⌃' : '⌄'}</span>
                </button>
                {showParticipants && (
                  <div className="conversation-participant-menu">
                    {attendees.map((attendee) => (
                      <button
                        aria-current={
                          attendee.name === person.name ? 'true' : undefined
                        }
                        key={attendeeKey(attendee)}
                        type="button"
                        onClick={() => {
                          setShowParticipants(false)
                          onSelectParticipant(attendee)
                        }}
                      >
                        {attendee.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <section className="conversation-detail-group">
                <h3>Bokning</h3>
                <p className="conversation-detail-value">
                  {person.day} {person.month}
                </p>
              </section>
              <section className="conversation-detail-group">
                <h3>Allergier</h3>
                <p>{person.allergy}</p>
              </section>
              <section className="conversation-detail-group">
                <h3>Kommentar vid bokning</h3>
                <p>{person.comment}</p>
              </section>
            </div>
          </aside>

          <section
            aria-label={`Konversation med ${person.name}`}
            className="conversation-thread"
          >
            <header className="conversation-thread__recipient">
              <p>Meddelanden</p>
            </header>
            <div
              aria-label={`Meddelanden med ${person.name}`}
              aria-live="polite"
              className={`conversation-history${messages.length ? ' has-messages' : ''}`}
              ref={historyRef}
              role="log"
            >
              {messages.length > 0 ? (
                messages.map((message, index) => (
                  <article
                    className={`conversation-entry conversation-entry--${message.direction}`}
                    key={`${person.name}-${message.direction}-${index}`}
                  >
                    <span className="conversation-entry__author">
                      {message.direction === 'incoming' ? 'Deltagare' : 'Du'}
                    </span>
                    <p
                      className={`conversation-message conversation-message--${message.direction}`}
                    >
                      {message.text}
                    </p>
                  </article>
                ))
              ) : (
                <div className="conversation-empty">
                  <h3>Starta chatt med {person.name}</h3>
                  <p>
                    Skriv det första meddelandet nedan. När du har skickat det
                    visas konversationen här.
                  </p>
                </div>
              )}
            </div>
            <form className="conversation-composer" onSubmit={submitReply}>
              <label htmlFor={`conversation-message-${person.name}`}>
                Meddelande
              </label>
              <textarea
                id={`conversation-message-${person.name}`}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder={`Skriv ditt meddelande till ${person.name}…`}
                rows={4}
              />
              <button
                className="conversation-send-button"
                disabled={!draft.trim()}
                type="submit"
              >
                Skicka
              </button>
            </form>
          </section>
          </div>
        </section>
      </div>
    </div>
  )
}

function CustomerDialog({
  attendees,
  customer,
  onClose,
  onOpenChat,
  onSelectCustomer,
}) {
  const [showAttendees, setShowAttendees] = useState(false)

  return (
    <div
      className="customer-dialog-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        aria-labelledby="customer-dialog-title"
        aria-modal="true"
        className="customer-dialog"
        role="dialog"
      >
        <button
          aria-label="Stäng deltagaruppgifter"
          className="customer-dialog__close"
          type="button"
          onClick={onClose}
        >
          ×
        </button>
        <p className="inbox-eyebrow">
          Kursdeltagare · {customer.day} {customer.month}
        </p>
        <h2 id="customer-dialog-title">{customer.name}</h2>
        <dl className="customer-details">
          <div>
            <dt>Kursdatum</dt>
            <dd>
              {customer.day} {customer.month}
            </dd>
          </div>
          <div>
            <dt>Kommentar</dt>
            <dd>{customer.comment || 'Ingen kommentar'}</dd>
          </div>
          <div>
            <dt>Allergier</dt>
            <dd>{customer.allergy}</dd>
          </div>
          {customer.address && (
            <div>
              <dt>Adress</dt>
              <dd>{customer.address}</dd>
            </div>
          )}
          {customer.phone && (
            <div>
              <dt>Telefon</dt>
              <dd>{customer.phone}</dd>
            </div>
          )}
          {customer.experience && (
            <div>
              <dt>Förkunskaper</dt>
              <dd>{customer.experience}</dd>
            </div>
          )}
          <div>
            <dt>E-post</dt>
            <dd>
              <a href={`mailto:${customer.email}`}>{customer.email}</a>
            </dd>
          </div>
        </dl>
        <div className="customer-dialog__actions">
          <button
            aria-controls="customer-dialog-attendees"
            aria-expanded={showAttendees}
            className="sidebar-button"
            type="button"
            onClick={() => setShowAttendees((isOpen) => !isOpen)}
          >
            Se andra deltagare
          </button>
          <button className="small-action" type="button" onClick={onOpenChat}>
            {customer.hasChat ? 'Se chatt' : 'Starta chatt'}
          </button>
          <button className="sidebar-button" type="button" onClick={onClose}>
            Stäng
          </button>
        </div>
        {showAttendees && (
          <div
            aria-label="Samtliga kursdeltagare"
            className="customer-dialog__attendees"
            id="customer-dialog-attendees"
          >
            {attendees.map((attendee) => (
              <button
                aria-current={attendee.name === customer.name ? 'true' : undefined}
                className="customer-dialog__attendee"
                key={attendeeKey(attendee)}
                type="button"
                onClick={() => {
                  onSelectCustomer(attendee)
                  setShowAttendees(false)
                }}
              >
                {attendee.name} · {attendee.day} {attendee.month}
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

function CourseCreateView({
  dateKey: initialDateKey,
  createdCourseDateKeys,
  error,
  onCancel,
  onSubmit,
}) {
  const [dateKey, setDateKey] = useState(initialDateKey)
  const [manualDateKey, setManualDateKey] = useState(initialDateKey)
  const [datePickerOpen, setDatePickerOpen] = useState(false)
  const [datePickerMonth, setDatePickerMonth] = useState('November')
  const [datePickerError, setDatePickerError] = useState('')
  const [courseInformation, setCourseInformation] = useState('')
  const [participantCount, setParticipantCount] = useState('10')
  const [customerComment, setCustomerComment] = useState('')
  const date = parseCourseDateKey(dateKey)
  const monthLabel = date
    ? new Intl.DateTimeFormat('sv-SE', { month: 'long' }).format(
        new Date(date.year, date.monthIndex, date.day),
      )
    : 'Välj datum'
  const dateLabel = date
    ? new Intl.DateTimeFormat('sv-SE', { dateStyle: 'long' }).format(
        new Date(date.year, date.monthIndex, date.day),
      )
    : 'Välj datum'

  function openDatePicker() {
    setManualDateKey('')
    setDatePickerMonth(date?.monthIndex === 11 ? 'December' : 'November')
    setDatePickerError('')
    setDatePickerOpen(true)
  }

  function selectCalendarDate(selectedDateKey) {
    setDateKey(selectedDateKey)
    setManualDateKey(selectedDateKey)
    setDatePickerError('')
    setDatePickerOpen(false)
  }

  function applyManualDate() {
    const manualDate = parseCourseDateKey(manualDateKey)
    if (
      !manualDate ||
      manualDate.year !== calendarYear ||
      manualDate.monthIndex < 10 ||
      manualDate.monthIndex > 11 ||
      (manualDate.monthIndex === 10 && manualDate.day < 4) ||
      (manualDate.monthIndex === 11 && manualDate.day > 28)
    ) {
      setDatePickerError('Skriv in ett datum som visas i schemat.')
      return
    }
    if (isExistingCourseDate(manualDateKey, createdCourseDateKeys)) {
      setDatePickerError('Det finns redan ett kurstillfälle på det datumet.')
      return
    }

    selectCalendarDate(manualDateKey)
  }

  const pickerMonthIndex = datePickerMonth === 'November' ? 10 : 11
  const pickerDays =
    datePickerMonth === 'November' ? novemberDates : decemberDates

  return (
    <div className="course-create-page">
      <button className="course-create-back" type="button" onClick={onCancel}>
        ← Tillbaka till schemat
      </button>
      <form
        aria-labelledby="course-create-title"
        className="admin-card course-create-card"
        onSubmit={(event) => {
          event.preventDefault()
          onSubmit({
            dateKey,
            courseInformation,
            participantCount,
            customerComment,
          })
        }}
      >
        <header className="course-create-card__heading">
          <p className="inbox-eyebrow">Nytt kurstillfälle</p>
          <h2 id="course-create-title">Skapa ett kurstillfälle</h2>
          <p>
            Fyll i datum och information om kursen. Tillfället sparas i den här
            webbläsaren.
          </p>
        </header>
        <div className="course-create-form">
          <div className="course-create-date">
            <button
              aria-expanded={datePickerOpen}
              aria-haspopup="dialog"
              aria-label={`Välj datum, nuvarande datum ${dateLabel}`}
              className="course-create-date__circle"
              type="button"
              onClick={openDatePicker}
            >
              <strong>{date?.day ?? '—'}</strong>
              <span>{monthLabel}</span>
            </button>
            <div className="course-create-date__details">
              <span>Datum för kurstillfället</span>
              <strong>{dateLabel}</strong>
              <small>Klicka på cirkeln för att välja ett annat datum.</small>
            </div>
          </div>

          <label className="course-create-field" htmlFor="course-information">
            <span>Vad är det för kurs?</span>
            <textarea
              id="course-information"
              placeholder="Skriv kursens namn och information"
              required
              rows={4}
              value={courseInformation}
              onChange={(event) => setCourseInformation(event.target.value)}
            />
          </label>

          <label className="course-create-field" htmlFor="course-participants">
            <span>Max antal deltagare</span>
            <input
              id="course-participants"
              min="1"
              required
              step="1"
              type="number"
              value={participantCount}
              onChange={(event) => setParticipantCount(event.target.value)}
            />
          </label>

          <label className="course-create-field" htmlFor="course-customer-comment">
            <span>Meddelande till kund</span>
            <textarea
              id="course-customer-comment"
              placeholder="Skriv en kommentar eller information till kunden"
              rows={3}
              value={customerComment}
              onChange={(event) => setCustomerComment(event.target.value)}
            />
            <small>
              Meddelandet sparas med kurstillfället men skickas inte automatiskt.
            </small>
          </label>
        </div>
        {error && (
          <p className="course-create-error" role="alert">
            {error}
          </p>
        )}
        <footer className="course-create-actions">
          <button className="sidebar-button" type="button" onClick={onCancel}>
            Avbryt
          </button>
          <button className="small-action" type="submit">
            Spara kurstillfälle
          </button>
        </footer>
      </form>
      {datePickerOpen && (
        <div
          className="course-date-picker-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setDatePickerOpen(false)
            }
          }}
        >
          <section
            aria-labelledby="course-date-picker-title"
            aria-modal="true"
            className="course-date-picker"
            role="dialog"
          >
            <header className="course-date-picker__heading">
              <div>
                <p className="inbox-eyebrow">Kurstillfälle</p>
                <h2 id="course-date-picker-title">Välj datum</h2>
              </div>
              <button
                aria-label="Stäng datumväljaren"
                className="course-date-picker__close"
                type="button"
                onClick={() => setDatePickerOpen(false)}
              >
                ×
              </button>
            </header>
            <nav className="course-date-picker__month-nav" aria-label="Byt månad">
              <button
                aria-label="Föregående månad"
                disabled={datePickerMonth === 'November'}
                type="button"
                onClick={() => setDatePickerMonth('November')}
              >
                ←
              </button>
              <h3>{datePickerMonth}</h3>
              <button
                aria-label="Nästa månad"
                disabled={datePickerMonth === 'December'}
                type="button"
                onClick={() => setDatePickerMonth('December')}
              >
                →
              </button>
            </nav>
            <div className="course-date-picker__calendars">
              <CalendarMonth
                month={datePickerMonth}
                days={pickerDays}
                selectedDay={date?.monthIndex === pickerMonthIndex ? date.day : null}
                createdCourseDateKeys={createdCourseDateKeys}
                selectionMode
                onSelectDate={selectCalendarDate}
                showMonthHeading={false}
              />
            </div>
            <div className="course-date-picker__manual">
              <label className="course-create-field" htmlFor="course-date-manual">
                <span>Eller skriv in ett datum</span>
                <input
                  id="course-date-manual"
                  max={lastCalendarDate}
                  min={firstCalendarDate}
                  type="date"
                  value={manualDateKey}
                  onChange={(event) => {
                    setManualDateKey(event.target.value)
                    setDatePickerError('')
                    const enteredDate = parseCourseDateKey(event.target.value)
                    if (enteredDate) {
                      setDatePickerMonth(
                        enteredDate.monthIndex === 10 ? 'November' : 'December',
                      )
                    }
                  }}
                />
              </label>
              {datePickerError && (
                <p className="course-create-error" role="alert">
                  {datePickerError}
                </p>
              )}
            </div>
            <footer className="course-date-picker__actions">
              <button
                className="sidebar-button"
                type="button"
                onClick={() => setDatePickerOpen(false)}
              >
                Avbryt
              </button>
              <button
                className="small-action"
                type="button"
                onClick={applyManualDate}
              >
                Använd datum
              </button>
            </footer>
          </section>
        </div>
      )}
    </div>
  )
}
