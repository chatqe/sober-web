import { getLearningWeb } from '@/api/generated/learning-web'
import { getLearningAdmin } from '@/api/generated/learning-admin'
import type { LearningAccountRequestDTO } from '@/types/modules/learningAccountRequestDTO'
import type { LearningEssaySaveRequestDTO } from '@/types/modules/learningEssaySaveRequestDTO'
import type { LearningWebListEssaysParams } from '@/types/modules/learningWebListEssaysParams'
import type { LearningAdminListEssaysParams } from '@/types/modules/learningAdminListEssaysParams'
import type { LearningAdminReportOverviewParams } from '@/types/modules/learningAdminReportOverviewParams'
import type { LearningAdminReviewOverviewParams } from '@/types/modules/learningAdminReviewOverviewParams'

export type { LearningAccountVO } from '@/types/modules/learningAccountVO'
export type { LearningContextVO } from '@/types/modules/learningContextVO'
export type { LearningSnapshotVO } from '@/types/modules/learningSnapshotVO'
export type { LearningWordVO } from '@/types/modules/learningWordVO'
export type { LearningEssayVO } from '@/types/modules/learningEssayVO'
export type { LearningEssayDetailVO } from '@/types/modules/learningEssayDetailVO'
export type { LearningReportVO } from '@/types/modules/learningReportVO'
export type { LearningReviewVO } from '@/types/modules/learningReviewVO'
export type { LearningReviewWordVO } from '@/types/modules/learningReviewWordVO'

const web = getLearningWeb()
const admin = getLearningAdmin()
const WEB = { authScope: 'web' } as const
const ADMIN = { authScope: 'admin' } as const

export const learningWebApi = {
  context: () => web.learningWebContext(WEB),
  createDraft: (snapshotId: string) => web.learningWebCreateDraft({ snapshotId }, WEB),
  listEssays: (params: LearningWebListEssaysParams) => web.learningWebListEssays(params, WEB),
  getEssay: (id: string) => web.learningWebEssayDetail(id, WEB),
}

export const learningAdminApi = {
  context: () => admin.learningAdminContext(ADMIN),
  listAccounts: () => admin.learningAdminListAccounts(ADMIN),
  createAccount: (data: LearningAccountRequestDTO) => admin.learningAdminCreateAccount(data, ADMIN),
  updateAccount: (id: string, data: LearningAccountRequestDTO) => admin.learningAdminUpdateAccount(id, data, ADMIN),
  activateAccount: (id: string) => admin.learningAdminActivateAccount(id, ADMIN),
  syncAccount: (id: string) => admin.learningAdminSyncAccount(id, { ...ADMIN, timeout: 25000 }),
  listEssays: (params: LearningAdminListEssaysParams) => admin.learningAdminListEssays(params, ADMIN),
  createDraft: (snapshotId: string) => admin.learningAdminCreateDraft({ snapshotId }, ADMIN),
  getEssay: (id: string) => admin.learningAdminEssayDetail(id, ADMIN),
  saveEssay: (id: string, data: LearningEssaySaveRequestDTO) => admin.learningAdminSaveEssay(id, data, ADMIN),
  deleteEssay: async (id: string): Promise<void> => { await admin.learningAdminDeleteEssay(id, ADMIN) },
  getReport: (params: LearningAdminReportOverviewParams) => admin.learningAdminReportOverview(params, ADMIN),
  // silent：提示归属组件（冷却 warning / 错误态 alert），拦截器不弹错防双弹，同 login 惯例
  getReview: (params: LearningAdminReviewOverviewParams) => admin.learningAdminReviewOverview(params, { ...ADMIN, timeout: 240000, silent: true }),
}
