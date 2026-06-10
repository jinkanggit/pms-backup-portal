import request from '@/api/request'

export function getEventById(eventId) {
  return request({
    url: '/event/getEventById',
    method: 'get',
    params: { eventId }
  })
}

export function eventList(body) {
  return request({
    url: '/event/list',
    method: 'post',
    data: body
  })
}

export function createEvent(data) {
  return request({
    url: '/event/create',
    method: 'post',
    data
  })
}

export function updateEvent(data) {
  return request({
    url: '/event/update',
    method: 'post',
    data
  })
}

export function updateEventTime(data) {
  return request({
    url: '/event/updateTime',
    method: 'post',
    data
  })
}

export function deleteEvent(eventId) {
  return request({
    url: '/event/delete',
    method: 'post',
    params: { eventId }
  })
}

export function completeEvent(eventId) {
  return request({
    url: '/event/complete',
    method: 'post',
    params: { eventId }
  })
}

export function getTodayEvents(userId) {
  return request({
    url: '/event/today',
    method: 'get',
    params: { userId }
  })
}

export function getUpcomingEvents(params) {
  return request({
    url: '/event/upcoming',
    method: 'get',
    params
  })
}

export function getOverdueEvents(userId) {
  return request({
    url: '/event/overdue',
    method: 'get',
    params: { userId }
  })
}

export function getCalendarEvents(params) {
  return request({
    url: '/event/calendar',
    method: 'get',
    params
  })
}

export function getEventStatistics() {
  return request({
    url: '/event/statistics',
    method: 'get'
  })
}

export function getEventList() {
  return request({
    url: '/event/list',
    method: 'post',
    data: { body: { page: 1, size: 1000 } }
  })
}
