import request from '@/api/request'

export function importBookmarks(file) {
  const formData = new FormData()
  formData.append('file', file)
  return request({
    url: '/bookmark/import',
    method: 'post',
    data: formData,
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  })
}

export function getBookmarkList(query) {
  return request({
    url: '/bookmark/list',
    method: 'post',
    data: query
  })
}

export function getBookmarkById(id) {
  return request({
    url: '/bookmark/get',
    method: 'post',
    params: { id }
  })
}

export function updateBookmark(data) {
  return request({
    url: '/bookmark/update',
    method: 'post',
    data
  })
}

export function createBookmark(data) {
  return request({
    url: '/bookmark/create',
    method: 'post',
    data
  })
}

export function deleteBookmark(id) {
  return request({
    url: '/bookmark/delete',
    method: 'post',
    params: { id }
  })
}

export function checkBookmark(id) {
  return request({
    url: '/bookmark/check',
    method: 'post',
    params: { id }
  })
}

export function batchCheckBookmarks() {
  return request({
    url: '/bookmark/batchCheck',
    method: 'post'
  })
}

export function getAllTags() {
  return request({
    url: '/bookmark/tags',
    method: 'get'
  })
}

export function getAllFolders() {
  return request({
    url: '/bookmark/folders',
    method: 'get'
  })
}

export function exportBookmarks(query) {
  return request({
    url: '/bookmark/export',
    method: 'post',
    data: query,
    responseType: 'blob'
  })
}

export function getBookmarkSettings() {
  return request({
    url: '/bookmark/setting',
    method: 'get'
  })
}

export function saveBookmarkSettings(data) {
  return request({
    url: '/bookmark/setting',
    method: 'post',
    data
  })
}

export function getCacheInfo() {
  return request({
    url: '/bookmark/setting/cache/info',
    method: 'get'
  })
}

export function clearCache() {
  return request({
    url: '/bookmark/setting/cache/clear',
    method: 'post'
  })
}

export function getVersionList(query) {
  return request({
    url: '/bookmark/version/list',
    method: 'post',
    data: query
  })
}

export function getVersionById(id) {
  return request({
    url: '/bookmark/version/get',
    method: 'post',
    params: { id }
  })
}

export function getAiProgress() {
  return request({
    url: '/bookmark/progress/ai',
    method: 'get'
  })
}

export function getCheckProgress() {
  return request({
    url: '/bookmark/progress/check',
    method: 'get'
  })
}
