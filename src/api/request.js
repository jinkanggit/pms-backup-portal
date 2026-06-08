import http from '@/utils/request'

const BASE_URL = '/blog'

export default function request({ url, method, data, params, responseType, headers }) {
	const fullUrl = BASE_URL + url
	const config = {}
	if (params) config.params = params
	if (responseType) config.responseType = responseType
	if (headers) config.headers = headers

	let promise
	switch (method.toLowerCase()) {
		case 'get':
			promise = http.get(fullUrl, params, config)
			break
		case 'post':
			promise = http.post(fullUrl, data, config)
			break
		case 'put':
			promise = http.put(fullUrl, data, config)
			break
		case 'delete':
			promise = http.delete(fullUrl, data, config)
			break
		default:
			promise = http.get(fullUrl, params, config)
	}

	return promise.then(res => {
		// 后端统一返回 {code, msg, data} 格式
		if (!res || typeof res !== 'object') {
			return Promise.reject(new Error('响应格式错误'))
		}
		// code=100 会话过期已由 axios 拦截器统一处理，此处不再重复
		// code 存在且非 200 时为业务错误
		if (res.code !== undefined && res.code !== 200) {
			return Promise.reject(new Error(res.msg || '操作失败'))
		}
		return res
	}).catch(err => {
		// 网络错误或业务错误统一抛出
		return Promise.reject(err)
	})
}
