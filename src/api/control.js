import request from '@/api/request'

export function getTotalNumber() {
  return request({
    url: '/control/totalNumber',
    method: 'get'
  })
}

export function getArticleTotalInLastWeek() {
  return request({
    url: '/control/articleTotalInLastWeek',
    method: 'get'
  })
}

export function getProportionOfCategories() {
  return request({
    url: '/control/proportionOfCategories',
    method: 'get'
  })
}

export function getWordCloud() {
  return request({
    url: '/control/getWordCloud',
    method: 'get'
  })
}

export function getCurrentWeather() {
  return request({
    url: '/control/getCurrentWeather',
    method: 'get'
  })
}
