import { describe, expect, it } from 'vitest'
import { storyAndCredits } from './format'

describe('storyAndCredits', () => {
  it('pulls out her credit lines and keeps the rest as prose', () => {
    expect(storyAndCredits('Service: Month of Coordination\n\nNigerian Traditional Wedding \nPhotographer: Sosovisions')).toEqual({
      story: ['Nigerian Traditional Wedding'],
      credits: [
        { label: 'Service', value: 'Month of Coordination' },
        { label: 'Photographer', value: 'Sosovisions' },
      ],
    })
  })
  it('leaves ordinary writing alone', () => {
    const text = 'They wanted one thing above all else, and said so: no speeches.\n\nWe started at 4:30.'
    expect(storyAndCredits(text)).toEqual({ story: text.split('\n\n'), credits: [] })
  })
  it('copes with an empty description', () => {
    expect(storyAndCredits(null)).toEqual({ story: [], credits: [] })
  })
})
