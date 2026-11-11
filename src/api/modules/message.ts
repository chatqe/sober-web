import type { MessageQueryDTO } from '../../types/modules/messageQueryDTO';
import type { PageResultMessageVO } from '../../types/modules/pageResultMessageVO';
import type { MessageSaveDTO } from '../../types/modules/messageSaveDTO';
import type { MessageReplyVO } from '../../types/modules/messageReplyVO';
import type { AdminMessagePageReqDTO } from '../../types/modules/adminMessagePageReqDTO';
import type { PageResultAdminMessageVO } from '../../types/modules/pageResultAdminMessageVO';
import type { AdminReplyDTO } from '../../types/modules/adminReplyDTO';
import { getMessage } from '../generated/message';
import { getAdminMessage } from '../generated/admin-message';

const _messageApi = getMessage()
const _adminMessageApi = getAdminMessage()

export const messageApi = {
  // ===== 前台 /message 页面（Message 实体，匿名读 + web 会话写）=====
  list: (params: MessageQueryDTO) => _messageApi.list(params, { authScope: 'anonymous' }) as Promise<PageResultMessageVO>,
  save: (params: MessageSaveDTO) => _messageApi.save(params, { authScope: 'web' }),
  getReplies: (messageId: string) => _messageApi.getReplies({ messageId }, { authScope: 'anonymous' }) as Promise<MessageReplyVO[]>,

  // ===== 后台留言管理（Message 实体，admin 会话）=====
  adminList: (params: AdminMessagePageReqDTO) => _adminMessageApi.list4(params, { authScope: 'admin' }) as Promise<PageResultAdminMessageVO>,
  adminDelete: (id: string) => _adminMessageApi.delete1({ id }, { authScope: 'admin' }),
  adminAuditPass: (id: string) => _adminMessageApi.auditPass({ id }, { authScope: 'admin' }),
  adminAuditReject: (id: string) => _adminMessageApi.auditReject({ id }, { authScope: 'admin' }),
  adminToggleTop: (id: string) => _adminMessageApi.toggleTop({ id }, { authScope: 'admin' }),
  adminReply: (params: AdminReplyDTO) => _adminMessageApi.reply(params, { authScope: 'admin' }),
  adminDeleteReply: (id: string) => _adminMessageApi.deleteReply({ id }, { authScope: 'admin' }),
  adminGetReplies: (id: string) => _adminMessageApi.getReplies1(id, { authScope: 'admin' }) as Promise<MessageReplyVO[]>,
}
