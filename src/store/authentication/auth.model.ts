export class User {
  id?: string | number
  name?: string
  email?: string
  password?: string
  role?: 'admin' | 'client'
  token?: string
}
