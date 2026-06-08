import request from '@/api/request'

export function tagList(query) {
  return request({
    url: '/tag/list',
    method: 'post',
    data: query
  })
}

export function getTagByName(data) {
  return request({
    url: '/tag/findTagsByName',
    method: 'post',
    data
  })
}

export function addTag(data) {
  return request({
    url: '/tag/create',
    method: 'post',
    data
  })
}

export function updateTag(data) {
  return request({
    url: '/tag/update',
    method: 'put',
    data
  })
}

export function deleteTag(id) {
  return request({
    url: '/tag/delete/',
    method: 'delete',
    params: { id }
  })
}
