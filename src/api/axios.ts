import axios from 'axios'

const client = axios.create({ timeout: 30_000 })

export async function get<Result>(url: string, params?: object): Promise<Result> {
  const { data } = await client.get<Result>(url, { params })
  return data
}

export async function post<Result>(url: string, body: unknown): Promise<Result> {
  const { data } = await client.post<Result>(url, body)
  return data
}
