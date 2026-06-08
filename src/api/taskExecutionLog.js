import request from '@/api/request'

export function getTaskLogList(params) {
	return request({ url: '/api/task-log/list', method: 'get', params: params })
}

export function getTaskLogStats() {
	return request({ url: '/api/task-log/stats', method: 'get' })
}
