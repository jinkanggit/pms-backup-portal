import request from '@/api/request'

export function getScheduledTaskConfig() {
  return request({
    url: '/api/system/scheduled-task/config',
    method: 'get'
  })
}

export function saveScheduledTaskConfig(data) {
  return request({
    url: '/api/system/scheduled-task/config',
    method: 'post',
    data
  })
}

export function triggerScheduledTask() {
  return request({
    url: '/api/system/scheduled-task/trigger',
    method: 'post'
  })
}

export function getScheduledTaskStatus() {
  return request({
    url: '/api/system/scheduled-task/status',
    method: 'get'
  })
}

export function getScheduledTaskLogs() {
  return request({
    url: '/api/system/scheduled-task/logs',
    method: 'get'
  })
}
