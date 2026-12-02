export const COURSE_DATES_STORAGE_KEY = 'workshop-ljusrum.created-course-dates'
export const COURSES_STORAGE_KEY = 'workshop-ljusrum.created-courses'
const DATE_KEY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/

function isCreatedCourse(value) {
  return (
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    parseCourseDateKey(value.dateKey) !== null &&
    typeof value.courseInformation === 'string' &&
    value.courseInformation.trim().length > 0 &&
    Number.isInteger(value.participantCount) &&
    value.participantCount > 0 &&
    typeof value.customerComment === 'string'
  )
}

export function makeCourseDateKey(year, monthIndex, day) {
  const date = new Date(year, monthIndex, day)
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== monthIndex ||
    date.getDate() !== day
  ) {
    return null
  }

  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

export function parseCourseDateKey(value) {
  if (typeof value !== 'string') return null

  const match = DATE_KEY_PATTERN.exec(value)
  if (!match) return null

  const year = Number(match[1])
  const monthIndex = Number(match[2]) - 1
  const day = Number(match[3])

  return makeCourseDateKey(year, monthIndex, day)
    ? { year, monthIndex, day }
    : null
}

export function readCreatedCourseDateKeys() {
  const serialized = window.localStorage.getItem(COURSE_DATES_STORAGE_KEY)
  const parsedDates = serialized ? JSON.parse(serialized) : []
  if (
    !Array.isArray(parsedDates) ||
    parsedDates.some((value) => !parseCourseDateKey(value))
  ) {
    throw new Error('Saved course dates are not a valid date list.')
  }

  return [
    ...new Set([
      ...parsedDates,
      ...readCreatedCourses().map((course) => course.dateKey),
    ]),
  ]
}

export function readCreatedCourses() {
  const serialized = window.localStorage.getItem(COURSES_STORAGE_KEY)
  if (!serialized) return []

  const parsed = JSON.parse(serialized)
  if (!Array.isArray(parsed) || parsed.some((course) => !isCreatedCourse(course))) {
    throw new Error('Saved courses are not valid course records.')
  }

  return parsed
}

export function saveCreatedCourse(course) {
  const date = parseCourseDateKey(course?.dateKey)
  const courseInformation = course?.courseInformation?.trim()
  const participantCount = Number(course?.participantCount)
  const customerComment = course?.customerComment?.trim() || ''

  if (!date) {
    throw new Error('Cannot create a course for an invalid date.')
  }
  if (typeof courseInformation !== 'string' || !courseInformation) {
    throw new Error('Course information is required.')
  }
  if (!Number.isInteger(participantCount) || participantCount < 1) {
    throw new Error('Participant count must be a positive whole number.')
  }
  if (readCreatedCourseDateKeys().includes(course.dateKey)) {
    throw new Error('A course already exists for this date.')
  }

  const updated = [
    ...readCreatedCourses(),
    {
      dateKey: course.dateKey,
      courseInformation,
      participantCount,
      customerComment,
    },
  ]
  window.localStorage.setItem(COURSES_STORAGE_KEY, JSON.stringify(updated))
  return updated
}

export function addCreatedCourseDateKey(dateKey) {
  if (!parseCourseDateKey(dateKey)) {
    throw new Error('Cannot create a course for an invalid date.')
  }

  const existing = readCreatedCourseDateKeys()
  if (existing.includes(dateKey)) return existing

  const updated = [...existing, dateKey]
  window.localStorage.setItem(COURSE_DATES_STORAGE_KEY, JSON.stringify(updated))
  return updated
}

export function formatCourseDate(date, options = { day: 'numeric', month: 'long' }) {
  return new Intl.DateTimeFormat(
    'sv-SE',
    options,
  ).format(new Date(date.year, date.monthIndex, date.day))
}
