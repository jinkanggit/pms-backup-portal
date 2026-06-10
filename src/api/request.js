import http from '@/utils/request'

const BASE_URL = '/blog'

export default function request({ url, method, data, params, responseType, headers }) {
	const fullUrl = BASE_URL + url
	const config = {}
	if (responseType) config.responseType = responseType
	if (headers) config.headers = headers

	let promise
	switch (method.toLowerCase()) {
		case 'get':
			promise = http.get(fullUrl, params || {}, config)
			break
		case 'post':
			promise = http.post(fullUrl, data, config)
			break
		case 'put':
			promise = http.put(fullUrl, data, config)
			break
		case 'delete':
			promise = http.delete(fullUrl, data || {}, { ...config })
			break
		case 'patch':
			promise = http.patch(fullUrl, data, config)
			break
		default:
			promise = http.get(fullUrl, params || {}, config)
	}

	return promise.then(res => {
		if (!res || typeof res !== 'object') {
			return Promise.reject(new Error('响应格式错误'))
		}
		if (res.code !== undefined && res.code !== 200) {
			return Promise.reject(new Error(res.msg || '操作失败'))
		}
		return res
	}).catch(err => {
		return Promise.reject(err)
	})
}
