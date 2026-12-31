import request from '@/utils/request'

// 查询预测任务列表
export function listTask(query) {
  return request({
    url: '/chromatin/task/list',
    method: 'get',
    params: query
  })
}

// 查询预测任务详情
export function getTask(taskId) {
  return request({
    url: '/chromatin/task/' + taskId,
    method: 'get'
  })
}

// 获取新的任务UUID
export function getTaskUuid() {
  return request({
    url: '/chromatin/task/uuid',
    method: 'get'
  })
}

// 新增预测任务
export function addTask(data) {
  return request({
    url: '/chromatin/task',
    method: 'post',
    data: data
  })
}

// 编辑预测任务（名称、模型）
export function updateTask(data) {
  return request({
    url: '/chromatin/task',
    method: 'put',
    data: data
  })
}

// 执行预测任务
export function executeTask(taskId) {
  return request({
    url: '/chromatin/task/execute/' + taskId,
    method: 'put'
  })
}

// 终止进行中的预测任务
export function cancelTask(taskId) {
  return request({
    url: '/chromatin/task/cancel/' + taskId,
    method: 'put'
  })
}

// 删除预测任务
export function delTask(taskIds) {
  return request({
    url: '/chromatin/task/' + taskIds,
    method: 'delete'
  })
}

// 查询预测任务统计（Dashboard）
export function getTaskStats(query) {
  return request({
    url: '/chromatin/task/stats',
    method: 'get',
    params: query
  })
}
