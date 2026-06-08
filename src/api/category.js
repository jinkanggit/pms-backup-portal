import request from '@/api/request'

export function getCategory(data) {
  return request({
    url: '/category/getCategoryByName',
    method: 'post',
    data
  })
}

export function findAllCategory() {
  return request({
    url: '/category/findAllCategory',
    method: 'get'
  })
}

export function getCategoryTree() {
  return request({
    url: '/category/getCategoryTree',
    method: 'get'
  })
}

export function categoryList(query) {
  return request({
    url: '/category/list',
    method: 'post',
    data: query
  })
}

export function addCategory(data) {
  return request({
    url: '/category/create',
    method: 'post',
    data
  })
}

export function updateCategory(data) {
  return request({
    url: '/category/update',
    method: 'post',
    data
  })
}

export function deleteCategory(id) {
  return request({
    url: '/category/delete',
    method: 'post',
    params: { id }
  })
}
