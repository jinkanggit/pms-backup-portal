import request from '@/api/request'

export function getAlbumPage(data) {
  return request({
    url: '/album/list',
    method: 'post',
    data
  })
}

export function saveOrUpdate(data) {
  return request({
    url: '/album/saveOrUpdate',
    method: 'post',
    data
  })
}

export function setCoverImgAddr(data) {
  return request({
    url: '/album/setCoverImgAddr',
    method: 'post',
    data
  })
}

export function deleteAlbum(data) {
  return request({
    url: '/album/deleteById',
    method: 'post',
    data
  })
}
