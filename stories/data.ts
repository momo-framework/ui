export const tones = ['primary', 'neutral', 'positive', 'negative', 'warning', 'info'] as const
export const variants = ['solid', 'soft', 'outline', 'ghost', 'link'] as const
export const sizes = ['sm', 'md', 'lg'] as const

export const patients = [
  { id: 1, name: 'Ani Petrosyan', phone: '+374 91 204 118', doctor: 'Dr. Hakobyan', visit: '2026-11-06 10:30', status: 'Confirmed', debt: 0 },
  { id: 2, name: 'Lilit Sargsyan', phone: '+374 77 551 902', doctor: 'Dr. Grigoryan', visit: '2026-11-06 11:15', status: 'Waiting', debt: 12000 },
  { id: 3, name: 'Narek Avetisyan', phone: '+374 99 318 440', doctor: 'Dr. Hakobyan', visit: '2026-11-06 12:00', status: 'Missed', debt: 4500 },
  { id: 4, name: 'Mariam Karapetyan', phone: '+374 93 702 615', doctor: 'Dr. Martirosyan', visit: '2026-11-07 09:00', status: 'Confirmed', debt: 0 },
  { id: 5, name: 'Davit Harutyunyan', phone: '+374 98 120 334', doctor: 'Dr. Grigoryan', visit: '2026-11-07 14:45', status: 'Draft', debt: 30000 },
  { id: 6, name: 'Sona Mkrtchyan', phone: '+374 94 410 227', doctor: 'Dr. Martirosyan', visit: '2026-11-08 16:00', status: 'Waiting', debt: 0 },
  { id: 7, name: 'Gor Vardanyan', phone: '+374 55 609 813', doctor: 'Dr. Hakobyan', visit: '2026-11-08 17:30', status: 'Confirmed', debt: 8000 },
]

export type Patient = typeof patients[number]

export const tone = (status: string) => ({ Confirmed: 'positive', Waiting: 'warning', Missed: 'negative' } as Record<string, string>)[status] ?? 'neutral'

export const doctors = [
  { value: 'hakobyan', label: 'Dr. Hakobyan', description: 'Dentist', group: 'Dentistry' },
  { value: 'grigoryan', label: 'Dr. Grigoryan', description: 'Orthodontist', group: 'Dentistry' },
  { value: 'sahakyan', label: 'Dr. Sahakyan', description: 'Dental surgeon', group: 'Dentistry' },
  { value: 'martirosyan', label: 'Dr. Martirosyan', description: 'Gynaecologist', group: 'Women' },
  { value: 'avagyan', label: 'Dr. Avagyan', description: 'Therapist', group: 'General', disabled: true },
]

export const history = [
  { id: 1, title: 'Call answered', description: 'Asked to move the visit to the afternoon.', time: 'Today, 10:42', datetime: '2026-11-06T10:42', tone: 'positive' as const },
  { id: 2, title: 'Visit moved', description: 'From 10:30 to 15:00 with Dr. Hakobyan.', time: 'Today, 10:44', datetime: '2026-11-06T10:44', tone: 'info' as const },
  { id: 3, title: 'Missed call', description: 'Nobody answered on line 2.', time: 'Yesterday, 18:05', datetime: '2026-11-05T18:05', tone: 'negative' as const },
  { id: 4, title: 'Patient created', time: '3 November, 09:12', datetime: '2026-11-03T09:12' },
]
