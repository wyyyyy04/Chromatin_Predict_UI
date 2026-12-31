import request from '@/utils/request'

// 查询可用预测模型列表
export function listModel(query) {
  return request({
    url: '/chromatin/model/list',
    method: 'get',
    params: query
  })
}
