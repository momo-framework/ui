export const icon = (name: string) => `lucide:${name}`

export const nav = [
  { label: 'Today', icon: icon('calendar'), active: true },
  { label: 'Patients', icon: icon('users'), badge: 3 },
  { label: 'Calls', icon: icon('phone'), badge: 2 },
  { label: 'Reports', icon: icon('list') },
]
