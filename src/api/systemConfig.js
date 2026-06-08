import request from '@/api/request'

export function getAllConfigs() {
  return request({
    url: '/api/system/config/list',
    method: 'get'
  })
}

export function getConfigsByType(configType) {
  return request({
    url: '/api/system/config/type/' + configType,
    method: 'get'
  })
}

export function getConfigByKey(configKey) {
  return request({
    url: '/api/system/config/' + configKey,
    method: 'get'
  })
}

export function getConfigValue(configKey) {
  return request({
    url: '/api/system/config/value/' + configKey,
    method: 'get'
  })
}

export function saveConfig(data) {
  return request({
    url: '/api/system/config',
    method: 'post',
    data
  })
}

export function updateConfig(configKey, configValue) {
  return request({
    url: '/api/system/config/' + configKey,
    method: 'put',
    data: { configValue }
  })
}

export function batchUpdateConfigs(configs) {
  return request({
    url: '/api/system/config/batch',
    method: 'put',
    data: configs
  })
}

export function deleteConfig(configId) {
  return request({
    url: '/api/system/config/' + configId,
    method: 'delete'
  })
}

export function isConfigEnabled(configKey) {
  return request({
    url: '/api/system/config/enabled/' + configKey,
    method: 'get'
  })
}

export function initDefaultConfigs() {
  return request({
    url: '/api/system/config/init',
    method: 'post'
  })
}

export function testEmailSend(to) {
  return request({
    url: '/api/system/config/email/test',
    method: 'post',
    data: { to }
  })
}

export function getOssUsage() {
  return request({
    url: '/api/system/config/oss/usage',
    method: 'get'
  })
}
