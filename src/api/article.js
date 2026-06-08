import request from '@/api/request'

export function uploadCover(data) {
  return request({
    url: '/article/upload/cover',
    method: 'post',
    data
  })
}

export function uploadAudio(data) {
  return request({
    url: '/article/upload/audio',
    method: 'post',
    data
  })
}

export function deleteCover(data) {
  return request({
    url: '/article/delete/cover',
    method: 'post',
    data
  })
}

export function deleteAudio(data) {
  return request({
    url: '/article/delete/audio',
    method: 'post',
    data
  })
}

export function articleList(query) {
  return request({
    url: '/article/list',
    method: 'post',
    data: query
  })
}

export function addArticle(data) {
  return request({
    url: '/article/createOrUpdate',
    method: 'post',
    data
  })
}

export function updateArticle(data) {
  return request({
    url: '/article/update',
    method: 'post',
    data
  })
}

export function deleteArticle(id) {
  return request({
    url: '/article/delete',
    method: 'post',
    params: { id }
  })
}

export function getArticleById(id) {
  return request({
    url: '/article/getArticle',
    method: 'post',
    params: { id }
  })
}

export function imgAndVideo(data) {
  return request({
    url: '/article/delete/imgAndVideo',
    method: 'post',
    data
  })
}

export function generateArticleByAi(data) {
  return request({
    url: '/article/generateByAi',
    method: 'post',
    data
  })
}
