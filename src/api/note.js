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

export function moveNote(noteId, folderId) {
  return request({
    url: '/note/move',
    method: 'post',
    data: { noteId, folderId }
  })
}

export function sortNotes(noteIds) {
  return request({
    url: '/note/sort',
    method: 'post',
    data: noteIds
  })
}

export function getFolderTree() {
  return request({
    url: '/note/folder/tree',
    method: 'get'
  })
}

export function createFolder(folderName, parentId) {
  return request({
    url: '/note/folder/create',
    method: 'post',
    data: { folderName, parentId: parentId || 0 }
  })
}

export function updateFolder(folderId, folderName) {
  return request({
    url: '/note/folder/update',
    method: 'post',
    data: { folderId, folderName }
  })
}

export function deleteFolder(id) {
  return request({
    url: '/note/folder/delete',
    method: 'post',
    params: { id }
  })
}
