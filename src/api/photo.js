import request from '@/api/request'

export function upload(data) {
  return request({
    url: '/photo/upload',
    method: 'post',
    data
  })
}

export function getPhotoById(data) {
  return request({
    url: '/photo/getPhotoById',
    method: 'post',
    data
  })
}

export function getPhotoPage(data) {
  return request({
    url: '/photo/list',
    method: 'post',
    data
  })
}

export function getSystemParam(data) {
  return request({
    url: '/photo/systemParam',
    method: 'post',
    data
  })
}

export function saveOrUpdate(data) {
  return request({
    url: '/photo/saveOrUpdate',
    method: 'post',
    data
  })
}

export function deletePhoto(data) {
  return request({
    url: '/photo/deleteById',
    method: 'post',
    data
  })
}
