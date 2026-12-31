import { getBehavior } from '@/api/generated/behavior'
import type { BehDTO } from '@/types/modules/behDTO'
import type { GetStateParams } from '@/types/modules/getStateParams'

const behavior = getBehavior()

export async function getLikedComments(ids: string[]) {
  const result: string[] = []
  for (let i = 0; i < ids.length; i += 200) {
    const liked = await behavior.commentLikes(ids.slice(i, i + 200),
      { authScope: 'web', sessionActivity: 'passive' })
    result.push(...liked)
  }
  return result
}

export const viewBehavior = (data: BehDTO) => behavior.view1(data, { authScope: 'anonymous' })
export const dislikeBehavior = (data: BehDTO) => behavior.dislike(data, { authScope: 'web' })
export const undislikeBehavior = (data: BehDTO) => behavior.undislike(data, { authScope: 'web' })
export const subscribeBehavior = (data: BehDTO) => behavior.subscribe(data, { authScope: 'web' })
export const unsubscribeBehavior = (data: BehDTO) => behavior.unsubscribe(data, { authScope: 'web' })
export const likeBehavior = (data: BehDTO) => behavior.like1(data, { authScope: 'web' })
export const unlikeBehavior = (data: BehDTO) => behavior.unlike1(data, { authScope: 'web' })
export const forwardBehavior = (data: BehDTO) => behavior.forward(data, { authScope: 'web' })
export const unforwardBehavior = (data: BehDTO) => behavior.unforward(data, { authScope: 'web' })
export const commentBehavior = (data: BehDTO) => behavior.comment1(data, { authScope: 'web' })
export const uncommentBehavior = (data: BehDTO) => behavior.uncomment(data, { authScope: 'web' })
export const stateBehavior = (params: GetStateParams) => behavior.getState(params, { authScope: 'web', sessionActivity: 'passive' })

export const behaviorApi = {
  view: viewBehavior,
  dislike: dislikeBehavior,
  undislike: undislikeBehavior,
  subscribe: subscribeBehavior,
  unsubscribe: unsubscribeBehavior,
  like: likeBehavior,
  unlike: unlikeBehavior,
  forward: forwardBehavior,
  unforward: unforwardBehavior,
  comment: commentBehavior,
  uncomment: uncommentBehavior,
  state: stateBehavior,
}
