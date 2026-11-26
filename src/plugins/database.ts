const databaseName = 'onestep.workspace.v1'
const stores = ['plugins', 'records', 'private'] as const
type Store = typeof stores[number]
export type Changed = 'plugins' | 'bookmarks' | 'settings' | 'history' | 'layout'
const changes = new EventTarget()
let channel: BroadcastChannel | undefined

function broadcastChannel() {
  if (channel || typeof BroadcastChannel === 'undefined' || typeof window === 'undefined') return channel
  channel = new BroadcastChannel(databaseName)
  channel.onmessage = ({ data }) => {
    if (data === 'plugins' || data === 'bookmarks' || data === 'settings' || data === 'history' || data === 'layout') {
      changes.dispatchEvent(new Event(data))
    }
  }
  return channel
}

export function subscribe(kind: Changed, callback: () => void) {
  broadcastChannel()
  changes.addEventListener(kind, callback)
  return () => changes.removeEventListener(kind, callback)
}

export function changed(kind: Changed) {
  changes.dispatchEvent(new Event(kind))
  broadcastChannel()?.postMessage(kind)
}

export function getResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1)
    request.onupgradeneeded = () => {
      for (const store of stores) request.result.createObjectStore(store)
    }
    request.onsuccess = () => {
      request.result.onversionchange = () => request.result.close()
      resolve(request.result)
    }
    request.onerror = () => reject(request.error)
  })
}

export async function transact<T>(
  requested: Store[],
  mode: IDBTransactionMode,
  operation: (store: (name: Store) => IDBObjectStore) => Promise<T>,
): Promise<T> {
  const db = await openDB()
  try {
    const tx = db.transaction(requested, mode)
    const finished = new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve()
      tx.onabort = () => reject(tx.error ?? new Error('本地事务已取消。'))
    })
    // The transaction may abort before the request promise unwinds.
    void finished.catch(() => {})
    try {
      const result = await operation((name) => tx.objectStore(name))
      await finished
      return result
    } catch (error) {
      try { tx.abort() } catch { /* The transaction may already be finished. */ }
      await finished.catch(() => {})
      throw error
    }
  } finally {
    db.close()
  }
}

export async function readRecord<T>(key: string): Promise<T | undefined> {
  return transact(['records'], 'readonly', (store) => getResult(store('records').get(key)))
}

export function readAll<T>(name: Store): Promise<T[]> {
  return transact([name], 'readonly', (store) => getResult(store(name).getAll()))
}
