import request from '@/utils/request'

// 查询服务器节点列表（含各节点部署的模型）
export function listNode(query) {
  return request({
    url: '/chromatin/node/list',
    method: 'get',
    params: query
  })
}

// 管理员修改服务器节点状态（0活跃 1繁忙 2停止维护）
export function updateNodeStatus(data) {
  return request({
    url: '/chromatin/node/status',
    method: 'put',
    data: data
  })
}
