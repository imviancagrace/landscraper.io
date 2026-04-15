export type Locale = 'en' | 'es'

const translationsMap = {
  en: {
    // Greetings
    'greeting.morning': 'Good morning',
    'greeting.afternoon': 'Good afternoon',
    'greeting.evening': 'Good evening',

    // Nav
    'nav.clock': 'Clock',
    'nav.history': 'History',

    // Clock status badges
    'clock.notClockedIn': 'Not clocked in',
    'clock.clockedIn': 'Clocked in',
    'clock.onBreak': 'On break',

    // Clock prompts and labels
    'clock.startPrompt': 'Press Clock In to start your shift',
    'clock.startedAt': 'Started at',

    // Clock action buttons
    'clock.clockIn': 'Clock In',
    'clock.clockOut': 'Clock Out',
    'clock.pause': 'Pause',
    'clock.resume': 'Resume',

    // Clock toast messages
    'clock.clockInSuccess': 'Clocked in — have a great shift!',
    'clock.clockOutSuccess': 'Clocked out — great work!',
    'clock.pauseSuccess': 'Break started — enjoy your break!',
    'clock.resumeSuccess': 'Break ended — welcome back!',

    // Shift card column headers
    'shift.clockIn': 'Clock In',
    'shift.clockOut': 'Clock Out',
    'shift.workTime': 'Work Time',
    'shift.breakTime': 'Break Time',

    // History page
    'history.title': 'Shift History',
    'history.subtitle': 'Your last 50 shifts',
    'history.empty': 'No shifts recorded yet.',

    // Date navigation
    'date.today': 'Today',
    'date.yesterday': 'Yesterday',
    'date.past.noShifts': 'No shifts on this day.',
    'date.past.readOnly': 'Viewing a past date — clock actions are not available.',

    // Language switcher
    'lang.switch.es': 'Español',
    'lang.switch.en': 'English',

    // Errors
    'error.generic': 'Something went wrong',

    // Status labels
    'status.active': 'Active',
    'status.paused': 'On break',
    'status.completed': 'Completed',
  },
  es: {
    // Greetings
    'greeting.morning': 'Buenos días',
    'greeting.afternoon': 'Buenas tardes',
    'greeting.evening': 'Buenas noches',

    // Nav
    'nav.clock': 'Reloj',
    'nav.history': 'Historial',

    // Clock status badges
    'clock.notClockedIn': 'Sin fichar',
    'clock.clockedIn': 'Fichado',
    'clock.onBreak': 'En descanso',

    // Clock prompts and labels
    'clock.startPrompt': 'Presiona Fichar entrada para comenzar tu turno',
    'clock.startedAt': 'Comenzó a las',

    // Clock action buttons
    'clock.clockIn': 'Fichar entrada',
    'clock.clockOut': 'Fichar salida',
    'clock.pause': 'Pausar',
    'clock.resume': 'Reanudar',

    // Clock toast messages
    'clock.clockInSuccess': '¡Fichado! Que tengas un buen turno.',
    'clock.clockOutSuccess': '¡Salida fichada! Buen trabajo.',
    'clock.pauseSuccess': '¡Descanso iniciado! Disfruta tu pausa.',
    'clock.resumeSuccess': '¡Pausa terminada! Bienvenido de vuelta.',

    // Shift card column headers
    'shift.clockIn': 'Entrada',
    'shift.clockOut': 'Salida',
    'shift.workTime': 'Tiempo trabajado',
    'shift.breakTime': 'Tiempo de pausa',

    // History page
    'history.title': 'Historial de turnos',
    'history.subtitle': 'Tus últimos 50 turnos',
    'history.empty': 'No hay turnos registrados aún.',

    // Date navigation
    'date.today': 'Hoy',
    'date.yesterday': 'Ayer',
    'date.past.noShifts': 'Sin turnos este día.',
    'date.past.readOnly': 'Viendo fecha pasada — las acciones de fichaje no están disponibles.',

    // Language switcher
    'lang.switch.es': 'Español',
    'lang.switch.en': 'English',

    // Errors
    'error.generic': 'Algo salió mal',

    // Status labels
    'status.active': 'Activo',
    'status.paused': 'En descanso',
    'status.completed': 'Completado',
  },
} as const

export type TranslationKey = keyof typeof translationsMap.en
export const translations = translationsMap
