import { describe, expect, it } from 'vitest'
import { runPhotoQueue, type QueuedPhoto } from './photo-queue'
import type { UploadedImage } from './upload'

const batch = (n: number): QueuedPhoto[] =>
  Array.from({ length: n }, (_, i) => ({ id: `${i + 1}`, file: new File(['x'], `${i + 1}.jpg`) }))
const image = (file: File): UploadedImage => ({ url: file.name, width: 1, height: 1 })
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** A gallery that remembers what was saved, and in what order. */
function gallery() {
  const saved: string[] = []
  return { saved, save: async (images: UploadedImage[]) => void saved.push(...images.map((i) => i.url)) }
}

describe('uploading a batch of photos', () => {
  it('keeps the order she picked, even when later photos finish first', async () => {
    const g = gallery()
    const upload = async (f: File) => (await wait(f.name === '1.jpg' ? 40 : 2), image(f))
    const r = await runPhotoQueue(batch(8), { upload, save: g.save })
    expect(r).toEqual({ added: 8, failures: [] })
    expect(g.saved).toEqual(batch(8).map((p) => p.file.name))
  })

  it('adds the rest when some photos fail, and names the ones that did', async () => {
    const g = gallery()
    const upload = async (f: File) => {
      if (f.name === '1.jpg' || f.name === '4.jpg') throw new Error('nope')
      return image(f)
    }
    const r = await runPhotoQueue(batch(6), { upload, save: g.save })
    expect(r.added).toBe(4)
    expect(r.failures.map((f) => [f.photo.id, f.message])).toEqual([['1', 'nope'], ['4', 'nope']])
    expect(g.saved).toEqual(['2.jpg', '3.jpg', '5.jpg', '6.jpg'])
  })

  it('saves photos as they arrive, not only at the end', async () => {
    const g = gallery()
    let savedBeforeLast = 0
    const upload = async (f: File) => {
      if (f.name === '6.jpg') {
        await wait(30)
        savedBeforeLast = g.saved.length
      }
      return image(f)
    }
    await runPhotoQueue(batch(6), { upload, save: g.save })
    expect(savedBeforeLast).toBe(5)
  })

  it('never runs two saves at once, or more uploads than it is allowed', async () => {
    let uploads = 0, saves = 0, mostUploads = 0, mostSaves = 0
    await runPhotoQueue(batch(12), {
      upload: async (f) => {
        mostUploads = Math.max(mostUploads, ++uploads)
        await wait(3)
        uploads--
        return image(f)
      },
      save: async () => {
        mostSaves = Math.max(mostSaves, ++saves)
        await wait(5)
        saves--
      },
    })
    expect(mostUploads).toBe(3)
    expect(mostSaves).toBe(1)
  })

  it('does not send an image again when only the save failed', async () => {
    const g = gallery()
    let uploads = 0
    const upload = async (f: File) => (uploads++, image(f))
    const first = await runPhotoQueue(batch(2), {
      upload,
      save: async () => {
        throw new Error('offline')
      },
    })
    expect(first.added).toBe(0)
    const retry = await runPhotoQueue(first.failures.map((f) => f.photo), { upload, save: g.save })
    expect(retry.added).toBe(2)
    expect(uploads).toBe(2)
  })

  it('stops sending and saving once cancelled', async () => {
    const g = gallery()
    const stop = new AbortController()
    let uploads = 0
    const upload = async (f: File) => {
      if (++uploads === 4) stop.abort()
      await wait(2)
      return image(f)
    }
    await runPhotoQueue(batch(20), { upload, save: g.save, signal: stop.signal })
    expect(uploads).toBeLessThan(8)
    expect(g.saved.length).toBeLessThan(8)
  })

  it('counts every photo once, whether it was added or failed', async () => {
    const seen: number[] = []
    await runPhotoQueue(batch(5), {
      upload: async (f) => {
        if (f.name === '3.jpg') throw new Error('nope')
        return image(f)
      },
      save: async () => {},
      onProgress: (n) => seen.push(n),
    })
    expect(seen.at(-1)).toBe(5)
    expect(seen).toEqual([...seen].sort((a, b) => a - b))
  })
})
