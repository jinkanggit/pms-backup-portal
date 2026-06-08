import request from '@/api/request'

export function login(data) {
  return request({
    url: '/user/login',
    method: 'post',
    data
  })
}

export function getInfo(token) {
  return request({
    url: '/user/info',
    method: 'get',
    params: { token }
  })
}

export function logout() {
  return request({
    url: '/user/logout',
    method: 'post'
  })
}

export function userList(query) {
  return request({
    url: '/user/list',
    method: 'post',
    data: query
  })
}

export function addUser(data) {
  return request({
    url: '/user/create',
    method: 'post',
    data
  })
}

export function updateUser(query) {
  return request({
    url: '/user/update',
    method: 'post',
    data: query
  })
}

export function deleteUser(id) {
  return request({
    url: '/user/delete',
    method: 'post',
    params: { id }
  })
}

export function uploadAvatar(formData) {
  return request({
    url: '/user/upload-avatar',
    method: 'post',
    data: formData
  })
}
