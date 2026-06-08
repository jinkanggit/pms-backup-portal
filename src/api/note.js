import request from '@/api/request'

export function noteList(data) {
  return request({
    url: '/note/list',
    method: 'post',
    data
  })
}

export function getNoteById(id) {
  return request({
    url: '/note/' + id,
    method: 'get'
  })
}

export function createNote(data) {
  return request({
    url: '/note/create',
    method: 'post',
    data
  })
}

export function updateNote(data) {
  return request({
    url: '/note/update',
    method: 'post',
    data
  })
}

export function deleteNote(id) {
  return request({
    url: '/note/delete',
    method: 'post',
    params: { id }
  })
}

export function convertToArticle(id) {
  return request({
    url: '/note/' + id + '/convert-to-article',
    method: 'post'
  })
}

export function linkEvent(noteId, eventId) {
  return request({
    url: '/note/' + noteId + '/link-event',
    method: 'post',
    params: { eventId }
  })
}

export function unlinkEvent(noteId, eventId) {
  return request({
    url: '/note/' + noteId + '/unlink-event/' + eventId,
    method: 'post'
  })
}
