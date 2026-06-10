import request from '@/api/request'

export function databaseBackup() {
  return request({
    url: '/database/backup',
    method: 'get'
  })
}

export function databaseBackupList(query) {
  return request({
    url: '/database/list',
    method: 'post',
    data: query
  })
}

export function downloadBackup(sqlFileName) {
  return request({
    url: '/database/download/' + sqlFileName,
    method: 'get',
    responseType: 'blob'
  })
}

export function getBackupLog(sqlFileName) {
  return request({
    url: '/database/log/' + sqlFileName,
    method: 'get'
  })
}

export function deleteBackup(sqlFileName) {
  return request({
    url: '/database/delete/' + sqlFileName,
    method: 'delete'
  })
}
