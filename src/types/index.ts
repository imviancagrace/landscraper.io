export interface Organization {
  id: string
  name: string
  owner_phone: string
  created_at: string
}

export interface Profile {
  id: string
  org_id: string
  full_name: string
  role: 'owner' | 'employee'
  language: 'en' | 'es'
  created_at: string
}

export interface Break {
  id: string
  shift_id: string
  started_at: string
  ended_at: string | null
}

export interface Shift {
  id: string
  user_id: string
  org_id: string
  clock_in: string
  clock_out: string | null
  status: 'active' | 'paused' | 'completed'
  created_at: string
  breaks?: Break[]
  profiles?: Pick<Profile, 'full_name'>
}
