import type { UploadedImage } from './upload'

// Uploads a batch of gallery photos so that one bad file, or a closed tab,
// never costs her the others: each photo succeeds or fails on its own, and
// photos are saved to the gallery as they arrive instead of all at the end.
// No React and no network in here, so it can be tested directly.

export type QueuedPhoto = {
  id: string
  file: File
  /** Set once the image itself is stored, so a retry needn't send it again. */
  uploaded?: UploadedImage
}

export type PhotoFailure = { photo: QueuedPhoto; message: string }

type Options = {
  upload: (file: File) => Promise<UploadedImage>
  /** Adds uploaded photos to the gallery, in the order given. */
  save: (images: UploadedImage[]) => Promise<void>
  /** Called whenever a photo is finished with, saved or failed. */
  onProgress?: (finished: number) => void
  /** Stops the queue: nothing new is sent or saved after it aborts. */
  signal?: AbortSignal
  concurrency?: number
}

const messageOf = (err: unknown) => (err instanceof Error ? err.message : 'Something went wrong.')

export async function runPhotoQueue(
  photos: QueuedPhoto[],
  { upload, save, onProgress, signal, concurrency = 3 }: Options
): Promise<{ added: number; failures: PhotoFailure[] }> {
  const failed = new Map<string, string>()
  const settled = new Set<string>()
  let next = 0
  let saveFrom = 0
  let added = 0
  let saving = Promise.resolve()

  const report = () => onProgress?.(added + failed.size)

  // Saves the finished photos at the front of the queue. Stopping at the first
  // one still uploading keeps the gallery in the order she picked them, even
  // though small photos overtake large ones.
  async function saveReady() {
    if (signal?.aborted) return
    const ready: QueuedPhoto[] = []
    while (saveFrom < photos.length && settled.has(photos[saveFrom].id)) {
      const photo = photos[saveFrom++]
      if (photo.uploaded) ready.push(photo)
    }
    if (ready.length === 0) return
    try {
      await save(ready.map((p) => p.uploaded!))
      added += ready.length
    } catch (err) {
      for (const p of ready) failed.set(p.id, messageOf(err))
    }
    report()
  }

  async function worker() {
    while (next < photos.length && !signal?.aborted) {
      const photo = photos[next++]
      try {
        photo.uploaded ??= await upload(photo.file)
      } catch (err) {
        failed.set(photo.id, messageOf(err))
        report()
      }
      settled.add(photo.id)
      // One save at a time, or a later batch could land ahead of an earlier one.
      saving = saving.then(saveReady)
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, photos.length) }, worker))
  await saving

  return {
    added,
    failures: photos.filter((p) => failed.has(p.id)).map((photo) => ({ photo, message: failed.get(photo.id)! })),
  }
}
