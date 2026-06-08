import request from '@/api/request'
import tool from '@/utils/tool'

const BASE_URL = '/blog/api/ai'

export function checkAiStatus() {
	return request({ url: '/api/ai/status', method: 'get' })
}

export function chat(messages, webSearch, provider) {
	return request({
		url: '/api/ai/chat',
		method: 'post',
		data: { messages, webSearch: !!webSearch, provider: provider || 'deepseek' }
	})
}

export function getAiConfig() {
	return request({ url: '/api/ai/config', method: 'get' })
}

// 流式聊天 - 使用 fetch + ReadableStream 实现 SSE
// 注意：SSE请求必须直接请求后端端口，绕过webpack-dev-server代理的缓冲
const SSE_BASE_URL = process.env.NODE_ENV === 'development' ? 'http://localhost:8080/blog/api/ai' : BASE_URL

export function streamChat(messages, webSearch, provider, onChunk, onDone, onError) {
	const sysConfig = require('@/config').default
	const token = sysConfig.TOKEN_PREFIX + tool.cookie.get('TOKEN')

	const controller = new AbortController()

	fetch(SSE_BASE_URL + '/chat/stream', {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
			'Accept': 'text/event-stream',
			[sysConfig.TOKEN_NAME]: token
		},
		credentials: 'include',
		body: JSON.stringify({ messages, webSearch: !!webSearch, provider: provider || 'deepseek' }),
		signal: controller.signal
	}).then(response => {
		if (!response.ok) {
			// 读取错误响应体
			response.text().then(errorText => {
				let errorMsg = `HTTP error! status: ${response.status}`
				try {
					const errorJson = JSON.parse(errorText)
					if (errorJson.msg) {
						errorMsg = errorJson.msg
					}
				} catch (e) {
					// ignore
				}
				if (onError) onError(new Error(errorMsg))
			}).catch(() => {
				if (onError) onError(new Error(`HTTP error! status: ${response.status}`))
			})
			return
		}
		const reader = response.body.getReader()
		const decoder = new TextDecoder()
		let buffer = ''

		function read() {
			reader.read().then(({ done, value }) => {
				if (done) {
					if (onDone) onDone()
					return
				}
				buffer += decoder.decode(value, { stream: true })
				const lines = buffer.split('\n')
				buffer = lines.pop() || ''

				for (const line of lines) {
					if (line.startsWith('data:')) {
						const data = line.slice(5).trim()
						if (data === '[DONE]') {
							if (onDone) onDone()
							return
						}
						if (data && onChunk) {
							// 检查是否是错误响应
							try {
								const jsonData = JSON.parse(data)
								if (jsonData.error) {
									if (onError) onError(new Error(jsonData.error))
									return
								}
							} catch (e) {
								// 不是 JSON，继续处理
							}
							onChunk(data)
						}
					}
				}
				read()
			}).catch(err => {
				if (err.name !== 'AbortError' && onError) {
					onError(err)
				}
			})
		}
		read()
	}).catch(err => {
		if (err.name !== 'AbortError' && onError) {
			onError(err)
		}
	})

	return controller
}

// 会话管理
export function getSessions() {
	return request({ url: '/api/ai/sessions', method: 'get' })
}

export function createSession(data) {
	return request({ url: '/api/ai/sessions', method: 'post', data })
}

export function getSession(sessionId) {
	return request({ url: `/api/ai/sessions/${sessionId}`, method: 'get' })
}

export function updateSession(sessionId, data) {
	return request({ url: `/api/ai/sessions/${sessionId}`, method: 'put', data })
}

export function deleteSession(sessionId) {
	return request({ url: `/api/ai/sessions/${sessionId}`, method: 'delete' })
}

export function getSessionMessages(sessionId) {
	return request({ url: `/api/ai/sessions/${sessionId}/messages`, method: 'get' })
}

export function addSessionMessage(sessionId, data) {
	return request({ url: `/api/ai/sessions/${sessionId}/messages`, method: 'post', data })
}

// 系统提示词模板
export function getSystemPromptTemplates() {
	return request({ url: '/api/ai/system-prompts', method: 'get' })
}

export function getDefaultSystemPromptTemplate() {
	return request({ url: '/api/ai/system-prompts/default', method: 'get' })
}
